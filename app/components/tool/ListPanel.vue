<script setup lang="ts" generic="T">
const props = withDefaults(defineProps<{
  id: string
  title: string
  items: T[]
  itemKey: (item: T) => string
  rowHeight?: number
  loading?: boolean
  placeholder?: string
}>(), { rowHeight: 52, loading: false, placeholder: 'Search…' })

const query = defineModel<string>('query', { default: '' })
const selected = defineModel<T | null>('selected', { default: null })

defineSlots<{
  default(props: { item: T, active: boolean }): unknown
  filters(): unknown
}>()

const isActive = (item: T) => !!selected.value && props.itemKey(selected.value) === props.itemKey(item)
</script>

<template>
  <UDashboardPanel
    :id="id"
    :default-size="28"
    :min-size="20"
    :max-size="40"
    resizable
  >
    <template #header>
      <UDashboardNavbar :title="title">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #trailing>
          <UBadge :label="items.length.toLocaleString('en')" variant="subtle" />
        </template>
      </UDashboardNavbar>
      <UDashboardToolbar>
        <div class="flex w-full flex-col gap-2 py-2">
          <UInput
            v-model="query"
            icon="i-lucide-search"
            :placeholder="placeholder"
            class="w-full"
          />
          <slot name="filters" />
        </div>
      </UDashboardToolbar>
    </template>

    <template #body>
      <div v-if="loading" class="flex flex-1 items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
      </div>
      <div v-else-if="!items.length" class="flex flex-1 items-center justify-center text-sm text-muted">
        No results
      </div>
      <UScrollArea
        v-else
        v-slot="{ item }"
        :items="items"
        :virtualize="{ estimateSize: rowHeight }"
        class="-mx-4 -my-4 flex-1 sm:-mx-6 sm:-my-6"
      >
        <button
          type="button"
          :class="[
            'block w-full border-l-2 px-4 py-2.5 text-left transition-colors sm:px-6',
            isActive(item) ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-elevated/50'
          ]"
          @click="selected = item"
        >
          <slot :item="item" :active="isActive(item)" />
        </button>
      </UScrollArea>
    </template>
  </UDashboardPanel>
</template>
