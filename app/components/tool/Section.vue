<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="flex flex-col gap-2">
    <h3 class="text-sm font-medium text-highlighted">
      {{ title }}
    </h3>
    <slot />
  </section>
</template>
