type Result = { label: string, suffix?: string, icon: string, to: string }
type Source = { id: string, label: string, icon: string, load: () => Promise<Result[]> }

const LIMIT = 6

export function useGlobalSearch(term: Ref<string>) {
  const data = useGameData()
  const icon = (to: string) => tools.find(t => t.to === to)!.icon
  const q = itemPath

  const sources: Source[] = [
    { id: 'vehicles', label: 'Vehicles', icon: icon('/vehicles'), load: async () => (await data.vehicles()).map(v => ({ label: v.name, suffix: v.model, icon: icon('/vehicles'), to: q('/vehicles', v.model), search: v.search })) },
    { id: 'peds', label: 'Peds', icon: icon('/peds'), load: async () => (await data.peds()).map(p => ({ label: p.model, suffix: p.type, icon: icon('/peds'), to: q('/peds', p.model), search: p.search })) },
    { id: 'interiors', label: 'Interiors', icon: icon('/interiors'), load: async () => (await data.interiors()).map(i => ({ label: i.name, suffix: `${i.rooms.length} rooms`, icon: icon('/interiors'), to: q('/interiors', i.name), search: i.search })) },
    { id: 'blips', label: 'Blips', icon: icon('/blips'), load: async () => (await data.blips()).map(b => ({ label: b.name, suffix: String(b.id), icon: icon('/blips'), to: q('/blips', String(b.id)), search: b.search })) },
    { id: 'scaleforms', label: 'Scaleforms', icon: icon('/scaleforms'), load: async () => (await data.scaleforms()).map(s => ({ label: s.name, suffix: `${s.methods.length} methods`, icon: icon('/scaleforms'), to: q('/scaleforms', s.name), search: s.name.toLowerCase() })) },
    { id: 'effects', label: 'Screen effects', icon: icon('/effects'), load: async () => {
      const e = await data.effects()
      return [
        ...e.postfx.map(p => ({ label: p.name, suffix: 'Animpostfx', icon: icon('/effects'), to: q('/effects', `postfx:${p.name}`), search: p.search })),
        ...e.modifiers.map(m => ({ label: m.name, suffix: 'Timecycle modifier', icon: icon('/effects'), to: q('/effects', `modifier:${m.name}`), search: m.search }))
      ]
    } },
    { id: 'cutscenes', label: 'Cutscenes', icon: icon('/cutscenes'), load: async () => (await data.cutscenes()).map(c => ({ label: c.name, suffix: duration(c.duration), icon: icon('/cutscenes'), to: q('/cutscenes', c.name), search: c.name.toLowerCase() })) },
    { id: 'objects', label: 'Objects', icon: icon('/objects'), load: async () => (await data.props()).map(p => ({ label: p.model, suffix: p.ytyp, icon: icon('/objects'), to: q('/objects', p.model), search: p.search })) },
    { id: 'animations', label: 'Animations', icon: icon('/animations'), load: async () => (await data.clips()).map(c => ({ label: c.clip, suffix: c.dict, icon: icon('/animations'), to: q('/animations', c.id), search: c.search })) },
    { id: 'sounds', label: 'Sounds', icon: icon('/sounds'), load: async () => (await data.sounds()).map(s => ({ label: s.name, suffix: s.set, icon: icon('/sounds'), to: q('/sounds', s.id), search: s.search })) }
  ]

  const loaded = shallowRef<Record<string, (Result & { search: string })[]>>({})
  const loading = ref(false)
  const debounced = refDebounced(term, 200)

  watch(debounced, async (value) => {
    if (value.trim().length < 2 || loading.value || Object.keys(loaded.value).length === sources.length) return
    loading.value = true
    const entries = await Promise.all(sources.map(async s => [s.id, await s.load().catch(() => [])] as const))
    loaded.value = Object.fromEntries(entries) as typeof loaded.value
    loading.value = false
  })

  const groups = computed(() => {
    const value = debounced.value.trim().toLowerCase()
    if (value.length < 2) return []
    const terms = value.split(/\s+/)
    return sources.map((s) => {
      const list = loaded.value[s.id] ?? []
      const exact: Result[] = []
      const rest: Result[] = []
      for (const item of list) {
        if (!terms.every(t => item.search.includes(t))) continue
        const target = item.label.toLowerCase() === value ? exact : rest
        if (target.length < LIMIT) target.push({ label: item.label, suffix: item.suffix, icon: item.icon, to: item.to })
        if (exact.length + rest.length >= LIMIT * 2) break
      }
      return { id: s.id, label: s.label, ignoreFilter: true, items: [...exact, ...rest].slice(0, LIMIT) }
    }).filter(g => g.items.length)
  })

  return { groups, loading }
}
