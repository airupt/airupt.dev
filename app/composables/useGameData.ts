import { hex, joaat, signed } from '~/utils/joaat'

type Columns<K extends string> = Record<K, (string | number)[]>

export type Hashed = { hash: number, hex: string, signed: number, search: string }
export type VehicleDetail = {
  seats: number
  wheels: number
  size: [number, number, number]
  layout: string
  handlingId: string
  handling: Record<string, number | number[] | string>
  flags: string[]
  colors: number[][]
  liveries: string[]
  kits: string[]
}
const PED_TYPES: Record<string, string> = {
  civmale: 'Civilian male',
  civfemale: 'Civilian female',
  animal: 'Animal',
  army: 'Army',
  cop: 'Cop',
  swat: 'SWAT',
  hash_a49e591c: 'Cop',
  hash_0cdc5452: 'Player 0',
  hash_bea537e5: 'Player 1',
  hash_7af2b04d: 'Player 2',
  hash_b0423aa0: 'Medic',
  hash_fc2ca767: 'Fireman'
}

export type Vehicle = Hashed & { model: string, name: string, make: string, class: string, type: string, url: string | null, thumb: string | null, liveryUrls: string[], detail: VehicleDetail | null }
export type VehicleColor = { id: number, name: string, rgb: string, metallic: string }
export type PedComponent = { drawable: number, name: string, textures: number }
export type Ped = Hashed & { model: string, type: string, url: string | null, thumb: string | null, components: Record<string, PedComponent[]> }
export type Prop = Hashed & { model: string, ytyp: string, triangles?: number, size?: [number, number, number], url: string | null, thumb: string | null }
export type FreemodePed = 'mp_m_freemode_01' | 'mp_f_freemode_01'
type Collection = { ped: FreemodePed, collection: string, pack: string, loadIndex: number }
type RawItem = { component: string, componentId: number, drawable: number, file: string, textures: number, global?: number, empty?: boolean, decal?: boolean, placeholderTextures?: number[], defaultTexture?: number, allPlaceholder?: boolean }
type RawProp = { anchor: string, anchorId: number, prop: number, file: string, textures: number, global?: number, empty?: boolean }
export type Clothing = { id: string, ped: FreemodePed, collection: string, pack: string, kind: 'component' | 'prop', slot: string, slotId: number, local: number, global: number | null, textures: number, placeholders: number[], defaultTexture: number, decal: boolean, url: string | null, thumb: string | null, search: string }
export type Room = { name: string, count: number }
export type EntitySet = { name: string, count: number, url: string | null }
export type Interior = Hashed & { name: string, ytyp: string, at: [number, number, number][], entities: number, triangles: number, portals: number, rooms: Room[], sets: EntitySet[], url: string | null, thumb: string | null }
export type Clip = { id: string, dict: string, clip: string, duration: number, search: string }
export type CastMember = { kind: number, label: string, model: string }
export type Cutscene = { name: string, duration: number, at: [number, number, number], cast: CastMember[], objects: CastMember[], search: string }
export type ScaleformMethod = { name: string, params: string[] }
export type Scaleform = { name: string, source: string, packs: string[], size: number, methods: ScaleformMethod[], search: string }
export type Blip = { id: number, name: string, svg: string, search: string }
export type Sound = { name: string, set: string, length: number, synth: boolean, url: string | null, id: string, search: string }
export type PostFx = { name: string, priority: number, layers: { modifier: string, mode: string, delay: number, in: number, hold: number, out: number, loop: string, disabled: boolean }[], search: string }
export type Modifier = { name: string, flags: number, source: string, vars: Record<string, [number, number]>, search: string }

const memo = new Map<string, Promise<unknown>>()
const once = <T>(key: string, load: () => Promise<T>) => {
  if (!memo.has(key)) memo.set(key, load().catch((err) => {
    memo.delete(key)
    throw err
  }))
  return memo.get(key) as Promise<T>
}

