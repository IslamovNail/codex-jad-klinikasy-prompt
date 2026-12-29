// Ұстаз айтатын сөйлемдерді JSON етіп шығарады: [{ key, text, spoken }]. make.py осыдан дауыс жасайды.
import { lessons } from '../../src/lib/lesson.ts';
import { SAY } from '../../src/lib/tutor.ts';
import { allLines, voiceKey } from '../../src/lib/voice.ts';
import { readyLines } from '../../src/talk/ready.ts';
import { sayLines } from '../../src/lib/say.ts';
import { spoken, spokenBilet } from './spoken.ts';
const all = [...new Set([...allLines(lessons, SAY), ...readyLines()])], extra = sayLines().filter((x) => !all.includes(x));
process.stdout.write(JSON.stringify([...all.map((text) => ({ key: voiceKey(text), text, spoken: spoken(text) })), ...extra.map((text) => ({ key: voiceKey(text), text, spoken: spokenBilet(text) }))], null, 1));
