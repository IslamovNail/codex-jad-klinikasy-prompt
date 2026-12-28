"""PDB mmCIF -> ықшам файл (public/pdb/<id>.bin.json): тізбек өзегі, екінші реттік құрылым, лиганд атомдары.
Қолдану: python proteins_pack.py CIF_ҚАЛТАСЫ ШЫҒАТЫН_ҚАЛТА"""
import sys, os, json, base64, gemmi, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proteins import items
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); info = {}
b64 = lambda a: base64.b64encode(np.asarray(a, '<i2').tobytes()).decode()
LINK = {'HOH', 'GOL', 'SO4', 'EDO', 'ACT', 'MES'}
for it in items():
    p = f"{SRC}/{it['pdb']}.cif.gz"; st = gemmi.read_structure(p); st.setup_entities(); doc = gemmi.cif.read(p)[0]; title = doc.find_value('_struct.title'); title = gemmi.cif.as_string(title).replace('\n', ' ').strip()

    ss = {}
    for h in st.helices:
        for s in range(h.start.res_id.seqid.num, h.end.res_id.seqid.num + 1): ss[h.start.chain_name, s] = 1
    for sh in st.sheets:
        for s in sh.strands:
            for k in range(s.start.res_id.seqid.num, s.end.res_id.seqid.num + 1): ss[s.start.chain_name, k] = 2
    base = st[0]; m = base; names = {c.name: c.name for c in base}
    if it['asm'] != '0' and st.assemblies:
        m = gemmi.make_assembly(st.assemblies[0], base, gemmi.HowToNameCopiedChain.AddNumber); names = {}
        for c in m: names[c.name] = next((b.name for b in sorted(base, key=lambda x: -len(x.name)) if c.name.startswith(b.name)), c.name)
    ent = {}
    for e in st.entities:
        for s in e.subchains: ent[s] = e
    segs, het, allp = [], [], []; used = set()
    for part in it['parts']:
        sel = part['sel']; lig = sel[1:].split(',') if sel[0] == '@' else None
        for c in m:
            root = names[c.name]
            if lig is None:
                if sel[0] != '~' and root not in sel.split(','): continue
                run, prev = None, None
                for r in c:
                    a = r.find_atom('CA', '*', gemmi.Element('C')) or None; nuc = False
                    if a is None: a = r.find_atom("C4'", '*') or r.find_atom('P', '*'); nuc = a is not None
                    if a is None or r.name in LINK or (r.find_atom('N', '*') is None and not nuc and sel[0] != '~' and len(r) > 1): run = None; continue
                    if sel == '~rna' and not nuc or sel == '~protein' and nuc: run = None; continue
                    if sel[0] == '~' and len(allp) and False: continue
                    pos = np.array(a.pos.tolist()); d = np.zeros(3); base_end = None
                    if nuc:
                        ring = [x for x in (r.find_atom(n, '*') for n in ('N1', 'C2', 'N3', 'C4', 'C5', 'C6')) if x]; 
                        if ring: base_end = np.mean([x.pos.tolist() for x in ring], 0); d = base_end - pos
                    else:
                        o = r.find_atom('O', '*'); cc = r.find_atom('C', '*')
                        if o and cc: d = np.array(o.pos.tolist()) - np.array(cc.pos.tolist())
                    if run is None or prev is None or np.linalg.norm(pos - prev) > (9 if nuc else 4.6): run = dict(p=part['id'], c=c.name, n=int(nuc), xyz=[], dir=[], ss=''); segs.append(run)
                    run['xyz'].append(pos); run['dir'].append(d); run['ss'] += '012'[0 if nuc else ss.get((root, r.seqid.num), 0)]; prev = pos; allp.append(pos)
            else:
                for r in c:
                    e = ent.get(r.subchain) if r.subchain in ent else None; std = gemmi.find_tabulated_residue(r.name); poly = r.entity_type == gemmi.EntityType.Polymer
                    if poly or r.name in LINK: continue
                    if not (lig == ['*'] or r.name in lig or root in lig): continue
                    if it['pdb'] == '3aic' and lig == ['I', 'J'] and root != 'I': continue
                    if it['pdb'] == '3aic' and lig == ['CA'] and root != 'A': continue

                    at = [a for a in r if a.element != gemmi.Element('H') and a.altloc in ('\0', 'A')]; het.append(dict(p=part['id'], el=' '.join(a.element.name for a in at), xyz=[a.pos.tolist() for a in at], r=r.name))
    pts = np.array(allp); c = pts.mean(0)
    # ұзын осі тігінен тұрсын
    u, s_, vt = np.linalg.svd(pts - c, full_matrices=False); R = np.array([vt[1], vt[0], np.cross(vt[1], vt[0])])
    ax = None; mids = {}  # симметрия осі: сақина мен өзек тігінен тұрады
    for s in segs: mids.setdefault((s['p'], s['c']), []).extend(s['xyz'])
    if it['id'] == 'atp_synthase': g = lambda q: np.mean([x for (a, _), l in mids.items() if a == q for x in l], 0); ax = g('head') - g('ring')
    elif it['id'] == 'k_channel': q = np.array([h['xyz'][0] for h in het]); ax = np.linalg.svd(q - q.mean(0))[2][0]
    elif it['id'] in ('kv_channel', 'aquaporin', 'gaba', 'mac', 'spike', 'hemagglutinin'):
        q = np.array([np.mean(l, 0) for (a, _), l in mids.items() if a == {'mac': 'c9', 'hemagglutinin': 'ha1', 'kv_channel': 'channel'}.get(it['id'], it['parts'][0]['id'])]); ax = np.linalg.svd(q - q.mean(0))[2][2]
    if ax is not None:
        y = ax / np.linalg.norm(ax); x = np.cross(y, [.3, .5, .81]); x /= np.linalg.norm(x); R = np.array([x, y, np.cross(x, y)])
        if it['id'] in ('spike', 'hemagglutinin'):  # басы жоғары: жуан жағы
            w = (pts - c) @ R.T; hi = w[w[:, 1] > 0], w[w[:, 1] <= 0]; R = R if np.mean(np.hypot(hi[0][:, 0], hi[0][:, 2])) > np.mean(np.hypot(hi[1][:, 0], hi[1][:, 2])) else np.array([-R[0], -R[1], R[2]])
    het = [h for h in het if min(np.linalg.norm(pts - np.array(h['xyz'][0]), axis=1)) < 14]
    T = lambda x: (np.asarray(x) - c) @ R.T
    # иілген жайылмалар үшін бағыт бір жаққа қарасын
    for s in segs:
        d = np.array(s['dir']) @ R.T; n = np.linalg.norm(d, axis=1)[:, None]
        if not s['n']: d = d / np.maximum(n, 1e-6)
        s['xyz'] = b64(np.clip(np.round(T(s['xyz']) * 20), -32000, 32000)); s['dir'] = b64(np.round(d * 100)); s['ss'] = ''.join(s['ss'])
    segs = [s for s in segs if len(s['ss']) > 1]
    for h in het:
        q = T(h['xyz']); h['xyz'] = b64(np.round(q * 20)); el = h['el'].split(); D = np.linalg.norm(q[:, None] - q[None], axis=2); h['b'] = [[int(i), int(j)] for i in range(len(el)) for j in range(i + 1, len(el)) if D[i, j] < (2.45 if {'Fe', 'Zn', 'Co', 'FE', 'ZN', 'CO'} & {el[i], el[j]} else 1.95)]
    for s in segs: del s['c']
    seen = {s['p'] for s in segs} | {h['p'] for h in het}
    for q in it['parts']:
        if q['id'] not in seen: print('!! БОС', it['id'], q['id'], q['sel'])
    f = f"{OUT}/{it['id']}.json"; json.dump(dict(pdb=it['pdb'], r=round(float(np.linalg.norm(pts - c, axis=1).max()), 1), segs=segs, het=[{k: v for k, v in h.items() if k != 'r'} for h in het]), open(f, 'w'), separators=(',', ':')); info[it['id']] = dict(title=title, residues=len(allp)); print(it['id'], it['pdb'], len(allp), len(het), os.path.getsize(f) // 1024, 'КБ', title[:60])
json.dump(info, open(f'{SRC}/info.json', 'w'), ensure_ascii=False)
