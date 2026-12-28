// Ұстаз айтатын сөйлемдерді JSON етіп шығарады: [{ key, text, spoken }]. make.py осыдан дауыс жасайды.
import { lessons } from '../../src/lib/lesson.ts';
import { SAY } from '../../src/lib/tutor.ts';
import { allLines, voiceKey } from '../../src/lib/voice.ts';
import { readyLines } from '../../src/talk/ready.ts';
import { spoken } from './spoken.ts';
const all = [...new Set([...allLines(lessons, SAY), ...readyLines()])];
process.stdout.write(JSON.stringify(all.map((text) => ({ key: voiceKey(text), text, spoken: spoken(text) })), null, 1));
