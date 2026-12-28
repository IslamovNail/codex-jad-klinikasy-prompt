import { rings } from '../lib/burs.ts';

/** Тақтадағы алты бор. Сұрақ кезінде түйіршігі жасырылады, әйтпесе жауап көрініп қалады. */
export function Rack({ ids, lit, done, plain, onTap }: { ids: string[]; lit?: string[]; done?: string[]; plain?: boolean; onTap: (id: string) => void }) {
  return (
    <div className="rack">{ids.map((id) => {
      const r = rings.find((x) => x.id === id)!, n = done?.indexOf(id) ?? -1, g = Math.max(.7, Math.sqrt(r.um) / 3.6), step = g * 2.1, dots: [number, number][] = [];
      if (!plain) for (let y = 8 + g; y < 40; y += step) for (let x = 12 + g + (dots.length % 2) * g * .6; x < 28 - g * .5; x += step) dots.push([x, y]);
      return <button key={id} className={lit && !lit.includes(id) ? 'dim' : ''} aria-label={`${r.name} сақиналы бор`} aria-pressed={n >= 0} onClick={() => onTap(id)}>
        <svg viewBox="0 0 40 96" aria-hidden="true"><path d="M12 12q0-6 8-6t8 6l-2 28H14Z" fill="#b9bfc6" stroke="#eef1f5" />{dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={g} fill="#5b636d" stroke="#e8ecf1" strokeWidth={g * .22} />)}<path d="M17 40h6l1 12h-8Z" fill="#cfd5db" /><path d="M14 52h12v40H14Z" fill="#dfe4e9" stroke="#eef1f5" /><path d="M13 60h14v11H13Z" fill={r.hex} stroke="#fff" /></svg>
        <span>{n >= 0 ? `${n + 1}. ` : ''}{r.name}</span>
      </button>;
    })}</div>
  );
}

/** Жаттауға арналған толық кесте. */
export function RingTable() {
  return (
    <section className="rings"><h2>Бәрі бір кестеде</h2><p className="rhyme">{rings.map((r) => <span key={r.id}><b>{r.word.slice(0, 2)}</b>{r.word.slice(2)}{' '}</span>)}</p>
      <ul>{rings.map((r) => <li key={r.id}><i style={{ background: r.hex }} /><div><b>{r.name}, {r.grit.toLowerCase()}</b><span>{r.use}</span><small>{r.when}.</small></div><div className="num"><b>{r.iso}</b><small>{r.um} мкм</small></div></li>)}</ul>
      <p className="note">Үлкен сан – ISO нөмірі, әр түс сайын 10 кемиді. Микрометр – орташа өлшем, өндірушіге қарай аздап өзгереді. Кей өндіруші орташа борға сақина салмайды.</p>
    </section>
  );
}
