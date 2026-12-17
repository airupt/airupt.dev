<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

export type Fact = { label: string, value: string | number, copy?: boolean, mono?: boolean, to?: RouteLocationRaw }

defineProps<{ facts: Fact[] }>()

const { copy } = useClipboard()
const toast = useToast()

function copyValue(fact: Fact) {
  copy(String(fact.value))
  toast.add({ title: `${fact.label} copied`, icon: 'i-lucide-check' })
}
</script>

<template>
  <dl class="divide-y divide-default rounded-lg border border-default">
    <div v-for="fact in facts" :key="fact.label" class="flex items-center gap-3 px-3 py-2">
      <dt class="w-32 shrink-0 text-sm text-muted">
        {{ fact.label }}
      </dt>
      <dd :class="['min-w-0 flex-1 truncate text-sm', fact.mono !== false && 'font-mono']">
        <ULink v-if="fact.to" :to="fact.to" class="text-primary hover:underline">
          {{ fact.value }}
        </ULink>
        <template v-else>
          {{ fact.value }}
        </template>
      </dd>
      <UButton
        v-if="fact.copy !== false"
        icon="i-lucide-copy"
        color="neutral"
        variant="ghost"
        size="xs"
        :aria-label="`Copy ${fact.label}`"
        @click="copyValue(fact)"
      />
    </div>
  </dl>
</template>
