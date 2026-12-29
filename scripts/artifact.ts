/** claude.ai ішінде ашылатын нұсқаны жинайды: dist-claude/. Мазмұны сайтпен бірдей, тек бет басы бөлек. Қолдану: node scripts/artifact.ts */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EAR_PARTS, encode, VOICE_PARTS } from '../src/lib/asset.ts';
import { packOf, PACKS } from '../src/lib/voice.ts';
const OUT = 'dist-claude', ABOUT = 'Қазақша емтиханға дайындық қолданбасы, стоматология студентіне: 5 пән, 109 тақырып, тест, ауызша билет, жад бөлмесі, анатомия атласы. Азу ұстаз кез келген сұраққа Claude көмегімен жауап беріп, 3D модельмен көрсетіп, қазақша дауыстап түсіндіреді. Нәтиже сақталады, тоқтаған жерден жалғасады. Kazakh dental exam prep with an AI teacher and 3D models.';
execFileSync('npx', ['vite', 'build', '--outDir', OUT, '--emptyOutDir', '--logLevel', 'warn'], { stdio: 'inherit', env: { ...process.env, VITE_PACK: '1' } });
const packs = Array.from({ length: PACKS }, (): Record<string, string> => ({})), dir = join(OUT, 'voice'); for (const x of readdirSync(dir)) { const k = x.replace('.mp3', ''); packs[packOf(k)][k] = readFileSync(join(dir, x)).toString('base64'); }
rmSync(dir, { recursive: true }); 
 mkdirSync(join(OUT, 'voice-pack')); packs.forEach((p, i) => writeFileSync(join(OUT, 'voice-pack', `${i}.json`), JSON.stringify(p)));
for (const x of readdirSync(join(OUT, 'models'))) if (/\.(glb|hdr)$/.test(x)) { const p = join(OUT, 'models', x); writeFileSync(`${p}.json`, encode(readFileSync(p))); rmSync(p); }
const kk = join(OUT, 'voice-live', 'kk.onnx'), raw = readFileSync(kk), size = Math.ceil(raw.length / VOICE_PARTS); for (let i = 0; i < VOICE_PARTS; i++) writeFileSync(`${kk}.${i}.json`, encode(raw.subarray(i * size, (i + 1) * size))); rmSync(kk);
for (const [x, n] of [['vosk.wasm', 1], ['kz.tar.gz', EAR_PARTS]] as const) { const p = join(OUT, 'ear', x), b = readFileSync(p), s = Math.ceil(b.length / n); for (let i = 0; i < n; i++) writeFileSync(`${p}.${i}.json`, encode(b.subarray(i * s, (i + 1) * s))); rmSync(p); }
const f = join(OUT, 'index.html'); let h = readFileSync(f, 'utf8'); const title = '<title>Жад клиникасы</title>';
// claude.ai бетке өз қауіпсіздік ережесін қояды, екеуі қатар тұрса, бір-бірін бөгейді
h = h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '').replace(title, ''); h = h.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${title}\n<meta name="claude:search" content="${ABOUT}">`); if (!h.includes('claude:search') || h.includes('Content-Security')) throw new Error('Бет басы ауыспады'); writeFileSync(f, h);
const all = (readdirSync(OUT, { recursive: true }) as string[]).filter((x) => statSync(join(OUT, x)).isFile()); const bad = all.filter((x) => /\.(docx|pdf)$|(^|\/)\.env/.test(x)); if (bad.length) throw new Error(`Артық файл: ${bad.join()}`);
console.log(`${all.length} файл, ${(all.reduce((n, x) => n + statSync(join(OUT, x)).size, 0) / 1e6).toFixed(0)} МБ`);
