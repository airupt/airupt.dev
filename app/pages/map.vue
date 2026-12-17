<script setup lang="ts">
import type { MapApi } from '~/components/map/Canvas.vue'
import type { MapMarker } from '~/components/map/Markers.vue'
import type { Cutscene, Interior } from '~/composables/useGameData'

useSeoMeta({ title: 'Map', description: 'The full GTA V map in 3D with interiors and cutscene locations. Click anywhere to copy vector3 and vector4 coordinates with heading for FiveM.' })

type Point = { x: number, y: number, z: number, heading: number }
type Selection = { kind: 'point', point: Point } | { kind: 'interior', item: Interior, index: number } | { kind: 'cutscene', item: Cutscene }

const route = useRoute()
const toast = useToast()
const data = useGameData()
const { copy } = useClipboard()

const parseNumbers = (s: unknown, n: number) => {
  const v = String(s ?? '').split(',').map(Number)
  return v.length === n && v.every(Number.isFinite) ? v : undefined
}
const orbit = (x: number, y: number, z: number, d = 140) => [x - d * 0.8, z + d, -y + d * 0.8, x, z, -y]
const focusAt = parseNumbers(route.query.at, 3)
const initialView = parseNumbers(route.query.v, 6) ?? (focusAt ? orbit(focusAt[0]!, focusAt[1]!, focusAt[2]!, String(route.query.focus ?? '').startsWith('interior:') ? 70 : 140) : undefined)

const map = shallowRef<MapApi>()
const hour = ref(Number(route.query.t ?? 13.5))
const weather = ref(String(route.query.w || 'EXTRASUNNY'))
const weathers = ref<string[]>([])
const layers = ref<string[]>(['interiors'])
const interiors = shallowRef<Interior[]>([])
const cutscenes = shallowRef<Cutscene[]>([])
const selection = shallowRef<Selection | null>(focusAt && !route.query.focus ? { kind: 'point', point: { x: focusAt[0]!, y: focusAt[1]!, z: focusAt[2]!, heading: 0 } } : null)

const clock = computed(() => {
  const h = Math.floor(hour.value) % 24
  const m = Math.round((hour.value % 1) * 60) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
})
const weatherItems = computed(() => weathers.value.map(w => ({ label: titleCase(w.toLowerCase()), value: w })))
const placeItems = places.map(p => ({ label: p.label, onSelect: () => map.value && flyTo(map.value, p.view) }))
const layerItems = [
  { label: 'Interiors', value: 'interiors', icon: 'i-lucide-door-open' },
  { label: 'Cutscenes', value: 'cutscenes', icon: 'i-lucide-clapperboard' }
]

const isSelected = (kind: string, name: string) => {
  const s = selection.value
  return !!s && s.kind === kind && 'item' in s && s.item.name === name
}

const markers = computed<MapMarker[]>(() => {
  const out: MapMarker[] = []
  if (layers.value.includes('interiors') || selection.value?.kind === 'interior') {
    for (const it of interiors.value) {
      if (!layers.value.includes('interiors') && !isSelected('interior', it.name)) continue
      it.at.forEach((p, i) => out.push({ id: `interior:${it.name}#${i}`, label: it.name, at: [p[0], p[1], p[2]], icon: 'i-lucide-door-open', active: isSelected('interior', it.name) }))
    }
  }
  for (const c of cutscenes.value) {
    if (!layers.value.includes('cutscenes') && !isSelected('cutscene', c.name)) continue
    out.push({ id: `cutscene:${c.name}`, label: c.name, at: c.at, icon: 'i-lucide-clapperboard', active: isSelected('cutscene', c.name) })
  }
  const s = selection.value
  if (s?.kind === 'point') out.push({ id: 'point', label: 'Picked point', at: [s.point.x, s.point.y, s.point.z], icon: 'i-lucide-crosshair', active: true })
  return out
})

const f = (n: number) => n.toFixed(2)
const pointFacts = computed(() => {
  const s = selection.value
  if (s?.kind !== 'point') return []
  const p = s.point
  return [
    { label: 'vector3', value: `vector3(${f(p.x)}, ${f(p.y)}, ${f(p.z)})` },
    { label: 'vector4', value: `vector4(${f(p.x)}, ${f(p.y)}, ${f(p.z)}, ${f(p.heading)})` },
    { label: 'Heading', value: f(p.heading) },
    { label: 'JSON', value: JSON.stringify({ x: +f(p.x), y: +f(p.y), z: +f(p.z), w: +f(p.heading) }) }
  ]
})

