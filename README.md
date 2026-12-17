# Airupt

Free GTA V tools for FiveM developers, live at [airupt.dev](https://airupt.dev).

Names, hashes, IDs and coordinates straight from the game files, previewed in 3D, with copy-ready snippets in Lua, JavaScript and C#.

![Map with an interior placed in the world](docs/map.webp)

## Tools

| World | Models | Scripting |
| --- | --- | --- |
| **Map**: the full map in 3D with time and weather, interiors and cutscenes as layers, click to copy coordinates | **Vehicles**: 3D preview with paint, factory colours and liveries, handling and spawn snippets | **Animations**: every dictionary and clip, played on a ped of your choice |
| **Interiors**: 3D preview with entity sets, rooms and every in-world location | **Peds**: 3D preview with type, hash and components | **Scaleforms**: live movie preview powered by Ruffle, with every method and its parameters |
| **Blips**: every sprite with its ID | **Clothing**: freemode components and props with drawable and texture IDs | **Sounds**: names and soundsets with waveform playback |
| | **Objects**: 15,000 props in 3D with size, archetype and hash | **Screen effects**: animpostfx and timecycle modifiers with a visual before/after preview |
| | | **Cutscenes**: playback of camera and cast with real models |

Global search (`⌘K`) finds anything across every tool, and every item has its own shareable URL.

![Vehicles](docs/vehicles.webp)
![Clothing](docs/clothing.webp)
![Screen effects](docs/effects.webp)
![Cutscenes](docs/cutscenes.webp)
![Scaleforms](docs/scaleforms.webp)

## Stack

[Nuxt](https://nuxt.com) with [Nuxt UI](https://ui.nuxt.com) (based on the Nuxt UI dashboard template), [three.js](https://threejs.org) for 3D, [Ruffle](https://ruffle.rs) for scaleforms, deployed on Cloudflare Workers. Game data is served from `cdn.airupt.dev`.

## Development

```bash
npm install
npm run dev
```

```bash
npm run lint
npm run typecheck
npm run deploy
```

## License

MIT
