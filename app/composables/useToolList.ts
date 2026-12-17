export function useToolList<T extends { search: string }>(load: () => Promise<T[]>, key: (item: T) => string, filter?: (item: T) => boolean) {
  const route = useRoute()
  const router = useRouter()
  const all = shallowRef<T[]>([])
  const loading = ref(true)
  const error = ref<string | null>(null)
  const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
  const debounced = refDebounced(query, 150)

  const items = computed(() => {
    const q = debounced.value.trim().toLowerCase()
    const terms = q ? q.split(/\s+/) : []
    return all.value.filter(item => (!filter || filter(item)) && terms.every(t => item.search.includes(t)))
  })

  const base = `/${route.path.split('/')[1]}`
  const routeId = computed(() => {
    const param = route.params.id
    const fromPath = Array.isArray(param) ? param.join('/') : param
    if (fromPath) return fromPath
    return typeof route.query.id === 'string' ? route.query.id : null
  })

  const selected = computed<T | null>({
    get: () => {
      const id = routeId.value
      if (!id) return null
      const lower = id.toLowerCase()
      return all.value.find(item => key(item) === id) ?? all.value.find(item => key(item).toLowerCase() === lower) ?? null
    },
    set: (item) => {
      const { id: _, ...query } = route.query
      router.replace({ path: item ? itemPath(base, key(item)) : base, query })
    }
  })

  watch(debounced, (q) => {
    router.replace({ query: { ...route.query, q: q || undefined } })
  })

  const reload = async () => {
    loading.value = true
    try {
      all.value = await load()
      error.value = null
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
    } finally {
      loading.value = false
    }
  }

  onMounted(reload)

  return { all, items, loading, error, query, selected, reload, routeId }
}
