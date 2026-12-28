/** Кітапхана каталогы мен кафедра материалынан іздеу. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TopicT } from '../scripts/schema.ts';
import { passagesOf, type Passage } from '../src/talk/materials.ts';

export { searchMaterials, type Passage } from '../src/talk/materials.ts';
export { castText, catalogText } from '../src/talk/compact.ts';
export { library } from '../src/talk/library.ts';
export function loadMaterials(root: string): Passage[] {
  return ['biomat', 'anat', 'biochem', 'immuno', 'odonto'].flatMap((s) => readdirSync(join(root, 'content', s)).filter((f) => f.endsWith('.json')).flatMap((f) => passagesOf(JSON.parse(readFileSync(join(root, 'content', s, f), 'utf8')) as TopicT)));
}
