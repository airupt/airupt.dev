<script setup lang="ts">
defineProps<{ id: string, title: string, icon: string }>()
const emit = defineEmits<{ close: [] }>()

defineSlots<{
  default(): unknown
  right(): unknown
}>()
</script>

<template>
  <UDashboardPanel :id="id">
    <template #header>
      <UDashboardNavbar :title="title" :toggle="false">
        <template #leading>
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            class="-ms-1.5"
            aria-label="Close"
            @click="emit('close')"
          />
        </template>
        <template #right>
          <slot name="right" />
        </template>
      </UDashboardNavbar>
    </template>
    <template #body>
      <div class="flex flex-col gap-6">
        <slot />
      </div>
    </template>
  </UDashboardPanel>
</template>
