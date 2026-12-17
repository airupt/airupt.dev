export function useToolSeo(routeId: Ref<string | null>, label: string, description: string) {
  useSeoMeta({
    title: () => routeId.value ? `${routeId.value.split('/').pop()} · ${label}` : label,
    description: () => routeId.value ? `${routeId.value} in ${label}: ${description}` : description,
    ogTitle: () => routeId.value ? `${routeId.value.split('/').pop()} · ${label} · Airupt` : `${label} · Airupt`,
    ogDescription: () => routeId.value ? `${routeId.value} in ${label}: ${description}` : description
  })
}
