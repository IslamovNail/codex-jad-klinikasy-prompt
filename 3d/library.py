"""3d/organs.py мен 3d/proteins.py тізімінен library/organs.json және library/proteins.json жасайды. Қолдану: python 3d/library.py PDB_info.json"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import organs, proteins
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); info = json.load(open(sys.argv[1])); L = lambda s: [x.strip() for x in s.split(',') if x.strip()]
APART = dict(id='apart', name='Бөліктерге ажырайды', about='бөліктері жан-жаққа жылжып, бөлек көрінеді', seconds=2.4)
C = {'heart': [dict(id='beat', name='Соғу', about='жүрекшелер, сосын қарыншалар жиырылады', seconds=4, loop=True), dict(id='flow', name='Қан ағыны', about='қабырғалары мөлдірленіп, көк пен қызыл қанның жолы көрінеді', seconds=8, loop=True)],
 'lungs': [dict(id='breathe', name='Тыныс алу', about='өкпе кеңейіп, көкет төмен түседі', seconds=4, loop=True), dict(id='flow', name='Ауа жолы', about='ауа көмейден өкпеге дейін жүреді', seconds=8, loop=True)],
 'digestive': [dict(id='flow', name='Астың жолы', about='ас ауыздан тоқ ішекке дейін жүреді', seconds=10, loop=True)], 'kidneys': [dict(id='flow', name='Зәрдің жолы', about='қан бүйрекке келіп, зәр қуыққа ағады', seconds=9, loop=True)],
 'chewing': [dict(id='open', name='Ауыз ашылып жабылады', about='төменгі жақ буынмен бұрылады, бұлшықет созылады', seconds=4, loop=True)], 'dentition': [dict(id='open', name='Тіс қатарлары ашылады', about='төменгі тістер жақпен бірге түсіп, қайта түйіседі', seconds=4, loop=True)], 'skull': [dict(id='open', name='Жақ ашылады', about='төменгі жақ буында бұрылады', seconds=4, loop=True)],
 'jaw_nerves': [dict(id='signal', name='Жүйке сигналы', about='жүйкелердің бойымен сигнал жүреді', seconds=4, loop=True)], 'eye': [dict(id='signal', name='Көру сигналы', about='көру жүйкесімен сигнал жүреді', seconds=4, loop=True)], 'ear': [dict(id='signal', name='Есту сигналы', about='ұлудан жүйкеге сигнал кетеді', seconds=4, loop=True)]}
out = []
for k, s in organs.SETS.items():
    off = {'mouth': [], 'dentition': []}.get(k, [])
    out.append(dict(id=k, names=dict(kk=s['kk'], ru=s['ru'], la=s['la'], en=s['en']), synonyms=L(s['syn']), about=s['about'], size=s['size'], accuracy='жақсы: Z-Anatomy атласының моделі, түсі шартты', parts=[dict(id=r['id'], name=r['kk'], latin=r['la'], about=r['about'], **({'off': True} if r['id'] in off else {})) for r in organs.rows(k)], clips=C.get(k, []) + [APART], notes=[], source='https://www.z-anatomy.com/', licence='CC BY-SA 4.0', build=dict(kind='anat', home=list(s['view']), ghost=organs.GHOST.get(k, []))))
json.dump(out, open(f'{root}/library/organs.json', 'w'), ensure_ascii=False, separators=(',', ':'))
PASS = {'k_channel': 'b07af0', 'kv_channel': 'b07af0', 'aquaporin': '7fd0ff', 'cftr': '4ad8a0', 'gaba': '4ad8a0', 'glut1': 'f0c04a'}; out = []
for it in proteins.items():
    clips = []; free = [p for p in it['parts'] if p['sel'][0] == '@']
    if free: clips.append(dict(id='bind', name='Байланысады', about=f"{', '.join(p['kk'].lower() for p in free)} сырттан келіп орнына отырады", seconds=3))
    if it['id'] in PASS: clips.append(dict(id='pass', name='Өзектен өту', about='бөлшектер өзек арқылы өтеді (ретін көрсететін сызба)', seconds=6, loop=True))
    if it['id'] == 'atp_synthase': clips.append(dict(id='turn', name='Айналады', about='сақина мен ось айналады', seconds=5, loop=True))
    out.append(dict(id=it['id'], names=dict(kk=it['kk'], ru=it['ru'], la='', en=it['en']), synonyms=L(it['syn']), about=it['about'], size='', accuracy='жоғары: тәжірибеде анықталған құрылым, түсі шартты', parts=[dict(id=p['id'], name=p['kk'], latin='', about=p['about']) for p in it['parts']], clips=clips, notes=[], source=f"https://www.rcsb.org/structure/{it['pdb'].upper()}", licence='CC0', build=dict(kind='protein', pdb=it['pdb'].upper(), title=info[it['id']]['title'], colors={p['id']: p['color'] for p in it['parts']}, **({'ion': PASS[it['id']]} if it['id'] in PASS else {}))))
json.dump(out, open(f'{root}/library/proteins.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(organs.SETS), len(out))
