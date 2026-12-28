// Салмақты кеміту: 3d/build/*.glb -> public/models/*.glb (WebP + meshopt). Қолдану: node 3d/opt.mjs molar handpiece azu props
import { statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, listTextureSlots, meshopt, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
await Promise.all(process.argv.slice(2).map(async (n) => {
  const d = await io.read(`3d/build/${n}.glb`), out = `public/models/${n}.glb`; let tri = 0;
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += (p.getIndices()?.getCount() ?? 0) / 3;
  await d.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }));
  for (const t of d.getRoot().listTextures()) { // кедір-бұдыр картасы екі есе кіші
    const s = listTextureSlots(t), size = t.getSize(); if (s.includes('metallicRoughnessTexture') && !s.includes('baseColorTexture') && size && size[0] > 512) { t.setImage(new Uint8Array(await sharp(t.getImage()).resize(size[0] / 2).png().toBuffer())).setMimeType('image/png'); }
  }
  await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(?!normal)/, quality: 84 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^normal/, quality: 86 }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 }));
  await io.write(out, d); console.log(n, 'үшбұрыш', Math.round(tri), 'МБ', (statSync(out).size / 1e6).toFixed(2));
}));
