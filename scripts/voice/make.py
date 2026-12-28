"""Ұстаздың сөйлемдерін қазақ дауысына айналдырады.
Қолдану: node scripts/voice/lines.ts > lines.json && python scripts/voice/make.py lines.json МОДЕЛЬ.onnx [--only key,key]
Керегі: pip install piper-tts numpy, ffmpeg. Модель: Piper kk_KZ-issai-high (ISSAI KazakhTTS, CC BY 4.0).
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from piper import PiperVoice, SynthesisConfig

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT, INDEX, FRAME, SPEAKER = os.path.join(ROOT, 'public', 'voice'), os.path.join(ROOT, 'src', 'lib', 'voice.json'), .08, 1

def trim(y, sr):
    e = np.convolve(np.abs(y), np.ones(400) / 400, 'same'); k = np.nonzero(e > .012)[0]
    return y[max(0, k[0] - int(.04 * sr)):k[-1] + int(.14 * sr)] if len(k) else y

def make(voice, line):
    c = list(voice.synthesize(line['spoken'], SynthesisConfig(speaker_id=SPEAKER, length_scale=line.get('scale', .92), noise_scale=line.get('noise', .5), noise_w_scale=line.get('noise_w', .6))))
    sr = c[0].sample_rate; gap = np.zeros(int(.12 * sr), np.float32); y = np.concatenate([a for x in c for a in (x.audio_float_array, gap)]); y = trim(y, sr)
    loud = np.abs(y) > .02; y = y * (.13 / max(1e-4, np.sqrt((y[loud] ** 2).mean()))); y = np.tanh(y * 1.05)
    y[:200] *= np.linspace(0, 1, 200); y[-800:] *= np.linspace(1, 0, 800)
    path = os.path.join(OUT, line['key'] + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', path], input=y.astype(np.float32).tobytes(), check=True)
    n = int(np.ceil(len(y) / (FRAME * sr))); rms = [np.sqrt((y[int(i * FRAME * sr):int((i + 1) * FRAME * sr)] ** 2).mean()) for i in range(n)]
    return line['key'], [round(len(y) / sr * 1000), ''.join(str(min(9, int(v / .2 * 9))) for v in rms)]

if __name__ == '__main__':
    lines = json.load(open(sys.argv[1])); voice = PiperVoice.load(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
    index = json.load(open(INDEX)); only = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None
    todo = [x for x in lines if (x['key'] in only if only else x['key'] not in index or not os.path.exists(os.path.join(OUT, x['key'] + '.mp3')))]
    with ThreadPoolExecutor(2) as ex:
        for k, v in ex.map(lambda x: make(voice, x), todo): index[k] = v
    keep = {x['key'] for x in lines}; index = {k: index[k] for k in sorted(index) if k in keep}
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f[:-4] not in keep: os.remove(os.path.join(OUT, f))
    json.dump(index, open(INDEX, 'w'), separators=(',', ':')); print(len(todo), 'жасалды,', len(index), 'барлығы')
