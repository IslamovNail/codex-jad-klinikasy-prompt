/** 15 билеттің суреттері: өзіміз мүсіндеп шығарған 3D кадрлар (3d/bilet_teeth.py, 3d/bilet_packs.py), фото емес. Басса, үлкейеді. */
import { useRef } from 'react';
import { BILETS, matOf } from '../lib/bilet.ts';

const files = import.meta.glob('../../content/bilet/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, src = (id: string) => files[`../../content/bilet/${id}.webp`];
function Art({ id, alt, flat }: { id: string; alt: string; flat?: boolean }) {
  const box = useRef<HTMLDialogElement>(null), img = (c: string) => <img className={c} src={src(id)} alt={alt} width={1120} height={840} loading={flat ? 'lazy' : undefined} decoding="async" />; if (flat) return img('bart');
  return <><button className="bzoom" aria-label="Суретті үлкейту" onClick={() => box.current?.showModal()}>{img('bart')}</button><dialog ref={box} className="bfull" aria-label="Үлкен сурет" onClick={() => box.current?.close()}>{img('')}<button className="ghost">Жабу</button></dialog></>;
}
export function ToothArt({ n, flat }: { n: number; flat?: boolean }) { const b = BILETS.find((x) => x.n === n)!; return <Art id={`t${n}`} alt={`3D сурет. ${b.tooth}: ${b.why}`} flat={flat} />; }
export const PackArt = ({ id, flat }: { id: string; flat?: boolean }) => <Art id={id} alt={`3D сурет. ${matOf(id).look}`} flat={flat} />;
