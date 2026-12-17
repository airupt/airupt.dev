<script setup lang="ts">
import type { Sound } from '~/composables/useGameData'

definePageMeta({ key: r => r.path.split('/')[1] ?? '' })

const data = useGameData()
const playable = ref(true)
const { items, loading, query, selected, routeId } = useToolList<Sound>(data.sounds, s => s.id, s => !playable.value || !!s.url)
useToolSeo(routeId, 'Sounds', 'GTA V sound names and soundsets, playable in the browser, with PlaySoundFrontend snippets for FiveM.')

const facts = computed(() => selected.value
  ? [
      { label: 'Sound', value: selected.value.name },
      { label: 'Soundset', value: selected.value.set },
      ...(selected.value.length ? [{ label: 'Length', value: duration(selected.value.length), copy: false }] : [])
    ]
  : [])
</script>

<template>
  <ToolSplit
    :open="!!selected"
    icon="i-lucide-audio-lines"
    empty="Select a sound"
    @close="selected = null"
  >
    <template #list>
      <ToolListPanel
        id="sounds-list"
        v-model:query="query"
        v-model:selected="selected"
        title="Sounds"
        :items="items"
        :item-key="s => s.id"
        :loading="loading"
        placeholder="Search sound or soundset…"
      >
        <template #filters>
          <USwitch v-model="playable" label="Only playable" />
        </template>
        <template #default="{ item }">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-mono text-sm text-highlighted">{{ item.name }}</span>
            <UIcon v-if="item.url" name="i-lucide-volume-2" class="size-4 shrink-0 text-muted" />
          </div>
          <div class="truncate font-mono text-xs text-muted">
            {{ item.set }}
          </div>
        </template>
      </ToolListPanel>
    </template>
    <template #detail>
      <ToolDetailPanel
        v-if="selected"
        id="sounds-detail"
        :title="selected.name"
        icon="i-lucide-audio-lines"
        @close="selected = null"
      >
        <ClientOnly v-if="selected.url">
          <SoundPlayer :url="selected.url" />
        </ClientOnly>
        <ToolFacts :facts="facts" />
        <ToolSection title="Play">
          <ToolCodeSnippet :snippet="snippets.sound(selected.name, selected.set)" />
        </ToolSection>
      </ToolDetailPanel>
    </template>
  </ToolSplit>
</template>
