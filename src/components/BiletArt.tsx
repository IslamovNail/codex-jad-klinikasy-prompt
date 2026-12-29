/** Билет суреттерінің өз схемамыз: тістегі қуыстың орны мен материалдың қаптамасы. Фото емес. */
import { BILETS, matOf } from '../lib/bilet.ts';

const EN = '#f4efe3', ED = '#a99d86', GUM = '#dd8f8c', DEC = '#3b2417', FIS = '#8a6a48';
const Molar = ({ x = 60, y = 45, r = 1 }: { x?: number; y?: number; r?: number }) => <g transform={`translate(${x} ${y}) scale(${r})`}><path d="M-34-20C-28-36-10-34 0-29 12-35 30-34 34-19 39-6 38 10 33 21 25 35 9 33 0 28-11 34-28 33-33 20-39 7-39-8-34-20Z" fill={EN} stroke={ED} strokeWidth="2" /><path d="M-22 0C-12-5-6 3 0 0 8-4 14 3 23-1M-6-1C-9-10-7-16-9-21M7 0C10 9 7 15 9 21" fill="none" stroke={FIS} strokeWidth="1.800" strokeLinecap="round" /></g>;
const Premolar = ({ x, y = 45 }: { x: number; y?: number }) => <g transform={`translate(${x} ${y})`}><path d="M-18-22C-10-32 10-32 18-22 24-8 24 8 18 22 10 32-10 32-18 22-24 8-24-8-18-22Z" fill={EN} stroke={ED} strokeWidth="2" /><path d="M-11 0H11" stroke={FIS} strokeWidth="2" strokeLinecap="round" /></g>;
const Front = ({ x, w = 32 }: { x: number; w?: number }) => <path transform={`translate(${x} 0)`} d={`M${-w / 2 + 5} 30C${-w / 4} 18 ${w / 4} 18 ${w / 2 - 5} 30 ${w / 2} 48 ${w / 2 + 1} 62 ${w / 2 - 2} 76Q0 82 ${-w / 2 + 2} 76C${-w / 2 - 1} 62 ${-w / 2} 48 ${-w / 2 + 5} 30Z`} fill={EN} stroke={ED} strokeWidth="2" />;
const Gum = () => <path d="M0 0H120V32Q102 16 84 32 72 14 60 24 48 14 36 32 18 16 0 32Z" fill={GUM} />;
const Hole = ({ x, y, rx = 5, ry = 5 }: { x: number; y: number; rx?: number; ry?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={DEC} />;
const CARIES = <path d="M38 45C48 40 54 48 60 45 68 41 74 48 83 44M54 44C51 35 53 29 51 24M67 45C70 54 67 60 69 66" fill="none" stroke={DEC} strokeWidth="5" strokeLinecap="round" />;
const fronts = <><Front x={24} /><Front x={60} w={36} /><Front x={97} /></>;
const TOOTH: Record<number, React.ReactNode> = {
  1: <><rect width="120" height="90" fill="#2f7a63" /><Molar r={1.1} /><path d="M38 45C48 40 54 48 60 45 68 41 74 48 83 44" fill="none" stroke="#7a4a1e" strokeWidth="4.500" strokeLinecap="round" /></>,
  2: <>{fronts}<Gum /><ellipse cx="77" cy="54" rx="4" ry="9" fill="#6f7480" /></>,
  3: <>{fronts}<Gum /><path d="M78 42C66 46 66 66 77 68Z" fill="#7d8089" /><Hole x={77} y={53} rx={4} ry={8} /></>,
  4: <><Molar r={1.1} />{CARIES}</>,
  5: <><Premolar x={34} /><Premolar x={78} /><path d="M99 31L84 38 82 51 99 60 103 45Z" fill={DEC} /></>,
  6: <>{fronts}<Gum /><Hole x={58} y={29} rx={8} ry={6} /></>,
  7: <>{fronts}<Gum /><Hole x={60} y={36} rx={13} ry={11} /></>,
  8: <><Molar r={1.1} /><Hole x={82} y={62} rx={6} ry={5} /></>,
  9: <><path d="M20 26C34 12 48 26 60 18 74 26 88 12 100 26 108 48 100 66 92 74 72 84 48 84 28 74 20 66 12 48 20 26Z" fill={EN} stroke={ED} strokeWidth="2" /><path d="M60 19V44" stroke={FIS} strokeWidth="2" /><path d="M0 90V76Q30 84 60 82 90 84 120 76V90Z" fill={GUM} /><Hole x={60} y={49} rx={4} /></>,
  10: <><Molar x={31} r={.8} /><Molar x={89} r={.8} /><Hole x={60} y={45} rx={6} ry={7} /></>,
  11: <><Molar r={1.1} /><path d="M50 40Q60 32 71 41 74 55 60 57 47 53 50 40Z" fill={DEC} /></>,
  12: <><Premolar x={25} /><Molar x={82} r={.95} /><Hole x={47} y={45} rx={5} ry={7} /><path d="M61 45C72 40 82 48 103 44" fill="none" stroke={DEC} strokeWidth="3.500" strokeLinecap="round" /></>,
  13: <>{fronts}<Gum /><Hole x={79} y={48} rx={5} ry={6} /></>,
  14: <><Molar x={62} r={.85} /><path d="M45 45C53 41 60 47 80 44M57 44V30M68 45V58" fill="none" stroke={DEC} strokeWidth="4" strokeLinecap="round" /><Premolar x={113} /><path d="M2 45H22M15 38L23 45 15 52" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></>,
  15: <><Premolar x={22} /><Premolar x={67} /><path d="M43 36L60 38Q66 45 60 52L43 54Z" fill={DEC} /><Premolar x={112} /></>,
};
type P = { x: number; y: number; c: string; c2?: string };
const Bottle = ({ x, y, c, c2 = '#fff', h = 40 }: P & { h?: number }) => <g transform={`translate(${x} ${y})`}><rect x="-6" y={-h - 11} width="12" height="13" rx="2" fill={c2} stroke="#7d8886" /><rect x="-13" y={-h} width="26" height={h} rx="5" fill={c} stroke="#7d8886" /></g>;
const Jar = ({ x, y, c, c2 = '#fff', h = 34 }: P & { h?: number }) => <g transform={`translate(${x} ${y})`}><rect x="-19" y={-h} width="38" height={h} rx="5" fill={c} stroke="#7d8886" /><rect x="-20" y={-h - 9} width="40" height="12" rx="3" fill={c2} stroke="#7d8886" /></g>;
const Tag = ({ x, y, w = 30, c, t }: { x: number; y: number; w?: number; c: string; t: string }) => <><rect x={x - w / 2} y={y - 7} width={w} height="13" fill={c} /><text x={x} y={y + 2.500} textAnchor="middle" fontSize="7.500" fontWeight="700" fill="#fff">{t}</text></>;
const Syr = ({ x, y, c, c2 = '#24292b', a = 0, l = 40 }: P & { a?: number; l?: number }) => <g transform={`translate(${x} ${y}) rotate(${a})`}><rect x="-3.500" y={-l / 2} width="7" height={l} rx="2" fill={c2} /><rect x="-4.500" y={-l / 2 - 15} width="9" height="19" rx="2" fill={c} /><rect x="-8" y={-l / 2 - 17} width="16" height="4" rx="2" fill={c} /><path d={`M-2 ${l / 2}L0 ${l / 2 + 8} 2 ${l / 2}Z`} fill="#7d8886" /></g>;
const Box = ({ c, c2, t, x = 60, w = 84 }: { c: string; c2: string; t: string; x?: number; w?: number }) => <><rect x={x - w / 2} y="8" width={w} height="44" rx="3" fill={c} stroke="#7d8886" /><rect x={x - w / 2} y="20" width={w} height="15" fill={c2} /><text x={x} y="31" textAnchor="middle" fontSize="9.500" fontWeight="700" fill="#fff">{t}</text></>;
const Disc = ({ x, c, t }: { x: number; c: string; t: string }) => <><circle cx={x} cy="58" r="22" fill={c} stroke="#fff" strokeWidth="3" /><text x={x} y="61" textAnchor="middle" fontSize="7.300" fontWeight="700" fill="#fff">{t}</text></>;
const ROW = [28, 44, 60, 76, 92];
const PACK: Record<string, React.ReactNode> = {
  adhesor: <><Bottle x={34} y={78} c="#f3f5f4" h={46} /><Jar x={80} y={78} c="#8a4a16" h={50} /><Tag x={34} y={58} w={25} c="#8d1f6b" t="LIQ" /><Tag x={80} y={56} w={37} c="#8d1f6b" t="Adhesor" /></>,
  alpha: <><Box c="#eef2f5" c2="#2d8fd0" t="SELF CURE" /><Disc x={34} c="#d96a10" t="CATALYST" /><Disc x={84} c="#1676b8" t="BASE" /></>,
  z550: <><Box c="#f3f5f4" c2="#56616a" t="Filtek Z550" />{ROW.map((x) => <Syr key={x} x={x} y={71} c="#e2701c" a={62} l={16} />)}</>,
  ketac: <><Jar x={42} y={72} c="#4a2d1c" h={42} /><Bottle x={82} y={72} c="#dfeee9" c2="#2a86d1" h={34} /><Tag x={42} y={52} w={37} c="#22609b" t="Ketac" /><path d="M24 82L100 74" stroke="#43a3e6" strokeWidth="5" strokeLinecap="round" /></>,
  dentin: <><Box x={36} w={60} c="#f3f5f4" c2="#2a86d1" t="ДЕНТИН" /><Jar x={86} y={80} c="#f8f9f9" h={38} /><Tag x={86} y={62} w={37} c="#2a86d1" t="80 г" /></>,
  life: <><Box c="#f3f5f4" c2="#16202a" t="Life" /><rect x="18" y="36" width="84" height="16" fill="#1593bd" /><Syr x={34} y={70} c="#24292b" c2="#1593bd" a={90} l={18} /><Syr x={86} y={70} c="#d7dcda" c2="#1593bd" a={90} l={18} /></>,
  etch: <g transform="translate(62 48) rotate(-14)"><rect x="-36" y="-12" width="74" height="24" rx="4" fill="#e9eef2" stroke="#7d8886" /><rect x="-46" y="-12" width="22" height="24" rx="3" fill="#1b2f8f" /><path d="M-46-4L-58 0-46 4Z" fill="#7d8886" /><text x="8" y="-1" textAnchor="middle" fontSize="8" fontWeight="700" fill="#16202a">37%</text><text x="8" y="8" textAnchor="middle" fontSize="7.500" fontWeight="700" fill="#16202a">ETCHANT</text></g>,
  tempit: <>{[24, 44].map((x) => <Syr key={x} x={x} y={52} c="#f2c500" c2="#f2c500" l={44} />)}{[76, 96].map((x) => <Syr key={x} x={x} y={52} c="#2090d8" c2="#2090d8" l={44} />)}</>,
  bond: <><Bottle x={60} y={82} c="#d9560f" c2="#f07a1c" h={52} /><rect x="47" y="42" width="26" height="28" fill="#1d1d1d" /><text x="60" y="54" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">Single</text><text x="60" y="63" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">Bond 2</text></>,
  flow: <><Box c="#dfeff2" c2="#2f8fa0" t="Megafill Flow" />{ROW.slice(0, 4).map((x) => <Syr key={x} x={x + 6} y={71} c="#24292b" c2="#19a3b3" a={62} l={18} />)}</>,
  evicrol: <><Box c="#f3f5f4" c2="#1e3f97" t="EVICROL" /><Jar x={34} y={82} c="#f8f9f9" c2="#c3202c" h={20} /><Bottle x={70} y={82} c="#f8f9f9" h={22} /><Bottle x={98} y={82} c="#5b3416" c2="#24292b" h={18} /></>,
  charisma: <><rect x="8" y="8" width="104" height="74" rx="6" fill="#eceff0" stroke="#7d8886" /><text x="60" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill="#b3141f">Charisma PPF</text><circle cx="32" cy="54" r="19" fill="#fff" stroke="#24292b" strokeWidth="3" /><circle cx="88" cy="54" r="19" fill="#fff" stroke="#24292b" strokeWidth="3" /><text x="32" y="57" textAnchor="middle" fontSize="8" fontWeight="700" fill="#16202a">BASE</text><text x="88" y="57" textAnchor="middle" fontSize="8" fontWeight="700" fill="#16202a">CAT</text><rect x="54" y="42" width="5" height="24" rx="2" fill="#24292b" /><rect x="61" y="42" width="5" height="24" rx="2" fill="#fff" stroke="#7d8886" /></>,
  megacem: <><Jar x={40} y={78} c="#fbfbfa" c2="#f1d5cf" h={46} /><Tag x={40} y={52} w={37} c="#d5381c" t="Megacem" /><Tag x={40} y={65} w={37} c="#e8703a" t="Aqua" /><Bottle x={88} y={78} c="#eef3f4" h={36} /><text x="88" y="64" textAnchor="middle" fontSize="8" fontWeight="700" fill="#2a86d1">су</text></>,
  ultimate: <><Box x={50} w={86} c="#f3f5f4" c2="#1d5fb4" t="Filtek Ultimate" /><circle cx="101" cy="42" r="15" fill="#2d7fd0" stroke="#fff" strokeWidth="3" />{ROW.map((x, i) => <Syr key={x} x={x} y={71} c={i > 2 ? '#8ec7ee' : '#1a4fa8'} a={62} l={16} />)}</>,
  vitremer: <><Box c="#f3f5f4" c2="#2b8f88" t="Vitremer" />{ROW.slice(1).map((x) => <Bottle key={x} x={x + 8} y={84} c="#8a4a16" c2="#4cc0c6" h={14} />)}<Bottle x={24} y={84} c="#1d2326" c2="#4cc0c6" h={18} /></>,
};
export function ToothArt({ n }: { n: number }) { const b = BILETS.find((x) => x.n === n)!; return <svg className="bart" viewBox="0 0 120 90" role="img" aria-label={`Схема. ${b.tooth}: ${b.why}`}>{TOOTH[n]}</svg>; }
export const PackArt = ({ id }: { id: string }) => <svg className="bart pack" viewBox="0 0 120 90" role="img" aria-label={`Схема. ${matOf(id).look}`}>{PACK[id]}</svg>;
