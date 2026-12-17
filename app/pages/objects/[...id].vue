<script setup lang="ts">
import type { Prop } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const only3d = ref(true)
const { items, loading, query, selected, routeId } = useToolList<Prop>(data.props, p => p.model, p => !only3d.value || !!p.url)
useToolSeo(routeId, 'Objects', 'Every GTA V prop with its hash, archetype file and dimensions, previewable in 3D, with CreateObject snippets for FiveM.')

const facts = computed(() => {
  const p = selected.value
  if (!p) return []
  return [
    { label: 'Model', value: p.model },
    { label: 'Hash', value: p.hex },
    { label: 'Hash (signed)', value: p.signed },
    { label: 'Hash (unsigned)', value: p.hash },
    { label: 'Archetype file', value: `${p.ytyp}.ytyp` },
    ...(p.size ? [{ label: 'Size (W × D × H)', value: p.size.map(n => `${n.toFixed(2)} m`).join(' × '), copy: false }] : []),
    ...(p.triangles ? [{ label: 'Triangles', value: p.triangles.toLocaleString('en'), copy: false }] : [])
  ]
})
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-box"
    empty="Select an object"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="objects-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Objects"
        :items="items"
        :item-key="p => p.model"
        :loading="loading"
        placeholder="Search model, archetype or hash…"
        :row-height="64"
      >
        <template #filters>
          <USwitch v-model="only3d" label="Only with 3D preview" />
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
                <span class="truncate font-mono text-sm text-highlighted">{{ item.model }}</span>
                <UIcon v-if="item.url" name="i-lucide-rotate-3d" class="size-4 shrink-0 text-muted" />
              </div>
              <div class="truncate text-xs text-muted">
                {{ item.ytyp }}
              </div>
            </div>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="objects-detail"
        :title="selected.model"
        icon="i-lucide-box"
        @close="selected = null"
      >
        <ClientOnly v-if="selected.url">
          <ToolModelViewer :url="selected.url" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection title="Spawn">
          <ToolCodeSnippet :snippet="snippets.object(selected.model)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
