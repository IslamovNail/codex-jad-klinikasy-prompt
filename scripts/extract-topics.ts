// seed/topics.json тізімін түпнұсқа құжаттармен салыстырып, content/topics.json жазады.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

interface SeedTopic { id: string; lesson: number | null; title: string; officialPoints: string[] }
interface SeedSubject { id: string; name: string; source: string; selfStudyTopics?: string[]; topics: SeedTopic[] }
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const files = existsSync('docs') ? readdirSync('docs').filter((f) => f.endsWith('.docx')) : [];
const docs = files.map((f) => {
  const xml = execFileSync('unzip', ['-p', `docs/${f}`, 'word/document.xml'], { maxBuffer: 1 << 28 }).toString();
  return norm(xml.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
}).join('');
const subjects = JSON.parse(readFileSync('seed/topics.json', 'utf8')) as SeedSubject[];
const missing: string[] = [];
let points = 0, topics = 0;
for (const s of subjects) for (const t of s.topics) {
  topics++;
  for (const p of t.officialPoints) { points++; if (files.length && !docs.includes(norm(p))) missing.push(`${t.id}: ${p}`); }
}
writeFileSync('content/topics.json', JSON.stringify(subjects, null, 1) + '\n');
console.log(`Тақырып: ${topics}, ресми тармақ: ${points}, ${files.length ? `құжаттан табылмағаны: ${missing.length}` : 'docs/ жоқ, түпнұсқамен салыстырылмады'}`);
missing.slice(0, 20).forEach((m) => console.log('  ', m));
if (topics !== 109 || points !== 652) process.exit(1);
