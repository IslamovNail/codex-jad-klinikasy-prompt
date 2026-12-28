type P = [number, number];
const at = (e: P[], t: number): P => { const n = e.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i; return [e[i][0] + (e[i + 1][0] - e[i][0]) * k, e[i][1] + (e[i + 1][1] - e[i][1]) * k]; };
const bez = (a: P, b: P, c: P, n = 14): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
const line = (e: P[]) => e.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
/** Бұлшықет: екі жиегінің арасы, талшықтары жиектеріне қатар жүреді. */
const Muscle = ({ a, b, n = 6 }: { a: P[]; b: P[]; n?: number }) => <g><path d={`M${line(a)}L${line([...b].reverse())}Z`} fill="url(#tr-m)" stroke="#6d1f1a" strokeWidth="1.1" strokeLinejoin="round" />
  {Array.from({ length: n - 1 }, (_, i) => { const k = (i + 1) / n; return <path key={i} d={`M${line(Array.from({ length: 13 }, (_, j) => { const t = 0.03 + (0.94 * j) / 12, p = at(a, t), q = at(b, t); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }))}`} fill="none" stroke={i % 2 ? '#f2a694' : '#7d241d'} strokeOpacity=".5" strokeWidth="1" />; })}</g>;

const scmF = bez([238, 80], [206, 190], [146, 352]), scmB = bez([258, 82], [240, 210], [214, 347]), trap = bez([284, 84], [296, 210], [354, 316]);
const digP = [bez([238, 74], [204, 118], [152, 162]), bez([244, 84], [214, 128], [156, 171])], digA = [bez([152, 162], [112, 150], [74, 121]), bez([154, 172], [106, 166], [66, 130])];
const omoS = [bez([146, 181], [168, 214], [180, 262]), bez([157, 178], [180, 212], [190, 256])], omoI = [bez([228, 268], [280, 282], [346, 303]), bez([225, 281], [280, 296], [350, 315])];

/** Бас пен мойынның сол бүйірі: бет солға қараған. */
export const triangles = <>
  <defs><linearGradient id="tr-m" x1="0" x2="1"><stop offset="0" stopColor="#d9705f" /><stop offset=".45" stopColor="#c24f42" /><stop offset="1" stopColor="#96342c" /></linearGradient><linearGradient id="tr-s" x1="0" x2="1" y2=".4"><stop offset="0" stopColor="#f7dcc4" /><stop offset="1" stopColor="#dcae8c" /></linearGradient><linearGradient id="tr-b" y1="0" y2="1" x2="0"><stop offset="0" stopColor="#fbf1d8" /><stop offset="1" stopColor="#d3b681" /></linearGradient></defs>
  <path d="M66 0Q60 16 56 26 40 46 30 58 28 68 44 70 40 78 46 82 38 88 48 94 46 100 52 104 46 118 56 132 66 146 92 160 118 172 128 190 124 206 130 222 134 262 128 312L122 400H360V262Q318 218 314 150 312 110 324 70 334 34 326 0Z" fill="url(#tr-s)" stroke="#8d6246" strokeWidth="1.4" />
  <path d="M66 26q12-7 24 1-12 9-24-1Z" fill="#fff" stroke="#5b4030" /><circle cx="73" cy="27" r="3.4" fill="#4a3426" /><path d="M58 14q18-10 38 0" fill="none" stroke="#5b4030" strokeWidth="3" strokeLinecap="round" /><path d="M44 82q14 3 24-1" fill="none" stroke="#a04c40" strokeWidth="2" strokeLinecap="round" /><path d="M44 66q8-4 10 2" fill="none" stroke="#8d6246" strokeWidth="1.4" />
  <path d="M74 132 154 173 128 190Q116 172 92 160 78 152 68 143Z" className="a-tri a-t1" /><path d={`M${line(digA[0].slice().reverse())}L${line(digP[0].slice().reverse())}L206 106Q140 122 74 121Z`} className="a-tri a-t2" />
  <path d={`M${line(digP[1])}L${line(omoS[1])}L${line(scmF.slice(0, 10).reverse())}Z`} className="a-tri a-t3" /><path d={`M128 190 146 181L${line(omoS[0])}L${line(scmF.slice(9))}L126 352Q134 262 130 222 125 204 128 190Z`} className="a-tri a-t4" />
  <path d={`M${line(scmB.slice(0, 11))}L${line(omoI[0])}L${line(trap.slice(0, 13).reverse())}Z`} className="a-tri a-t5" /><path d={`M${line(omoI[1])}L354 316 350 330 214 347 224 290Z`} className="a-tri a-t6" />
  <path d="M130 206q14 2 18 12l4 26q-10 8-20 6M132 258q12 4 21 0M131 268q12 4 22 0M130 278q12 4 21 0M130 288q11 4 19 0" fill="none" stroke="#5a7aa3" strokeOpacity=".7" strokeWidth="1.6" />
  <Muscle a={trap} b={bez([318, 84], [322, 190], [360, 262])} n={8} /><Muscle a={omoS[0]} b={omoS[1]} n={4} /><Muscle a={omoI[0]} b={omoI[1]} n={4} /><Muscle a={digP[0]} b={digP[1]} n={4} /><Muscle a={digA[0]} b={digA[1]} n={4} /><Muscle a={scmF} b={scmB} n={9} />
  <path d="M56 108Q58 98 68 97 126 96 172 82 186 74 190 40L196 22Q204 30 212 20L222 24Q216 66 210 98 206 112 192 114 132 124 70 131 54 124 56 108Z" fill="url(#tr-b)" stroke="#7a6034" strokeWidth="1.2" /><path d="M68 97q58 0 104-15" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="7 2.5" />
  <path d="M236 22q16-16 26 2 6 18-10 32-6 8-10 0 2-8-4-14-6-10-2-20Z" fill="#eec3a3" stroke="#8d6246" strokeWidth="1.3" /><path d="M242 26q10-8 14 4 2 10-8 16" fill="none" stroke="#8d6246" strokeWidth="1.2" /><path d="M234 62q10-8 26 0 4 14-8 24-12-2-18-24Z" fill="url(#tr-b)" stroke="#7a6034" strokeWidth="1.2" />
  <path d="M132 178q6-8 16-6l14-8q6-1 5 4l-14 12q-10 8-20 4-4-3-1-6Z" fill="url(#tr-b)" stroke="#7a6034" strokeWidth="1.2" />
  <path d="M122 356q16-14 42-6 34 10 78-4 60-20 118-14v15q-56-4-110 14-54 16-92 4-26-6-36 4Z" fill="url(#tr-b)" stroke="#7a6034" strokeWidth="1.2" />
</>;