const detailTitle = computed(() => {
  const s = selection.value
  if (!s) return ''
  return s.kind === 'point' ? 'Coordinates' : s.item.name
})

let writeTimer: ReturnType<typeof setTimeout> | undefined
function writeUrl() {
  clearTimeout(writeTimer)
  writeTimer = setTimeout(() => {
    if (!map.value) return
    const q = new URLSearchParams({ v: map.value.getView().map(n => Math.round(n)).join(','), t: String(+hour.value.toFixed(2)), w: weather.value })
    const s = selection.value
    if (s && s.kind !== 'point') q.set('focus', `${s.kind}:${s.item.name}`)
    history.replaceState(history.state, '', `${route.path}?${q}`)
  }, 300)
}

async function onReady(m: MapApi) {
  map.value = m
  m.controls.addEventListener('change', writeUrl)
  await m.ready.catch(() => toast.add({ title: 'The map data could not be loaded', color: 'error' }))
  weathers.value = m.weathers()
  if (!weathers.value.includes(weather.value)) weather.value = weathers.value[0] ?? 'EXTRASUNNY'
  m.setAtmosphere({ hour: hour.value, weather: weather.value })
  const s = selection.value
  const at = s?.kind === 'interior' ? s.item.at[s.index] : null
  if (s?.kind === 'interior' && s.item.url && at) m.interior.show(s.item.url, at)
}

watch([hour, weather], () => {
  map.value?.setAtmosphere({ hour: hour.value, weather: weather.value })
  writeUrl()
})
watch(selection, (s) => {
  writeUrl()
  const m = map.value
  if (!m) return
  const at = s?.kind === 'interior' ? s.item.at[s.index] : null
  if (s?.kind === 'interior' && s.item.url && at) m.interior.show(s.item.url, at)
  else m.interior.clear()
})

function select(id: string, fly = true) {
  const [kind, rest = ''] = id.split(':')
  const [name, index = '0'] = rest.split('#')
  if (kind === 'interior') {
    const item = interiors.value.find(i => i.name === name)
    if (!item) return
    const i = Number(index)
    selection.value = { kind: 'interior', item, index: i }
    const p = item.at[i]
    if (fly && p && map.value) flyTo(map.value, orbit(p[0], p[1], p[2], 70), 1400)
  } else if (kind === 'cutscene') {
    const item = cutscenes.value.find(c => c.name === name)
    if (!item) return
    selection.value = { kind: 'cutscene', item }
    if (fly && map.value) flyTo(map.value, orbit(...item.at), 1400)
  }
}

onMounted(async () => {
  const [ints, cuts] = await Promise.all([data.interiors().catch(() => []), data.cutscenes().catch(() => [])])
  interiors.value = ints.filter(i => i.at.length)
  cutscenes.value = cuts
  const focus = route.query.focus
  if (typeof focus === 'string') {
    if (focus.startsWith('cutscene:') && !layers.value.includes('cutscenes')) layers.value = [...layers.value, 'cutscenes']
    const at = focusAt
    const item = focus.startsWith('interior:') ? interiors.value.find(i => i.name === focus.slice(9)) : null
    const index = item && at ? Math.max(0, item.at.findIndex(p => Math.hypot(p[0] - at[0]!, p[1] - at[1]!) < 1)) : 0
    select(`${focus}#${index}`, false)
    const s = selection.value
    const p = s?.kind === 'interior' ? s.item.at[s.index] : s?.kind === 'cutscene' ? s.item.at : null
    if (p && !initialView) (await whenMap()).setView(orbit(p[0], p[1], p[2], s?.kind === 'interior' ? 70 : 140))
  }
})

function whenMap() {
  return new Promise<MapApi>((resolve) => {
    if (map.value) return resolve(map.value)
    const stop = watch(map, (m) => {
      if (!m) return
      stop()
      resolve(m)
    })
  })
}

