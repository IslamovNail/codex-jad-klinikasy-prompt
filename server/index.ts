/** Іске қосу: npm start. Кілттер .env файлынан оқылады. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, upgradeWebSocket } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { WebSocketServer } from 'ws';
import { makeApp } from './app.ts';
import { Brain } from './brain.ts';
import { loadLibrary, loadMaterials } from './catalog.ts';
import { loadEnv, readConfig } from './config.ts';
import { Limits } from './limits.ts';
import { azure } from './speech.ts';

loadEnv(); const cfg = readConfig(), limits = new Limits(cfg), brain = cfg.claudeKey ? new Brain(cfg, loadLibrary(cfg.root), loadMaterials(cfg.root), readFileSync(join(cfg.root, 'server/teacher-prompt.md'), 'utf8')) : null, voice = cfg.azureKey && cfg.azureRegion ? azure(cfg) : null;
if (brain) brain.onUsage = (m, u) => { limits.spend(m, u); };
const app = makeApp({ cfg, limits, brain, voice, upgrade: upgradeWebSocket, who: (c) => getConnInfo(c).remote.address ?? 'local', log: (l) => console.log(new Date().toLocaleTimeString('kk-KZ'), l) });
serve({ fetch: app.fetch, port: cfg.port, hostname: cfg.host, websocket: { server: new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 }) } }, (i) => {
  console.log(`Мұғалім ашық: http://localhost:${i.port}/#/tutor`); console.log(`  Claude: ${brain ? cfg.model : 'кілт жоқ (.env ішінде ANTHROPIC_API_KEY). Жазылған үлгі жауап көрсетіледі.'}`); console.log(`  Дауыс: ${voice ? cfg.voice : 'Azure кілті жоқ. Үлгі жауаптың алдын ала жазылған дауысы ойналады.'}`); console.log(`  Кіру коды: ${cfg.code ? 'қойылған' : 'қойылмаған, сондықтан тек осы компьютерден ашылады'}`);
});
