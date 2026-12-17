<script setup lang="ts">
import type { Vehicle, VehicleColor } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const vehicleClass = ref('all')
const { all, items, loading, query, selected, routeId } = useToolList<Vehicle>(data.vehicles, v => v.model, v => vehicleClass.value === 'all' || v.class === vehicleClass.value)
useToolSeo(routeId, 'Vehicles', 'Every GTA V vehicle in 3D with its spawn name, hash, paint, liveries and handling, with spawn snippets for FiveM in Lua, JavaScript and C#.')

const colors = shallowRef<VehicleColor[]>([])
onMounted(async () => {
  colors.value = await data.vehicleColors().catch(() => [])
})

const classes = computed(() => [
  { label: 'All classes', value: 'all' },
  ...[...new Set(all.value.map(v => v.class))].sort().map(c => ({ label: titleCase(c), value: c }))
])

const primary = ref(0)
const secondary = ref(0)
const livery = ref(-1)
const combos = computed(() => selected.value?.detail?.colors ?? [])
watch(() => selected.value?.model, () => {
  const first = combos.value[0]
  primary.value = first?.[0] ?? 0
  secondary.value = first?.[1] ?? 0
  livery.value = selected.value?.liveryUrls.length ? 0 : -1
}, { immediate: true })

const colorItems = computed(() => colors.value.map(c => ({ label: `${c.id} · ${c.name}`, value: c.id, chip: { color: 'neutral' as const, style: { backgroundColor: c.rgb } } })))
const hexOf = (id: number) => colors.value.find(c => c.id === id)?.rgb ?? 'transparent'
const nameOf = (id: number) => colors.value.find(c => c.id === id)?.name ?? String(id)

const facts = computed(() => {
  const v = selected.value
  if (!v) return []
  const d = v.detail
  return [
    { label: 'Spawn name', value: v.model },
    { label: 'Display name', value: v.name, mono: false },
    { label: 'Make', value: v.make || '—', mono: false, copy: !!v.make },
    { label: 'Class', value: titleCase(v.class), mono: false, copy: false },
    { label: 'Hash', value: v.hex },
    { label: 'Hash (signed)', value: v.signed },
    { label: 'Hash (unsigned)', value: v.hash },
    ...(d
      ? [
          { label: 'Seats', value: d.seats, copy: false },
          { label: 'Size (W × L × H)', value: d.size.map(n => `${n.toFixed(2)} m`).join(' × '), copy: false },
          { label: 'Handling ID', value: d.handlingId }
        ]
      : [])
  ]
})

const handling = computed(() => Object.entries(selected.value?.detail?.handling ?? {})
  .filter(([, v]) => typeof v !== 'object')
  .map(([label, value]) => ({ label, value: String(value) })))
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-car"
    empty="Select a vehicle"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="vehicles-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Vehicles"
        :items="items"
        :item-key="v => v.model"
        :loading="loading"
        :row-height="68"
        placeholder="Search name, make or hash…"
      >
        <template #filters>
          <USelect v-model="vehicleClass" :items="classes" class="w-full" />
        </template>
        <template #default="{ item }">
          <div class="flex items-center gap-3">
            <img
              v-if="item.thumb"
              :src="item.thumb"
              alt=""
              loading="lazy"
              class="h-12 w-16 shrink-0 object-contain"
            >
            <div v-else class="h-12 w-16 shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-highlighted">{{ item.name }}</span>
                <span class="shrink-0 text-xs text-muted">{{ titleCase(item.class) }}</span>
              </div>
              <div class="truncate font-mono text-xs text-muted">
                {{ item.model }}
              </div>
            </div>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="vehicles-detail"
        :title="selected.name"
        icon="i-lucide-car"
        @close="selected = null"
      >
        <ClientOnly v-if="selected.url">
          <VehiclePreview
            :vehicle="selected"
            :colors="colors"
            :primary="primary"
            :secondary="secondary"
            :livery="livery"
          />
        </ClientOnly>

        <ToolSection v-if="colors.length" title="Paint">
          <div class="grid gap-2 sm:grid-cols-2">
            <UFormField label="Primary">
              <USelectMenu
                v-model="primary"
                :items="colorItems"
                value-key="value"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Secondary">
              <USelectMenu
                v-model="secondary"
                :items="colorItems"
                value-key="value"
                class="w-full"
              />
            </UFormField>
          </div>
          <div v-if="combos.length" class="flex flex-wrap gap-1.5">
            <UTooltip v-for="(combo, i) in combos" :key="i" :text="`${nameOf(combo[0]!)} / ${nameOf(combo[1]!)}`">
              <button
                type="button"
                :class="['flex overflow-hidden rounded-md ring-2', primary === combo[0] && secondary === combo[1] ? 'ring-primary' : 'ring-default']"
                :aria-label="`Factory colour ${i + 1}`"
                @click="primary = combo[0]!; secondary = combo[1]!"
              >
                <span class="size-6" :style="{ backgroundColor: hexOf(combo[0]!) }" />
                <span class="size-6" :style="{ backgroundColor: hexOf(combo[1]!) }" />
              </button>
            </UTooltip>
          </div>
        </ToolSection>

        <ToolSection v-if="selected.liveryUrls.length" :title="`Liveries (${selected.liveryUrls.length})`">
          <div class="flex flex-wrap gap-1.5">
            <UButton
              label="None"
              size="xs"
              :color="livery === -1 ? 'primary' : 'neutral'"
              variant="subtle"
              @click="livery = -1"
            />
            <UButton
              v-for="(_, i) in selected.liveryUrls"
              :key="i"
              :label="String(i)"
              size="xs"
              :color="livery === i ? 'primary' : 'neutral'"
              variant="subtle"
              @click="livery = i"
            />
          </div>
        </ToolSection>

        <ToolFacts :facts="facts" />

        <ToolSection title="Spawn">
          <ToolCodeSnippet :snippet="snippets.vehicle(selected.model, colors.length ? { primary, secondary, livery } : undefined)" />
        </ToolSection>

        <ToolSection v-if="selected.detail?.flags.length" :title="`Flags (${selected.detail.flags.length})`">
          <div class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="flag in selected.detail.flags"
              :key="flag"
              :label="flag"
              color="neutral"
              variant="subtle"
              class="font-mono"
            />
          </div>
        </ToolSection>

        <ToolSection v-if="handling.length" title="Handling">
          <ToolFacts :facts="handling" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
