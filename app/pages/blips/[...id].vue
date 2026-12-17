<script setup lang="ts">
import type { Blip } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const { items, loading, query, selected, routeId } = useToolList<Blip>(data.blips, b => String(b.id))
useToolSeo(routeId, 'Blips', 'Every GTA V blip sprite with its ID and name, with SetBlipSprite snippets for FiveM in Lua, JavaScript and C#.')

const facts = computed(() => selected.value
  ? [
      { label: 'Sprite ID', value: selected.value.id },
      { label: 'Name', value: selected.value.name }
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-map-pin"
    empty="Select a blip"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="blips-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Blips"
        :items="items"
        :item-key="b => String(b.id)"
        :loading="loading"
        placeholder="Search ID or name…"
      >
        <template #default="{ item }">
          <div class="flex items-center gap-3">
            <span class="flex size-7 shrink-0 items-center justify-center rounded-md bg-(--ui-color-neutral-500)">
              <span class="size-5 [&>svg]:size-full" v-html="item.svg" />
            </span>
            <span class="w-10 shrink-0 font-mono text-sm text-muted">{{ item.id }}</span>
            <span class="truncate font-mono text-sm text-highlighted">{{ item.name }}</span>
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="blips-detail"
        :title="selected.name"
        icon="i-lucide-map-pin"
        @close="selected = null"
      >
        <div class="flex items-center justify-center rounded-lg bg-(--ui-color-neutral-500) py-10">
          <span
            class="size-24 [&>svg]:size-full"
            role="img"
            :aria-label="selected.name"
            v-html="selected.svg"
          />
        </div>
        <ToolFacts :facts="facts" />
        <ToolSection title="Create">
          <ToolCodeSnippet :snippet="snippets.blip(selected.id)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
