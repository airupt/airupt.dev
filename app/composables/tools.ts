export type Tool = { to: string, label: string, icon: string, description: string }

export const toolGroups: { label: string, tools: Tool[] }[] = [
  {
    label: 'World',
    tools: [
      { to: '/map', label: 'Map', icon: 'i-lucide-map', description: 'The full map in 3D. Click anywhere to copy coordinates with heading.' },
      { to: '/interiors', label: 'Interiors', icon: 'i-lucide-door-open', description: 'Interior locations, rooms and entity sets, with a 3D preview.' },
      { to: '/blips', label: 'Blips', icon: 'i-lucide-map-pin', description: 'Every blip sprite with its ID and name.' }
    ]
  },
  {
    label: 'Models',
    tools: [
      { to: '/vehicles', label: 'Vehicles', icon: 'i-lucide-car', description: 'Every vehicle in 3D with spawn name, hash, paint, liveries and handling.' },
      { to: '/peds', label: 'Peds', icon: 'i-lucide-user-round', description: 'Every ped model in 3D with its hash, type and components.' },
      { to: '/clothing', label: 'Clothing', icon: 'i-lucide-shirt', description: 'Freemode clothing and props with the IDs for SetPedComponentVariation.' },
      { to: '/objects', label: 'Objects', icon: 'i-lucide-box', description: 'Every prop with its hash and archetype, previewable in 3D.' }
    ]
  },
  {
    label: 'Scripting',
    tools: [
      { to: '/animations', label: 'Animations', icon: 'i-lucide-person-standing', description: 'Animation dictionaries and clips with their durations.' },
      { to: '/scaleforms', label: 'Scaleforms', icon: 'i-lucide-monitor-play', description: 'Scaleform movies and the methods and parameters they expose.' },
      { to: '/sounds', label: 'Sounds', icon: 'i-lucide-audio-lines', description: 'Sound names and soundsets, playable in the browser.' },
      { to: '/effects', label: 'Screen effects', icon: 'i-lucide-sparkles', description: 'Animpostfx effects and timecycle modifiers with their values.' },
      { to: '/cutscenes', label: 'Cutscenes', icon: 'i-lucide-clapperboard', description: 'Cutscene names, durations, locations and cast.' }
    ]
  }
]

export const tools = toolGroups.flatMap(g => g.tools)
