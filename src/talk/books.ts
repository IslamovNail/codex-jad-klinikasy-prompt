/** Барлық пәннің конспектісін бетке жүктеу: бірінші сұрақта бір-ақ рет. */
import { load } from 'virtual:content';
import type { TopicT } from '../../scripts/schema.ts';
import { passagesOf, type Passage } from './materials.ts';
let all: Promise<Passage[]> | null = null;
export const books = (): Promise<Passage[]> => (all ??= Promise.all(Object.values(load).map((f) => f())).then((l) => l.flatMap((m) => Object.values(m.raw).flatMap((t) => passagesOf(JSON.parse(t) as TopicT)))).catch((e: unknown) => { all = null; throw e; }));
