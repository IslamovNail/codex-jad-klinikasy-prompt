import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import type { TopicT } from './scripts/schema.ts';

/** Мазмұнды ықшамдап енгізеді: индекс бірден, пән мәтіні мен суреттер бөлек файлдан қажет кезде жүктеледі. */
function content(): Plugin {
  const id = '\0virtual:content', read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as unknown;
  return {
    name: 'content', resolveId: (s) => (s.startsWith('virtual:content') ? `\0${s}` : undefined),
    load(x) {
      if (x.startsWith(`${id}/`)) {
        const dir = `content/${x.slice(id.length + 1)}`;
        return `export const raw=${JSON.stringify(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => { this.addWatchFile(resolve(dir, f)); return [f.replace('.json', ''), JSON.stringify(read(`${dir}/${f}`))]; })))};`;
      }
      if (x !== id) return;
      const subjects = (read('content/topics.json') as { id: string; name: string; topics: { id: string; title: string }[] }[]);
      const index = subjects.map((s) => ({
        id: s.id, name: s.name, topics: s.topics.flatMap((t) => {
          const f = `content/${s.id}/${t.id}.json`;
          if (!existsSync(f)) return [];
          this.addWatchFile(resolve(f));
          const c = read(f) as TopicT;
          return [{
            id: t.id, title: c.title, room: c.room, official: t.title,
            l: c.loci.map((l) => [l.id, +l.verified]), q: c.quiz.map((q) => [q.id, +q.verified, q.level, q.type]), o: c.oral.map((o) => [o.id, +o.verified]),
          }];
        }),
      }));
      const sources = existsSync('content/sources.json') ? read('content/sources.json') : [];
      const credits = existsSync('content/image-credits.json') ? read('content/image-credits.json') : [];
      const images: string[] = existsSync('content/images') ? readdirSync('content/images').filter((f) => f.endsWith('.webp')) : [];
      return `${images.map((f, i) => `import i${i} from ${JSON.stringify(resolve('content/images', f))};`).join('')}export const index=${JSON.stringify(index)};export const load={${subjects.map((q) => `${q.id}:()=>import('virtual:content/${q.id}')`).join()}};export const sources=${JSON.stringify(sources)};export const credits=${JSON.stringify(credits)};export const images={${images.map((f, i) => `${JSON.stringify(f.replace('.webp', ''))}:i${i}`).join()}};`;
    },
  };
}
// Claude нұсқасында файл аттары тұрақты: жаңартқанда тек өзгергені жіберіледі.
const PLAIN = process.env.VITE_PACK === '1', NAMES = { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' };
export default defineConfig({ plugins: [react(), content()], base: './', build: { chunkSizeWarningLimit: 2500, ...(PLAIN ? { rolldownOptions: { output: NAMES } } : {}) }, worker: { format: 'es', ...(PLAIN ? { rolldownOptions: { output: NAMES } } : {}) } });
