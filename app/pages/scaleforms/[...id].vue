<script setup lang="ts">
import type { Scaleform, ScaleformMethod } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const { items, loading, query, selected, routeId } = useToolList<Scaleform>(data.scaleforms, s => s.name)
const method = ref<ScaleformMethod | null>(null)
watch(selected, (s) => {
  method.value = s?.methods.find(m => m.name.startsWith('SHOW_') && m.params.length) ?? s?.methods[0] ?? null
}, { immediate: true })
useToolSeo(routeId, 'Scaleforms', 'Every GTA V scaleform movie with the methods and parameters it exposes, with ready-to-use FiveM snippets.')

const facts = computed(() => selected.value
  ? [
      { label: 'Movie', value: selected.value.name },
      { label: 'Size', value: bytes(selected.value.size), copy: false },
      { label: 'Packs', value: selected.value.packs.join(', '), copy: false, mono: false }
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-monitor-play"
    empty="Select a scaleform"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="scaleforms-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Scaleforms"
        :items="items"
        :item-key="s => s.name"
        :loading="loading"
        placeholder="Search movie or method…"
      >
        <template #default="{ item }">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-mono text-sm text-highlighted">{{ item.name }}</span>
            <span class="shrink-0 text-xs text-muted">{{ item.methods.length }} methods</span>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="scaleforms-detail"
        :title="selected.name"
        icon="i-lucide-monitor-play"
        @close="selected = null"
      >
        <ClientOnly>
          <ScaleformPlayer :movie="selected.name" :method="method" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection v-if="selected.methods.length" :title="`Methods (${selected.methods.length})`">
          <div class="divide-y divide-default rounded-lg border border-default">
            <button
              v-for="m in selected.methods"
              :key="m.name"
              type="button"
              :class="['block w-full px-3 py-2 text-left', method?.name === m.name ? 'bg-primary/10' : 'hover:bg-elevated/50']"
              @click="method = m"
            >
              <span class="font-mono text-sm text-highlighted">{{ m.name }}</span>
              <span class="font-mono text-sm text-muted">({{ m.params.join(', ') }})</span>
            </button>
          </div>
        </ToolSection>
        <ToolSection :title="method ? `Call ${method.name}` : 'Load'">
          <ToolCodeSnippet :snippet="snippets.scaleform(selected.name, method?.name ?? 'INITIALISE', method?.params ?? [])" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
