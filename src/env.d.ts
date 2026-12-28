/// <reference types="vite/client" />
declare module 'virtual:content' {
  import type { ImageCreditT, QuizT, SourceT } from '../scripts/schema.ts';
  type Pair = [string, 0 | 1];
  export const index: { id: import('./lib/store.ts').SubjectId; name: string; topics: { id: string; title: string; room: string; official: string; l: Pair[]; o: Pair[]; q: [string, 0 | 1, 1 | 2 | 3, QuizT['type']][] }[] }[];
  export const load: Record<import('./lib/store.ts').SubjectId, () => Promise<{ raw: Record<string, string> }>>;
  export const sources: SourceT[];
  export const credits: ImageCreditT[];
  export const images: Record<string, string>;
}
