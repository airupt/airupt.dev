const CDN = 'https://cdn.airupt.dev/gtav/'

type Index = Record<string, string>

const cdnIndex = (section: string) => $fetch<Index>(`${CDN}${section}/index.json`)
const cdnJson = async <T>(section: string, key: string) => {
  const name = (await cdnIndex(section))[key]
  if (!name) throw new Error(`missing ${section}:${key}`)
  return $fetch<T>(`${CDN}${section}/${name}`)
}
const path = (tool: string, id: string) => `/${tool}/${id.split('/').map(encodeURIComponent).join('/')}`

export default defineSitemapEventHandler(async () => {
  const [models, hashes, interiors, blips, scaleforms, effects, cutscenes] = await Promise.all([
    cdnIndex('models/v2'),
    cdnJson<{ vehicles: { model: string[] }, peds: { model: string[] } }>('model-hashes/v1', 'models'),
    cdnJson<{ interiors: { name: string }[] }>('models/v2', 'interiors/interiors'),
    cdnJson<{ blips: { id: number }[] }>('blips/v1', 'blips'),
    cdnJson<{ name: string }[]>('scaleforms/v1', 'scaleforms'),
    cdnJson<{ postfx: { name: string }[], modifiers: { name: string }[] }>('screen-effects/v1', 'effects'),
    cdnJson<{ cutscenes: [string][] }>('cutscenes/v1', 'cutscenes')
  ])
  const clothing = Object.keys(models)
    .filter(k => /^freemode\/mp_[mf]_freemode_01\/[^/]+\/(?!items$|props$)[^/]+$/.test(k))
    .map(k => k.split('/').slice(2).join('/'))
  return [
    ...hashes.vehicles.model.map(m => path('vehicles', m)),
    ...hashes.peds.model.map(m => path('peds', m)),
    ...clothing.map(id => path('clothing', id)),
    ...Object.keys(models).filter(k => /^objects\/(?!objects$|objects-extra$)/.test(k)).map(k => path('objects', k.slice(8))),
    ...interiors.interiors.map(i => path('interiors', i.name)),
    ...blips.blips.map(b => path('blips', String(b.id))),
    ...scaleforms.map(s => path('scaleforms', s.name)),
    ...effects.postfx.map(e => path('effects', `postfx:${e.name}`)),
    ...effects.modifiers.map(e => path('effects', `modifier:${e.name}`)),
    ...cutscenes.cutscenes.map(c => path('cutscenes', c[0]))
  ].map(loc => ({ loc }))
})
