<script setup lang="ts">
useSeoMeta({ title: 'Airupt — Free GTA V tools for FiveM developers' })
</script>

<template>
  <UDashboardPanel id="overview">
    <template #header>
      <UDashboardNavbar title="Overview">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-col gap-8">
        <div class="flex flex-col gap-1">
          <h1 class="text-2xl font-semibold text-highlighted">
            GTA V tools for FiveM developers
          </h1>
          <p class="text-muted">
            Names, hashes, IDs and coordinates straight from the game files, with snippets in Lua, JavaScript and C#. Free to use.
          </p>
        </div>
        <section v-for="group in toolGroups" :key="group.label" class="flex flex-col gap-3">
          <h2 class="text-sm font-medium text-muted">
            {{ group.label }}
          </h2>
          <UPageGrid class="gap-4 lg:grid-cols-3">
            <UPageCard
              v-for="tool in group.tools"
              :key="tool.to"
              :title="tool.label"
              :description="tool.description"
              :icon="tool.icon"
              :to="tool.to"
              variant="subtle"
            />
          </UPageGrid>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>
