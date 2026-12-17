<script setup lang="ts">
import type { Clip } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const { items, loading, query, selected, routeId } = useToolList<Clip>(data.clips, c => c.id)
useToolSeo(routeId, 'Animations', 'Every GTA V animation dictionary and clip with its duration, with TaskPlayAnim snippets for FiveM in Lua, JavaScript and C#.')

const pedModel = ref(String(useRoute().query.ped ?? 'a_m_y_hipster_01'))
const peds = shallowRef<{ model: string, url: string | null }[]>([])
onMounted(async () => {
  peds.value = (await data.peds().catch(() => [])).filter(p => p.url && !p.model.startsWith('a_c_'))
})
const pedItems = computed(() => peds.value.map(p => p.model))
const pedUrl = computed(() => peds.value.find(p => p.model === pedModel.value)?.url ?? null)

const facts = computed(() => selected.value
  ? [
      { label: 'Dictionary', value: selected.value.dict },
      { label: 'Clip', value: selected.value.clip },
      { label: 'Duration', value: duration(selected.value.duration), copy: false }
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-person-standing"
    empty="Select an animation"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="animations-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Animations"
        :items="items"
        :item-key="c => c.id"
        :loading="loading"
        placeholder="Search dictionary or clip…"
      >
        <template #default="{ item }">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-mono text-sm text-highlighted">{{ item.clip }}</span>
            <span class="shrink-0 text-xs text-muted">{{ duration(item.duration) }}</span>
          </div>
          <div class="truncate font-mono text-xs text-muted">
            {{ item.dict }}
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="animations-detail"
        :title="selected.clip"
        icon="i-lucide-person-standing"
        @close="selected = null"
      >
        <ClientOnly>
          <AnimPlayer :dict="selected.dict" :clip="selected.clip" :ped-url="pedUrl" />
        </ClientOnly>
        <UFormField label="Ped">
          <USelectMenu v-model="pedModel" :items="pedItems" class="w-full" />
        </UFormField>
        <ToolFacts :facts="facts" />
        <ToolSection title="Play">
          <ToolCodeSnippet :snippet="snippets.anim(selected.dict, selected.clip)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
