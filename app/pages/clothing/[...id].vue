<script setup lang="ts">
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { Clothing, FreemodePed } from '~/composables/useGameData'
import { selectVariant, variantNames } from '~/engine/viewer/paint.js'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const SLOTS: Record<string, string> = {
  head: 'Head', berd: 'Masks', hair: 'Hair', uppr: 'Arms', lowr: 'Legs', hand: 'Bags', feet: 'Shoes', teef: 'Accessories', accs: 'Undershirts', task: 'Body armor', decl: 'Decals', jbib: 'Tops',
  p_head: 'Hats', p_eyes: 'Glasses', p_ears: 'Ears', p_lwrist: 'Watches', p_rwrist: 'Bracelets'
}

const route = useRoute()
const router = useRouter()
const data = useGameData()
const initialId = Array.isArray(route.params.id) ? route.params.id.join('/') : String(route.params.id ?? '')
const ped = ref<FreemodePed>(route.query.ped === 'mp_f_freemode_01' || initialId.startsWith('mp_f_') ? 'mp_f_freemode_01' : 'mp_m_freemode_01')
const slot = ref(typeof route.query.slot === 'string' ? route.query.slot : 'jbib')
const showDecals = ref(false)

const { all, items, loading, query, selected, reload, routeId } = useToolList<Clothing>(
  () => data.clothing(ped.value),
  c => c.id,
  c => (slot.value === 'all' || c.slot === slot.value) && (showDecals.value || !c.decal)
)
useToolSeo(routeId, 'Clothing', 'Every freemode clothing item and prop with its component ID, drawable ID and textures for SetPedComponentVariation and SetPedPropIndex, with thumbnails and 3D previews.')

watch(ped, () => {
  router.replace({ path: '/clothing', query: { ...route.query, ped: ped.value } })
  reload()
})
watch(slot, () => router.replace({ query: { ...route.query, slot: slot.value } }))

const pedTabs = [
  { label: 'Male', value: 'mp_m_freemode_01' },
  { label: 'Female', value: 'mp_f_freemode_01' }
]

const slotItems = computed(() => {
  const counts = new Map<string, { id: number, kind: string, n: number }>()
  for (const c of all.value) {
    const e = counts.get(c.slot) ?? { id: c.slotId, kind: c.kind, n: 0 }
    e.n++
    counts.set(c.slot, e)
  }
  const entries = [...counts.entries()].sort((a, b) => Number(a[1].kind === 'prop') - Number(b[1].kind === 'prop') || a[1].id - b[1].id)
  return [
    { label: 'All', value: 'all' },
    ...entries.map(([key, e]) => ({ label: `${SLOTS[key] ?? key} (${e.kind === 'prop' ? 'prop' : 'component'} ${e.id}) · ${e.n}`, value: key }))
  ]
})

const texture = ref(0)
const gltfRef = shallowRef<GLTF | null>(null)
watch(() => selected.value?.id, () => {
  texture.value = selected.value?.defaultTexture ?? 0
}, { immediate: true })
async function applyTexture() {
  const gltf = gltfRef.value
  if (!gltf) return
  const name = variantNames(gltf)[texture.value]
  if (name) await selectVariant(gltf, name)
}
watch(texture, applyTexture)
const onLoaded = (gltf: GLTF) => {
  gltfRef.value = gltf
  applyTexture()
}

const facts = computed(() => {
  const c = selected.value
  if (!c) return []
  return [
    { label: c.kind === 'prop' ? 'Prop ID' : 'Component ID', value: c.slotId },
    { label: 'Drawable', value: c.global ?? '—', copy: c.global !== null },
    { label: 'Textures', value: `${c.textures} (0–${c.textures - 1})`, copy: false },
    { label: 'Slot', value: SLOTS[c.slot] ?? c.slot, mono: false, copy: false },
    { label: 'Collection', value: c.collection },
    { label: 'Local drawable', value: c.local, copy: false }
  ]
})
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-shirt"
    empty="Select a clothing item"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="clothing-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Clothing"
        :items="items"
        :item-key="c => c.id"
        :loading="loading"
        :row-height="68"
        placeholder="Search drawable ID or collection…"
      >
        <template #filters>
          <UTabs
            v-model="ped"
            :items="pedTabs"
            :content="false"
            size="xs"
            class="w-full"
          />
          <USelect v-model="slot" :items="slotItems" class="w-full" />
          <USwitch v-model="showDecals" label="Show decals" />
        </template>
        <template #default="{ item }">
          <div class="flex items-center gap-3">
            <img
              v-if="item.thumb"
              :src="item.thumb"
              alt=""
              loading="lazy"
              class="size-12 shrink-0 object-contain"
            >
            <div v-else class="size-12 shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-medium text-highlighted">{{ SLOTS[item.slot] ?? item.slot }} {{ item.global ?? '' }}</span>
                <span class="shrink-0 text-xs text-muted">{{ item.textures }} tex</span>
              </div>
              <div class="truncate font-mono text-xs text-muted">
                {{ item.collection }}
              </div>
            </div>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="clothing-detail"
        :title="`${SLOTS[selected.slot] ?? selected.slot} ${selected.global ?? ''}`"
        icon="i-lucide-shirt"
        @close="selected = null"
      >
        <ClientOnly v-if="selected.url">
          <ToolModelViewer :url="selected.url" @loaded="onLoaded" />
        </ClientOnly>
        <ToolSection v-if="selected.textures > 1" title="Texture">
          <div class="flex flex-wrap gap-1.5">
            <UButton
              v-for="t in selected.textures"
              :key="t"
              :label="String(t - 1)"
              size="xs"
              :color="texture === t - 1 ? 'primary' : 'neutral'"
              variant="subtle"
              :disabled="selected.placeholders.includes(t - 1)"
              :title="selected.placeholders.includes(t - 1) ? 'Placeholder texture in the game files' : undefined"
              @click="texture = t - 1"
            />
          </div>
        </ToolSection>
        <ToolFacts :facts="facts" />
        <ToolSection v-if="selected.global !== null" title="Apply">
          <ToolCodeSnippet :snippet="snippets.clothing(selected.kind, selected.slotId, selected.global, texture)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
