/* Микрофон дыбысын 16 кГц, 16 бит PCM-ге айналдырады. Ештеңе сақталмайды. */
class Pcm extends AudioWorkletProcessor {
  constructor() { super(); this.pos = 0; this.sum = 0; this.n = 0; this.buf = new Int16Array(640); this.k = 0; this.sq = 0; }
  process(inputs) {
    const x = inputs[0][0]; if (!x) return true; const step = sampleRate / 16000;
    for (let i = 0; i < x.length; i++) { this.sum += x[i]; this.n++; this.pos++; if (this.pos >= step) { this.pos -= step; const v = Math.max(-1, Math.min(1, this.sum / this.n)); this.sum = 0; this.n = 0; this.sq += v * v; this.buf[this.k++] = v * 32767; if (this.k === 640) { const b = this.buf.slice().buffer; this.port.postMessage({ rms: Math.sqrt(this.sq / 640), pcm: b }, [b]); this.k = 0; this.sq = 0; } } }
    return true;
  }
}
registerProcessor('pcm', Pcm);
