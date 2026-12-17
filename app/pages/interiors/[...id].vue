<script setup lang="ts">
import type { Interior } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const { items, loading, query, selected, routeId } = useToolList<Interior>(data.interiors, i => i.name)
const setUrl = ref<string | null>(null)
watch(selected, () => {
  setUrl.value = null
})
useToolSeo(routeId, 'Interiors', 'GTA V interiors with their coordinates, rooms and entity sets, previewable in 3D, with ActivateInteriorEntitySet snippets for FiveM.')

const facts = computed(() => {
  const it = selected.value
  if (!it) return []
  return [
    { label: 'Name', value: it.name },
    { label: 'Hash', value: it.hex },
    { label: 'Archetype file', value: `${it.ytyp}.ytyp` },
    ...it.at.map((p, i) => ({ label: it.at.length > 1 ? `Location ${i + 1}` : 'Location', value: `vector3(${p.slice(0, 3).map(n => n.toFixed(2)).join(', ')})`, to: { path: '/map', query: { at: p.slice(0, 3).join(','), focus: `interior:${it.name}` } } })),
    { label: 'Entities', value: it.entities.toLocaleString('en'), copy: false },
    { label: 'Portals', value: it.portals, copy: false }
  ]
})

const snippet = computed(() => {
  const it = selected.value
  const at = it?.at[0]
  return it && at ? snippets.interior(at[0], at[1], at[2], it.sets.map(s => s.name)) : null
})
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-door-open"
    empty="Select an interior"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="interiors-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Interiors"
        :items="items"
        :item-key="i => i.name"
        :loading="loading"
        placeholder="Search interior or entity set…"
        :row-height="64"
      >
        <template #default="{ item }">
          <div class="flex items-center gap-3">
            <img
              v-if="item.thumb"
              :src="item.thumb"
              alt=""
              loading="lazy"
              class="h-12 w-20 shrink-0 object-contain"
            >
            <div v-else class="h-12 w-20 shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-mono text-sm text-highlighted">{{ item.name }}</span>
                <span v-if="item.sets.length" class="shrink-0 text-xs text-muted">{{ item.sets.length }} sets</span>
              </div>
              <div class="truncate text-xs text-muted">
                {{ item.rooms.length }} rooms
              </div>
            </div>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="interiors-detail"
        :title="selected.name"
        icon="i-lucide-door-open"
        @close="selected = null"
      >
        <template #right>
          <UButton
            v-if="selected.at[0]"
            label="Show on map"
            icon="i-lucide-map"
            color="neutral"
            variant="outline"
            :to="{ path: '/map', query: { at: selected.at[0].slice(0, 3).join(','), focus: `interior:${selected.name}` } }"
          />
        </template>
        <ClientOnly v-if="selected.url">
          <ToolModelViewer :url="setUrl ?? selected.url" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection v-if="selected.sets.length" :title="`Entity sets (${selected.sets.length})`">
          <div class="flex flex-wrap gap-1.5">
            <UButton
              v-for="set in selected.sets"
              :key="set.name"
              :label="set.name"
              size="xs"
              :color="setUrl === set.url && set.url ? 'primary' : 'neutral'"
              variant="subtle"
              :disabled="!set.url"
              @click="setUrl = setUrl === set.url ? null : set.url"
            />
          </div>
        </ToolSection>
        <ToolSection :title="`Rooms (${selected.rooms.length})`">
          <div class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="room in selected.rooms"
              :key="room.name"
              :label="room.name"
              color="neutral"
              variant="subtle"
            />
          </div>
        </ToolSection>
        <ToolSection v-if="snippet" title="Load">
          <ToolCodeSnippet :snippet="snippet" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
