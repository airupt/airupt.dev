<script setup lang="ts">
import type { Cutscene } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const { items, loading, query, selected, routeId } = useToolList<Cutscene>(data.cutscenes, c => c.name)
const KIND = ['Camera', 'Ped', 'Prop', 'Vehicle', 'Weapon']
const TOOL = ['', '/peds', '/objects', '/vehicles', '/objects']
useToolSeo(routeId, 'Cutscenes', 'Every GTA V cutscene with its duration, location and cast, with RequestCutscene snippets for FiveM.')

const cast = computed(() => {
  const groups = new Map<string, { model: string, kind: string, to: string, count: number }>()
  for (const c of selected.value?.cast ?? []) {
    const key = c.model.toLowerCase()
    const entry = groups.get(key) ?? { model: c.model, kind: KIND[c.kind] ?? 'Object', to: TOOL[c.kind] ?? '/objects', count: 0 }
    entry.count++
    groups.set(key, entry)
  }
  return [...groups.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.model.localeCompare(b.model))
})

const facts = computed(() => selected.value
  ? [
      { label: 'Name', value: selected.value.name },
      { label: 'Duration', value: duration(selected.value.duration), copy: false },
      { label: 'Location', value: `vector3(${selected.value.at.map(n => n.toFixed(2)).join(', ')})`, to: { path: '/map', query: { at: selected.value.at.join(','), focus: `cutscene:${selected.value.name}` } } }
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-clapperboard"
    empty="Select a cutscene"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="cutscenes-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Cutscenes"
        :items="items"
        :item-key="c => c.name"
        :loading="loading"
        placeholder="Search cutscene or cast model…"
      >
        <template #default="{ item }">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-mono text-sm text-highlighted">{{ item.name }}</span>
            <span class="shrink-0 text-xs text-muted">{{ duration(item.duration) }}</span>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="cutscenes-detail"
        :title="selected.name"
        icon="i-lucide-clapperboard"
        @close="selected = null"
      >
        <template #right>
          <UButton
            label="Show on map"
            icon="i-lucide-map"
            color="neutral"
            variant="outline"
            :to="{ path: '/map', query: { at: selected.at.join(','), focus: `cutscene:${selected.name}` } }"
          />
        </template>
        <ClientOnly>
          <CutscenePlayer :cutscene="selected" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection :title="`Cast (${cast.length})`">
          <ToolFacts :facts="cast.map(c => ({ label: c.count > 1 ? `${c.kind} ×${c.count}` : c.kind, value: c.model, to: itemPath(c.to, c.model) }))" />
        </ToolSection>
        <ToolSection title="Play">
          <ToolCodeSnippet :snippet="snippets.cutscene(selected.name)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
