import { cpSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const libs = join(root, 'node_modules/three/examples/jsm/libs')
const out = join(root, 'public/decoders')
mkdirSync(join(out, 'basis'), { recursive: true })
mkdirSync(join(out, 'draco'), { recursive: true })
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) cpSync(join(libs, 'basis', f), join(out, 'basis', f))
for (const f of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) cpSync(join(libs, 'draco/gltf', f), join(out, 'draco', f))
const ruffle = join(root, 'node_modules/@ruffle-rs/ruffle')
mkdirSync(join(root, 'public/ruffle'), { recursive: true })
for (const f of readdirSync(ruffle).filter(f => /\.(js|wasm)$/.test(f))) cpSync(join(ruffle, f), join(root, 'public/ruffle', f))
