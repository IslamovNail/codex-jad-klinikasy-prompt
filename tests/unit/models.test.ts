import { readdirSync, readFileSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';
import { models } from '../../src/three/models.ts';

const dir = 'public/models', glbs = readdirSync(dir).filter((f) => f.endsWith('.glb')), assets = readFileSync('ASSETS.md', 'utf8');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

describe('GLB файлдары', () => {
  it.each(glbs)('%s ашылады, 6 МБ-тан аспайды, үшбұрыш шегінде, бөліктері аталған', async (f) => {
    expect(statSync(`${dir}/${f}`).size).toBeLessThanOrEqual(6 * 1024 * 1024);
    const root = (await io.read(`${dir}/${f}`)).getRoot(), nodes = root.listNodes().filter((n) => n.getMesh()), names = nodes.map((n) => n.getName());
    expect(names.length).toBeGreaterThan(0); expect(new Set(names).size).toBe(names.length); for (const n of names) expect(n).toMatch(/^[a-z][a-zA-Z0-9_]+$/);
    let tris = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3;
    expect(tris).toBeLessThan(140_000);
  });
  it.each(glbs)('%s ASSETS.md ішінде, лицензиясы NC не ND емес', (f) => {
    const row = assets.split('\n').find((l) => l.startsWith('|') && l.includes(`\`${f}\``)); expect(row).toBeTruthy();
    const licence = row!.split('|')[5].trim(); expect(licence).not.toBe(''); expect(licence).not.toMatch(/\b(NC|ND)\b/);
  });
  it.each(models.map((m) => [m.id, m] as const))('%s: сипаттамадағы бөліктер файлда бар, белгілер бөлікке сілтейді', async (_id, m) => {
    const names = (await io.read(`public/${m.url}`)).getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName());
    expect([...m.parts.map((p) => p.id)].sort()).toEqual([...names].sort());
    for (const l of m.labels) { expect(m.parts.some((p) => p.id === l.part)).toBe(true); expect(l.note.trim()).not.toBe(''); }
    for (const t of m.tap) expect(m.labels.some((l) => l.id === t)).toBe(true);
    expect(Math.abs(m.bytes / statSync(`public/${m.url}`).size - 1)).toBeLessThan(.02);
  });
});