const hashed = (name: string, extra = ''): Hashed => {
  const h = joaat(name)
  return { hash: h, hex: hex(h), signed: signed(h), search: `${name} ${extra} ${hex(h)} ${h} ${signed(h)}`.toLowerCase() }
}

const rows = <K extends string>(cols: Columns<K>) => {
  const keys = Object.keys(cols) as K[]
  return cols[keys[0]!]!.map((_, i) => Object.fromEntries(keys.map(k => [k, cols[k][i]])) as Record<K, string | number>)
}

const isHashName = (s: string) => /^0x[0-9a-f]{8}$/i.test(s)
const byName = <T extends { name: string }>(a: T, b: T) => Number(isHashName(a.name)) - Number(isHashName(b.name)) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })

export function useGameData() {
  const { index, json, base } = useCdn()

  const hashes = () => once('hashes', () => json<{
    vehicles: Columns<'model' | 'name' | 'make' | 'class' | 'type'>
    peds: Columns<'model' | 'type'>
    props: Columns<'model' | 'size' | 'ytyp'>
    ytyps: string[]
  }>('model-hashes/v1', 'models'))

  const models = () => index('models/v2')
  const modelUrl = (idx: Record<string, string>, key: string) => idx[key] ? `${base}models/v2/${idx[key]}` : null

  const vehicles = () => once('vehicles', async () => {
    const [h, idx, meta] = await Promise.all([
      hashes(),
      models(),
      json<(VehicleDetail & { model: string })[]>('models/v2', 'vehicles/vehicles')
    ])
    const details = new Map(meta.map(m => [m.model, m]))
    return rows(h.vehicles).map((r) => {
      const v = r as Record<'model' | 'name' | 'make' | 'class' | 'type', string>
      const detail = details.get(v.model) ?? null
      return {
        ...v,
        url: modelUrl(idx, `vehicles/${v.model}`),
        thumb: modelUrl(idx, `thumbs/vehicles/${v.model}`),
        liveryUrls: (detail?.liveries ?? []).map((_, i) => modelUrl(idx, `vehicles/${v.model}.livery${i}`)).filter((u): u is string => !!u),
        detail,
        ...hashed(v.model, `${v.name} ${v.make} ${v.class}`)
      } satisfies Vehicle
    })
  })

  const vehicleColors = () => once('vehicleColors', () => json<{ colors: VehicleColor[] }>('models/v2', 'vehicles/colors').then(d => d.colors))

  const vehicleOverlay = async (model: string, name: string) => modelUrl(await models(), `vehicles/${model}.${name}`)

  const peds = () => once('peds', async () => {
    const [h, idx, meta] = await Promise.all([
      hashes(),
      models(),
      json<{ model: string, components: Record<string, PedComponent[]> }[]>('models/v2', 'peds/peds')
    ])
    const comps = new Map(meta.map(m => [m.model, m.components]))
    return rows(h.peds).map((r) => {
      const raw = r as Record<'model' | 'type', string>
      const p = { model: raw.model, type: PED_TYPES[raw.type] ?? titleCase(raw.type) }
      return {
        ...p,
        url: modelUrl(idx, `peds/${p.model}`),
        thumb: modelUrl(idx, `thumbs/peds/${p.model}`),
        components: comps.get(p.model) ?? {},
        ...hashed(p.model, p.type)
      } satisfies Ped
    })
  })

  const clothing = (ped: FreemodePed) => once(`clothing:${ped}`, async () => {
    const [idx, collections] = await Promise.all([
      models(),
      json<Collection[]>('models/v2', 'freemode/collections')
    ])
    const own = collections.filter(c => c.ped === ped)
    const lists = await Promise.all(own.map(async c => [
      c,
      await json<RawItem[]>('models/v2', `freemode/${ped}/${c.collection}/items`).catch(() => []),
      await json<RawProp[]>('models/v2', `freemode/${ped}/${c.collection}/props`).catch(() => [])
    ] as const))
    const out: Clothing[] = []
    for (const [c, items, props] of lists) {
      const path = `freemode/${ped}/${c.collection}/`
      for (const it of items) {
        if (it.empty || it.allPlaceholder) continue
        out.push({
          id: `${c.collection}/${it.file}`,
          ped,
          collection: c.collection,
          pack: c.pack,
          kind: 'component',
          slot: it.component,
          slotId: it.componentId,
          local: it.drawable,
          global: it.global ?? null,
          textures: it.textures,
          placeholders: it.placeholderTextures ?? [],
          defaultTexture: it.defaultTexture ?? 0,
          decal: !!it.decal,
          url: modelUrl(idx, path + it.file),
          thumb: modelUrl(idx, `thumbs/${path}${it.file}`),
          search: `${it.component} ${c.collection} ${it.file} ${it.global ?? ''}`.toLowerCase()
        })
      }
      for (const p of props) {
        if (p.empty) continue
        out.push({
          id: `${c.collection}/${p.file}`,
          ped,
          collection: c.collection,
          pack: c.pack,
          kind: 'prop',
          slot: p.anchor,
          slotId: p.anchorId,
          local: p.prop,
          global: p.global ?? null,
          textures: p.textures,
          placeholders: [],
          defaultTexture: 0,
          decal: false,
          url: modelUrl(idx, path + p.file),
          thumb: modelUrl(idx, `thumbs/${path}${p.file}`),
          search: `${p.anchor} ${c.collection} ${p.file} ${p.global ?? ''}`.toLowerCase()
        })
      }
    }
    return out.sort((a, b) => Number(a.kind === 'prop') - Number(b.kind === 'prop') || a.slotId - b.slotId || (a.global ?? 1e9) - (b.global ?? 1e9))
  })

  const props = () => once('props', async () => {
    const [h, idx, objects] = await Promise.all([
      hashes(),
      models(),
      json<{ rows: [string, number, number, number, number, string][] }>('objects/v1', 'props')
    ])
    const detail = new Map(objects.rows.map(([name, triangles, w, d, ht]) => [name, { triangles, size: [w, d, ht] as [number, number, number] }]))
    return h.props.model.map((m, i) => {
      const model = m as string
      const ytyp = h.ytyps[h.props.ytyp[i] as number] ?? ''
      return { model, ytyp, ...detail.get(model), url: modelUrl(idx, `objects/${model}`), thumb: modelUrl(idx, `thumbs/objects/${model}`), ...hashed(model, ytyp) } satisfies Prop
    })
  })

  const interiors = () => once('interiors', async () => {
    const [idx, data] = await Promise.all([
      models(),
      json<{ interiors: { name: string, ytyp: string, at?: [number, number, number][], entities: number, triangles: number, portals: number, rooms: [string, number][], sets: [string, number][] }[] }>('models/v2', 'interiors/interiors')
    ])
    return data.interiors.map(it => ({
      name: it.name,
      ytyp: it.ytyp,
      at: it.at ?? [],
      entities: it.entities,
      triangles: it.triangles,
      portals: it.portals,
      rooms: it.rooms.map(([name, count]) => ({ name, count })),
      sets: it.sets.map(([name, count]) => ({ name, count, url: modelUrl(idx, `interiors/sets/${it.name}/${name}`) })),
      url: modelUrl(idx, `interiors/models/${it.name}`),
      thumb: modelUrl(idx, `thumbs/interiors/${it.name}`),
      ...hashed(it.name, `${it.ytyp} ${it.sets.map(s => s[0]).join(' ')}`)
    }) satisfies Interior).sort(byName)
  })

  const clips = () => once('clips', async () => {
    const data = await json<{ dicts: [string, [string, number][]][] }>('animations/v1', 'clips')
    return data.dicts.flatMap(([dict, list]) => list.map(([clip, duration]) => ({
      id: `${dict}/${clip}`, dict, clip, duration, search: `${dict} ${clip}`.toLowerCase()
    }) satisfies Clip))
  })

  const cutscenes = () => once('cutscenes', async () => {
    const data = await json<{ cutscenes: [string, number, [number, number, number], number, [number, string, string, number][]][] }>('cutscenes/v1', 'cutscenes')
    return data.cutscenes.map(([name, duration, at, , objects]) => {
      const cast = objects.filter(o => o[0] > 0).map(([kind, label, model]) => ({ kind, label, model }))
      return { name, duration, at, cast, objects: objects.map(([kind, label, model]) => ({ kind, label, model })), search: `${name} ${cast.map(c => c.model).join(' ')}`.toLowerCase() } satisfies Cutscene
    })
  })

  const scaleforms = () => once('scaleforms', async () => {
    const data = await json<{ name: string, source: string, packs: string[], size: number, methods: [string, string[]][] }[]>('scaleforms/v1', 'scaleforms')
    return data.map(s => ({
      ...s,
      methods: s.methods.map(([name, params]) => ({ name, params })),
      search: `${s.name} ${s.methods.map(m => m[0]).join(' ')}`.toLowerCase()
    }) satisfies Scaleform)
  })

  const blips = () => once('blips', async () => {
    const [idx, data] = await Promise.all([
      index('blips/v1'),
      json<{ blips: { id?: number, name: string, svg: string }[] }>('blips/v1', 'blips')
    ])
    const sheet = (svg: string) => svg.replace(/href="sheet:([\w]+)"/g, (_, name: string) => `href="${base}blips/v1/${idx[`sheets/${name}`]}"`)
    return data.blips
      .filter((b): b is { id: number, name: string, svg: string } => typeof b.id === 'number')
      .map(b => ({ ...b, svg: sheet(b.svg), search: `${b.id} ${b.name}`.toLowerCase() }) satisfies Blip)
      .sort((a, b) => a.id - b.id)
  })

  const sounds = () => once('sounds', async () => {
    const [idx, data] = await Promise.all([
      index('sounds/v1'),
      json<{ sets: [string, [string, string | null, number, number][]][] }>('sounds/v1', 'sounds')
    ])
    const clean = (v: string) => /^[\w\-. ]+$/.test(v)
    return data.sets.filter(([set]) => clean(set)).flatMap(([set, items]) => items.filter(([name]) => clean(name)).map(([name, key, length, synth]) => ({
      name,
      set,
      length,
      synth: synth === 1,
      url: key && idx[`audio/${key}`] ? `${base}sounds/v1/${idx[`audio/${key}`]}` : null,
      id: `${set}/${name}`,
      search: `${name} ${set}`.toLowerCase()
    }) satisfies Sound)).sort((a, b) => Number(isHashName(a.set)) - Number(isHashName(b.set)) || byName(a, b))
  })

  const effects = () => once('effects', async () => {
    const data = await json<{ postfx: Omit<PostFx, 'search'>[], modifiers: Omit<Modifier, 'search'>[] }>('screen-effects/v1', 'effects')
    return {
      postfx: data.postfx.map(p => ({ ...p, search: p.name.toLowerCase() })).sort(byName),
      modifiers: data.modifiers.map(m => ({ ...m, search: m.name.toLowerCase() })).sort(byName)
    }
  })

  const modelUrls = async (kind: number, model: string) => {
    const name = model.toLowerCase()
    const idx = await models()
    if (kind === 1) {
      const fm = /^mp_([mf])_freemode_01$/.exec(name)
      if (fm) return ['head_000', 'uppr_000', 'lowr_000', 'feet_000', 'hair_001', 'jbib_000'].map(f => modelUrl(idx, `freemode/${name}/${name}/${f}`)).filter((u): u is string => !!u)
      const u = modelUrl(idx, `peds/${name}`)
      return u ? [u] : []
    }
    if (kind === 3) {
      const u = modelUrl(idx, `vehicles/${name}`)
      return u ? [u] : []
    }
    const u = modelUrl(idx, `objects/${name}`)
    return u ? [u] : []
  }

  return { modelUrls, vehicles, vehicleColors, vehicleOverlay, peds, clothing, props, interiors, clips, cutscenes, scaleforms, blips, sounds, effects }
}
