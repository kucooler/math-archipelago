// Keep positions in the local pivot space used by the animation rig. Quantizing
// an entire body to a new node transform would unseat the eyes and clothing.
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { writeFile, rename } from 'node:fs/promises'
const file = 'public/assets/summer.glb'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  })
const doc = await io.read(file)
for (const mesh of doc.getRoot().listMeshes())
  for (const p of mesh.listPrimitives()) {
    const positions = p.getAttribute('POSITION').getArray()
    const scale = mesh.getName().startsWith('hamlet_') ? 2048 : 16384
    for (let i = 0; i < positions.length; i++) positions[i] = Math.round(positions[i] * scale) / scale
    const n = p.getAttribute('NORMAL')
    if (n.getArray() instanceof Float32Array)
      n.setArray(Int8Array.from(n.getArray(), (v) => Math.round(v * 127))).setNormalized(true)
    const c = p.getAttribute('COLOR_0')
    if (c.getArray() instanceof Float32Array)
      c.setArray(Uint8Array.from(c.getArray(), (v) => Math.min(255, Math.round(v * 255)))).setNormalized(
        true,
      )
  }
doc.createExtension(KHRMeshQuantization).setRequired(true)
doc.createExtension(EXTMeshoptCompression).setRequired(true)
const bytes = await io.writeBinary(doc)
await writeFile(file + '.tmp', bytes)
await rename(file + '.tmp', file)
console.log('Packed bytes', bytes.length)
