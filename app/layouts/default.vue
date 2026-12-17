<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const open = ref(false)
const close = () => {
  open.value = false
}

const links = computed<NavigationMenuItem[][]>(() => [
  [{ label: 'Overview', icon: 'i-lucide-layout-grid', to: '/', exact: true, onSelect: close }],
  ...toolGroups.map(group => [
    { label: group.label, type: 'label' as const },
    ...group.tools.map(tool => ({ label: tool.label, icon: tool.icon, to: tool.to, onSelect: close }))
  ])
])

const searchTerm = ref('')
const search = useGlobalSearch(searchTerm)
const groups = computed(() => [
  {
    id: 'tools',
    label: 'Tools',
    items: [{ label: 'Overview', icon: 'i-lucide-layout-grid', to: '/' }, ...tools.map(t => ({ label: t.label, icon: t.icon, to: t.to, suffix: t.description }))]
  },
  ...search.groups.value
])
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      id="default"
      v-model:open="open"
      collapsible
      resizable
      class="bg-elevated/25"
    >
      <template #header="{ collapsed }">
        <NuxtLink to="/" class="flex items-center gap-2 px-1.5 font-semibold text-highlighted">
          <img src="/brand/logo.webp" alt="" class="size-7 shrink-0 rounded-full object-cover">
          <span v-if="!collapsed" class="truncate">Airupt</span>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UDashboardSearchButton :collapsed="collapsed" class="bg-transparent ring-default" />

        <UNavigationMenu
          v-for="(items, i) in links"
          :key="i"
          :collapsed="collapsed"
          :items="items"
          orientation="vertical"
          tooltip
        />
      </template>
    </UDashboardSidebar>

    <UDashboardSearch
      v-model:search-term="searchTerm"
      :groups="groups"
      :loading="search.loading.value"
      placeholder="Search vehicles, peds, objects, animations, sounds…"
    />

    <slot />
  </UDashboardGroup>
</template>