let down: { x: number, y: number } | null = null
function onPointerDown(e: PointerEvent) {
  down = { x: e.clientX, y: e.clientY }
}
function onPointerUp(e: PointerEvent) {
  if (!down || !map.value || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return
  const hit = map.value.pick(e.clientX, e.clientY)
  if (hit) selection.value = { kind: 'point', point: hit }
}

function copyValue(label: string, value: string) {
  copy(value)
  toast.add({ title: `${label} copied`, icon: 'i-lucide-check' })
}

async function share() {
  writeUrl()
  await new Promise(r => setTimeout(r, 320))
  copyValue('Link', location.href)
}
</script>

<template>
  <ToolSplit :open="!!selection" @close="selection = null">
    <template #list>
      <UDashboardPanel id="map" :ui="{ body: 'p-0 sm:p-0 relative overflow-hidden' }">
        <template #header>
          <UDashboardNavbar title="Map">
            <template #leading>
              <UDashboardSidebarCollapse />
            </template>
            <template #right>
              <UButton
                icon="i-lucide-link"
                color="neutral"
                variant="ghost"
                aria-label="Copy link to this view"
                @click="share"
              />
            </template>
          </UDashboardNavbar>
          <UDashboardToolbar>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-clock" class="size-4 text-muted" />
                <USlider
                  v-model="hour"
                  :min="0"
                  :max="23.99"
                  :step="0.05"
                  class="w-32"
                />
                <span class="w-11 font-mono text-sm text-muted">{{ clock }}</span>
              </div>
              <USelect
                v-model="weather"
                :items="weatherItems"
                icon="i-lucide-cloud-sun"
                class="w-40"
              />
              <USelect
                v-model="layers"
                :items="layerItems"
                multiple
                icon="i-lucide-layers"
                placeholder="Layers"
                class="w-44"
              />
              <UDropdownMenu :items="placeItems">
                <UButton
                  label="Go to"
                  icon="i-lucide-navigation"
                  color="neutral"
                  variant="outline"
                  trailing-icon="i-lucide-chevron-down"
                />
              </UDropdownMenu>
            </div>
          </UDashboardToolbar>
        </template>

        <template #body>
          <div class="absolute inset-0" @pointerdown="onPointerDown" @pointerup="onPointerUp">
            <ClientOnly>
              <MapCanvas
                :view="initialView"
                :time="hour"
                :weather="weather"
                @ready="onReady"
              />
              <MapMarkers
                v-if="map"
                :map="map"
                :markers="markers"
                :max-distance="1500"
                :label-distance="150"
                @select="select"
              />
            </ClientOnly>
          </div>
          <div v-if="!selection" class="pointer-events-none absolute bottom-4 left-4 rounded-md bg-default/80 px-3 py-1.5 text-xs text-muted backdrop-blur">
            Click anywhere to copy its coordinates
          </div>
        </template>
      </UDashboardPanel>
    </template>

    <template #detail>
      <ToolDetailPanel
        v-if="selection"
        id="map-detail"
        :title="detailTitle"
        icon="i-lucide-map-pin"
        @close="selection = null"
      >
        <template v-if="selection.kind === 'point'">
          <ToolFacts :facts="pointFacts" />
        </template>

        <template v-else-if="selection.kind === 'interior'">
          <ClientOnly v-if="selection.item.url">
            <ToolModelViewer :url="selection.item.url" />
          </ClientOnly>
          <ToolFacts
            :facts="[
              { label: 'Name', value: selection.item.name },
              { label: 'Location', value: `vector3(${selection.item.at[selection.index]!.slice(0, 3).map(f).join(', ')})` },
              { label: 'Rooms', value: selection.item.rooms.length, copy: false },
              { label: 'Entity sets', value: selection.item.sets.length, copy: false }
            ]"
          />
          <UButton
            label="Open in Interiors"
            icon="i-lucide-door-open"
            color="neutral"
            variant="outline"
            :to="itemPath('/interiors', selection.item.name)"
            class="self-start"
          />
          <ToolSection title="Load">
            <ToolCodeSnippet :snippet="snippets.interior(selection.item.at[selection.index]![0], selection.item.at[selection.index]![1], selection.item.at[selection.index]![2], selection.item.sets.map(s => s.name))" />
          </ToolSection>
        </template>

        <template v-else-if="selection.kind === 'cutscene'">
          <ToolFacts
            :facts="[
              { label: 'Name', value: selection.item.name },
              { label: 'Duration', value: duration(selection.item.duration), copy: false },
              { label: 'Location', value: `vector3(${selection.item.at.map(f).join(', ')})` },
              { label: 'Cast', value: selection.item.cast.length, copy: false }
            ]"
          />
          <UButton
            label="Open in Cutscenes"
            icon="i-lucide-clapperboard"
            color="neutral"
            variant="outline"
            :to="itemPath('/cutscenes', selection.item.name)"
            class="self-start"
          />
          <ToolSection title="Play">
            <ToolCodeSnippet :snippet="snippets.cutscene(selection.item.name)" />
          </ToolSection>
        </template>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
