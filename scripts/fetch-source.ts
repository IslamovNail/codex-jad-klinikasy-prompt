// Дереккөзді ашып, таза мәтінін файлға жазады. Қолдану:
//   node scripts/fetch-source.ts PMC5744366            (PMC мақаласы, ресми BioC API)
//   node scripts/fetch-source.ts https://openstax.org/books/...   немесе https://en.wikipedia.org/wiki/...
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const arg = process.argv[2], dir = process.env.SRC_DIR ?? '/tmp/jad-src';
if (!arg) { console.error('PMC нөмірін немесе сілтемені беріңіз'); process.exit(1); }
const pmc = /PMC\d+/.exec(arg)?.[0];
const url = pmc ? `https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_json/${pmc}/unicode` : arg;
const body = execFileSync('curl', ['-sS', '-L', '-m', '40', '--retry', '3', '--retry-delay', '5', '-A', 'JadKlinikasyStudyApp/1.0 (offline educational app)', url], { maxBuffer: 1 << 28 }).toString();
let title: string, text: string, page = arg;
if (pmc) {
  if (!body.trimStart().startsWith('[')) { console.error('Толық мәтіні ашық емес:', body.slice(0, 120)); process.exit(1); }
  const docs = (JSON.parse(body) as { documents: { infons: { license?: string }; passages: { text: string }[] }[] }[])[0].documents;
  title = docs[0].passages[0].text; text = docs.flatMap((d) => d.passages.map((p) => p.text)).join('\n'); page = `https://pmc.ncbi.nlm.nih.gov/articles/${pmc}/`;
} else {
  title = [...body.matchAll(/<title>([^<]*)/g)].map((m) => m[1]).find((t) => !/Error/.test(t)) ?? ''; const main = /<(main|article)[\s\S]*<\/\1>/.exec(body)?.[0] ?? body;
  text = main.replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/g, '').replace(/<\/(p|li|tr|h\d|div)>/g, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
}
if (text.length < 1500 || /reCAPTCHA|Too many requests/i.test(title)) { console.error('Бет ашылмады:', title, text.slice(0, 200)); process.exit(1); }
mkdirSync(dir, { recursive: true });
const file = `${dir}/${(pmc ?? arg.split('/').slice(-1)[0]).replace(/[^\w-]+/g, '_').slice(0, 90)}.txt`;
writeFileSync(file, text);
console.log(JSON.stringify({ title: title.trim(), url: page, chars: text.length, file }));
