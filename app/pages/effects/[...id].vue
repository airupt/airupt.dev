<script setup lang="ts">
import type { Modifier, PostFx } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

type Effect = { kind: 'postfx', item: PostFx, search: string } | { kind: 'modifier', item: Modifier, search: string }

const data = useGameData()
const kind = ref<'postfx' | 'modifier'>('postfx')
const load = async () => {
  const e = await data.effects()
  return [
    ...e.postfx.map(item => ({ kind: 'postfx' as const, item, search: item.search })),
    ...e.modifiers.map(item => ({ kind: 'modifier' as const, item, search: item.search }))
  ] satisfies Effect[]
}
const keyOf = (e: Effect) => `${e.kind}:${e.item.name}`
const { items, loading, query, selected, routeId } = useToolList<Effect>(load, keyOf, e => e.kind === kind.value)
useToolSeo(routeId, 'Screen effects', 'Every GTA V animpostfx effect and timecycle modifier with its layers and values, with FiveM snippets.')

const tabs = [
  { label: 'Animpostfx', value: 'postfx' },
  { label: 'Timecycle modifiers', value: 'modifier' }
]

const modifiers = shallowRef(new Map<string, Modifier>())
onMounted(async () => {
  modifiers.value = new Map((await data.effects()).modifiers.map(m => [m.name, m]))
})

const vars = computed(() => selected.value?.kind === 'modifier'
  ? Object.entries(selected.value.item.vars).map(([name, [value]]) => ({ label: name, value: value }))
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-sparkles"
    empty="Select an effect"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="effects-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Screen effects"
        :items="items"
        :item-key="keyOf"
        :loading="loading"
        placeholder="Search effect…"
      >
        <template #filters>
          <UTabs
            v-model="kind"
            :items="tabs"
            :content="false"
            size="xs"
            class="w-full"
          />
        </template>
        <template #default="{ item }">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-mono text-sm text-highlighted">{{ item.item.name }}</span>
            <span v-if="item.kind === 'postfx'" class="shrink-0 text-xs text-muted">{{ item.item.layers.length }} layers</span>
            <span v-else class="shrink-0 text-xs text-muted">{{ Object.keys(item.item.vars).length }} values</span>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="effects-detail"
        :title="selected.item.name"
        icon="i-lucide-sparkles"
        @close="selected = null"
      >
        <template v-if="selected.kind === 'postfx'">
          <ClientOnly>
            <EffectPreview :key="selected.item.name" :postfx="selected.item" :modifiers="modifiers" />
          </ClientOnly>
          <ToolFacts :facts="[{ label: 'Name', value: selected.item.name }, { label: 'Priority', value: selected.item.priority, copy: false }]" />
          <ToolSection :title="`Layers (${selected.item.layers.length})`">
            <UTable
              :data="selected.item.layers"
              :columns="[
                { accessorKey: 'modifier', header: 'Modifier' },
                { accessorKey: 'mode', header: 'Mode' },
                { accessorKey: 'in', header: 'In (ms)' },
                { accessorKey: 'hold', header: 'Hold (ms)' },
                { accessorKey: 'out', header: 'Out (ms)' },
                { accessorKey: 'loop', header: 'Loop' }
              ]"
              class="rounded-lg border border-default"
            />
          </ToolSection>
          <ToolSection title="Play">
            <ToolCodeSnippet :snippet="snippets.postfx(selected.item.name)" />
          </ToolSection>
        </template>
        <template v-else>
          <ClientOnly>
            <EffectPreview :key="selected.item.name" :modifier="selected.item" :modifiers="modifiers" />
          </ClientOnly>
          <ToolFacts :facts="[{ label: 'Name', value: selected.item.name }, { label: 'Source', value: selected.item.source, copy: false }]" />
          <ToolSection title="Apply">
            <ToolCodeSnippet :snippet="snippets.modifier(selected.item.name)" />
          </ToolSection>
          <ToolSection :title="`Values (${vars.length})`">
            <ToolFacts :facts="vars" />
          </ToolSection>
        </template>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
