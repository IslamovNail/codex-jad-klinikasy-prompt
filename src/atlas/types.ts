import type { ReactNode } from 'react';
import type { SubjectId } from '../lib/store.ts';

interface Base { id: string; subject: SubjectId; topics: string[]; title: string; sources: string[]; w: number; h: number; note?: string }
/** x, y – нысанның нүктесі (viewBox бірлігінде); dx, dy – нөмірді шеткері шығару, арасы сызықпен жалғанады. */
export interface Label { id: string; kz: string; la?: string; info?: string; x: number; y: number; dx?: number; dy?: number }
/** image – content/images ішіндегі файл аты (кеңейтусіз), art соның үстіне салынады. */
export interface PinScheme extends Base { kind: 'pins'; art?: ReactNode; image?: string; covers?: [number, number, number, number, number][]; labels: Label[] }
export interface FlowNode { id: string; t: string; x: number; y: number; w?: number; tone?: 1 | 2 | 3; ask?: boolean }
export interface FlowEdge { from: string; to: string; t?: string; lx?: number; ly?: number; id?: string; bend?: number; dash?: boolean }
export interface FlowScheme extends Base { kind: 'flow'; nodes: FlowNode[]; edges: FlowEdge[] }
export interface StepScheme extends Base { kind: 'steps'; frames: { t: string; d: string; image: string }[] }
export type Scheme = PinScheme | FlowScheme | StepScheme;
