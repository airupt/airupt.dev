<script setup lang="ts">
defineProps<{ icon: string, text: string }>()
</script>

<template>
  <div class="hidden flex-1 flex-col items-center justify-center gap-3 lg:flex">
    <UIcon :name="icon" class="size-24 text-dimmed" />
    <p class="text-sm text-muted">
      {{ text }}
    </p>
  </div>
</template>
