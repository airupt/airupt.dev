export type Snippet = { lua: string, js: string, cs: string }

const q = (s: string) => `"${s}"`

export const snippets = {
  vehicle: (model: string, paint?: { primary: number, secondary: number, livery: number }): Snippet => {
    const extra = (end: string, cs = false) => {
      if (!paint) return ''
      const lines = cs
        ? [`\nvehicle.Mods.PrimaryColor = (VehicleColor)${paint.primary};`, `\nvehicle.Mods.SecondaryColor = (VehicleColor)${paint.secondary};`, paint.livery >= 0 ? `\nvehicle.Mods.Livery = ${paint.livery};` : '']
        : [`\nSetVehicleColours(vehicle, ${paint.primary}, ${paint.secondary})${end}`, paint.livery >= 0 ? `\nSetVehicleLivery(vehicle, ${paint.livery})${end}` : '']
      return lines.join('')
    }
    return {
      lua: `local model = \`${model}\`\nRequestModel(model)\nwhile not HasModelLoaded(model) do Wait(0) end\nlocal coords = GetEntityCoords(PlayerPedId())\nlocal vehicle = CreateVehicle(model, coords.x, coords.y, coords.z, GetEntityHeading(PlayerPedId()), true, false)${extra('')}\nSetModelAsNoLongerNeeded(model)`,
      js: `const model = GetHashKey(${q(model)});\nRequestModel(model);\nwhile (!HasModelLoaded(model)) await new Promise(r => setTimeout(r, 0));\nconst [x, y, z] = GetEntityCoords(PlayerPedId(), true);\nconst vehicle = CreateVehicle(model, x, y, z, GetEntityHeading(PlayerPedId()), true, false);${extra(';')}\nSetModelAsNoLongerNeeded(model);`,
      cs: `var model = new Model(${q(model)});\nawait model.Request(5000);\nvar vehicle = await World.CreateVehicle(model, Game.PlayerPed.Position, Game.PlayerPed.Heading);${extra(';', true)}\nmodel.MarkAsNoLongerNeeded();`
    }
  },
  clothing: (kind: 'component' | 'prop', slotId: number, drawable: number, texture: number): Snippet => kind === 'component'
    ? {
        lua: `SetPedComponentVariation(PlayerPedId(), ${slotId}, ${drawable}, ${texture}, 0)`,
        js: `SetPedComponentVariation(PlayerPedId(), ${slotId}, ${drawable}, ${texture}, 0);`,
        cs: `API.SetPedComponentVariation(Game.PlayerPed.Handle, ${slotId}, ${drawable}, ${texture}, 0);`
      }
    : {
        lua: `SetPedPropIndex(PlayerPedId(), ${slotId}, ${drawable}, ${texture}, true)`,
        js: `SetPedPropIndex(PlayerPedId(), ${slotId}, ${drawable}, ${texture}, true);`,
        cs: `API.SetPedPropIndex(Game.PlayerPed.Handle, ${slotId}, ${drawable}, ${texture}, true);`
      },
  ped: (model: string): Snippet => ({
    lua: `local model = \`${model}\`\nRequestModel(model)\nwhile not HasModelLoaded(model) do Wait(0) end\nlocal coords = GetEntityCoords(PlayerPedId())\nlocal ped = CreatePed(4, model, coords.x, coords.y, coords.z, 0.0, true, false)\nSetModelAsNoLongerNeeded(model)`,
    js: `const model = GetHashKey(${q(model)});\nRequestModel(model);\nwhile (!HasModelLoaded(model)) await new Promise(r => setTimeout(r, 0));\nconst [x, y, z] = GetEntityCoords(PlayerPedId(), true);\nconst ped = CreatePed(4, model, x, y, z, 0.0, true, false);\nSetModelAsNoLongerNeeded(model);`,
    cs: `var model = new Model(${q(model)});\nawait model.Request(5000);\nvar ped = await World.CreatePed(model, Game.PlayerPed.Position);\nmodel.MarkAsNoLongerNeeded();`
  }),
  object: (model: string): Snippet => ({
    lua: `local model = \`${model}\`\nRequestModel(model)\nwhile not HasModelLoaded(model) do Wait(0) end\nlocal coords = GetEntityCoords(PlayerPedId())\nlocal object = CreateObject(model, coords.x, coords.y, coords.z, true, false, false)\nPlaceObjectOnGroundProperly(object)\nSetModelAsNoLongerNeeded(model)`,
    js: `const model = GetHashKey(${q(model)});\nRequestModel(model);\nwhile (!HasModelLoaded(model)) await new Promise(r => setTimeout(r, 0));\nconst [x, y, z] = GetEntityCoords(PlayerPedId(), true);\nconst object = CreateObject(model, x, y, z, true, false, false);\nPlaceObjectOnGroundProperly(object);\nSetModelAsNoLongerNeeded(model);`,
    cs: `var model = new Model(${q(model)});\nawait model.Request(5000);\nvar prop = await World.CreateProp(model, Game.PlayerPed.Position, true, true);\nmodel.MarkAsNoLongerNeeded();`
  }),
  anim: (dict: string, clip: string): Snippet => ({
    lua: `RequestAnimDict(${q(dict)})\nwhile not HasAnimDictLoaded(${q(dict)}) do Wait(0) end\nTaskPlayAnim(PlayerPedId(), ${q(dict)}, ${q(clip)}, 8.0, -8.0, -1, 0, 0.0, false, false, false)`,
    js: `RequestAnimDict(${q(dict)});\nwhile (!HasAnimDictLoaded(${q(dict)})) await new Promise(r => setTimeout(r, 0));\nTaskPlayAnim(PlayerPedId(), ${q(dict)}, ${q(clip)}, 8.0, -8.0, -1, 0, 0.0, false, false, false);`,
    cs: `API.RequestAnimDict(${q(dict)});\nwhile (!API.HasAnimDictLoaded(${q(dict)})) await BaseScript.Delay(0);\nGame.PlayerPed.Task.PlayAnimation(${q(dict)}, ${q(clip)}, 8f, -8f, -1, AnimationFlags.None, 0f);`
  }),
  sound: (name: string, set: string): Snippet => ({
    lua: `PlaySoundFrontend(-1, ${q(name)}, ${q(set)}, true)`,
    js: `PlaySoundFrontend(-1, ${q(name)}, ${q(set)}, true);`,
    cs: `Audio.PlaySoundFrontend(${q(name)}, ${q(set)});`
  }),
  postfx: (name: string): Snippet => ({
    lua: `AnimpostfxPlay(${q(name)}, 0, false)\nWait(5000)\nAnimpostfxStop(${q(name)})`,
    js: `AnimpostfxPlay(${q(name)}, 0, false);\nsetTimeout(() => AnimpostfxStop(${q(name)}), 5000);`,
    cs: `API.AnimpostfxPlay(${q(name)}, 0, false);\nawait BaseScript.Delay(5000);\nAPI.AnimpostfxStop(${q(name)});`
  }),
  modifier: (name: string): Snippet => ({
    lua: `SetTimecycleModifier(${q(name)})\nSetTimecycleModifierStrength(1.0)\n\nClearTimecycleModifier()`,
    js: `SetTimecycleModifier(${q(name)});\nSetTimecycleModifierStrength(1.0);\n\nClearTimecycleModifier();`,
    cs: `API.SetTimecycleModifier(${q(name)});\nAPI.SetTimecycleModifierStrength(1f);\n\nAPI.ClearTimecycleModifier();`
  }),
  blip: (id: number): Snippet => ({
    lua: `local coords = GetEntityCoords(PlayerPedId())\nlocal blip = AddBlipForCoord(coords.x, coords.y, coords.z)\nSetBlipSprite(blip, ${id})\nSetBlipScale(blip, 0.9)\nSetBlipAsShortRange(blip, true)`,
    js: `const [x, y, z] = GetEntityCoords(PlayerPedId(), true);\nconst blip = AddBlipForCoord(x, y, z);\nSetBlipSprite(blip, ${id});\nSetBlipScale(blip, 0.9);\nSetBlipAsShortRange(blip, true);`,
    cs: `var blip = World.CreateBlip(Game.PlayerPed.Position);\nblip.Sprite = (BlipSprite)${id};\nblip.Scale = 0.9f;\nblip.IsShortRange = true;`
  }),
  scaleform: (movie: string, method: string, params: string[]): Snippet => {
    const kinds = params.map(p => /(txt|text|str|string|label|title|name|msg|message|desc)$/i.test(p) ? 'string' as const : /^(is|show|has|can|enable|visible|b[A-Z])/.test(p) ? 'bool' as const : 'number' as const)
    const native = { string: 'ScaleformMovieMethodAddParamTextureNameString', bool: 'ScaleformMovieMethodAddParamBool', number: 'ScaleformMovieMethodAddParamInt' }
    const value = { string: '""', bool: 'false', number: '0' }
    const lua = params.map((p, i) => `${native[kinds[i]!]}(${value[kinds[i]!]}) -- ${p}`).join('\n')
    const js = params.map((p, i) => `${native[kinds[i]!]}(${value[kinds[i]!]}); // ${p}`).join('\n')
    const cs = params.length ? `, ${kinds.map(k => k === 'number' ? '0' : value[k]).join(', ')}` : ''
    return {
      lua: `local scaleform = RequestScaleformMovie(${q(movie)})\nwhile not HasScaleformMovieLoaded(scaleform) do Wait(0) end\nBeginScaleformMovieMethod(scaleform, ${q(method)})\n${lua}${lua ? '\n' : ''}EndScaleformMovieMethod()\n\nCreateThread(function()\n  while true do\n    DrawScaleformMovieFullscreen(scaleform, 255, 255, 255, 255, 0)\n    Wait(0)\n  end\nend)`,
      js: `const scaleform = RequestScaleformMovie(${q(movie)});\nwhile (!HasScaleformMovieLoaded(scaleform)) await new Promise(r => setTimeout(r, 0));\nBeginScaleformMovieMethod(scaleform, ${q(method)});\n${js}${js ? '\n' : ''}EndScaleformMovieMethod();\n\nsetTick(() => DrawScaleformMovieFullscreen(scaleform, 255, 255, 255, 255, 0));`,
      cs: `var scaleform = new Scaleform(${q(movie)});\nwhile (!scaleform.IsLoaded) await BaseScript.Delay(0);\nscaleform.CallFunction(${q(method)}${cs});\n\nTick += async () => scaleform.Render2D();`
    }
  },
  cutscene: (name: string): Snippet => ({
    lua: `RequestCutscene(${q(name)}, 8)\nwhile not HasCutsceneLoaded() do Wait(0) end\nStartCutscene(0)`,
    js: `RequestCutscene(${q(name)}, 8);\nwhile (!HasCutsceneLoaded()) await new Promise(r => setTimeout(r, 0));\nStartCutscene(0);`,
    cs: `API.RequestCutscene(${q(name)}, 8);\nwhile (!API.HasCutsceneLoaded()) await BaseScript.Delay(0);\nAPI.StartCutscene(0);`
  }),
  interior: (x: number, y: number, z: number, sets: string[]): Snippet => {
    const c = `${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`
    const lua = sets.map(s => `ActivateInteriorEntitySet(interior, ${q(s)})`).join('\n')
    const js = sets.map(s => `ActivateInteriorEntitySet(interior, ${q(s)});`).join('\n')
    const cs = sets.map(s => `API.ActivateInteriorEntitySet(interior, ${q(s)});`).join('\n')
    return {
      lua: `local interior = GetInteriorAtCoords(${c})\nPinInteriorInMemory(interior)\n${lua}${lua ? '\n' : ''}RefreshInterior(interior)`,
      js: `const interior = GetInteriorAtCoords(${c});\nPinInteriorInMemory(interior);\n${js}${js ? '\n' : ''}RefreshInterior(interior);`,
      cs: `var interior = API.GetInteriorAtCoords(${c});\nAPI.PinInteriorInMemory(interior);\n${cs}${cs ? '\n' : ''}API.RefreshInterior(interior);`
    }
  },
  coords: (x: number, y: number, z: number, h: number): Snippet => ({
    lua: `vector4(${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}, ${h.toFixed(2)})`,
    js: `[${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}, ${h.toFixed(2)}]`,
    cs: `new Vector4(${x.toFixed(2)}f, ${y.toFixed(2)}f, ${z.toFixed(2)}f, ${h.toFixed(2)}f)`
  })
}
