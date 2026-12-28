// Ұстаз айтатын сөйлемдерді JSON етіп шығарады: [{ key, text, spoken }]. make.py осыдан дауыс жасайды.
import { lessons } from '../../src/lib/lesson.ts';
import { SAY } from '../../src/lib/tutor.ts';
import { allLines, voiceKey } from '../../src/lib/voice.ts';
import { spoken } from './spoken.ts';
process.stdout.write(JSON.stringify(allLines(lessons, SAY).map((text) => ({ key: voiceKey(text), text, spoken: spoken(text) })), null, 1));
