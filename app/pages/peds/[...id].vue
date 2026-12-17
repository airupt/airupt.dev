<script setup lang="ts">
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { Ped } from '~/composables/useGameData'
import { showDefaultDrawables } from '~/engine/viewer/paint.js'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const pedType = ref('all')
const { all, items, loading, query, selected, routeId } = useToolList<Ped>(data.peds, p => p.model, p => pedType.value === 'all' || p.type === pedType.value)
useToolSeo(routeId, 'Peds', 'Every GTA V ped model in 3D with its hash, type and components, with spawn snippets for FiveM in Lua, JavaScript and C#.')

const prepare = (gltf: GLTF) => showDefaultDrawables(gltf.scene)
const components = computed(() => Object.entries(selected.value?.components ?? {}).map(([name, list]) => ({ label: name, value: `${list.length} drawables, ${list.reduce((n, d) => n + d.textures, 0)} textures`, copy: false })))

const types = computed(() => [
  { label: 'All types', value: 'all' },
  ...[...new Set(all.value.map(p => p.type))].sort().map(t => ({ label: t, value: t }))
])

const facts = computed(() => selected.value
  ? [
      { label: 'Model', value: selected.value.model },
      { label: 'Type', value: selected.value.type, mono: false, copy: false },
      { label: 'Hash', value: selected.value.hex },
      { label: 'Hash (signed)', value: selected.value.signed },
      { label: 'Hash (unsigned)', value: selected.value.hash }
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-user-round"
    empty="Select a ped"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="peds-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Peds"
        :items="items"
        :item-key="p => p.model"
        :loading="loading"
        :row-height="68"
        placeholder="Search model or hash…"
      >
        <template #filters>
          <USelect v-model="pedType" :items="types" class="w-full" />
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
            <span class="min-w-0 flex-1 truncate font-mono text-sm text-highlighted">{{ item.model }}</span>
            <span class="shrink-0 text-xs text-muted">{{ item.type }}</span>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="peds-detail"
        :title="selected.model"
        icon="i-lucide-user-round"
        @close="selected = null"
      >
        <ClientOnly v-if="selected.url">
          <ToolModelViewer :url="selected.url" :prepare="prepare" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection title="Spawn">
          <ToolCodeSnippet :snippet="snippets.ped(selected.model)" />
        </ToolSection>
        <ToolSection v-if="components.length" title="Components">
          <ToolFacts :facts="components" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
