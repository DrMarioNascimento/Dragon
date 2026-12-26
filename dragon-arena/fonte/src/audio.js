// Sons sintetizados (sem arquivos). Cada aviso sonoro tem um equivalente visual na tela.
export class Som {
  constructor(ajustes) { this.a = ajustes; this.ctx = null; }
  // ganho geral 2,4 (os sons saíam baixos, com pico de 0,04 a 0,17) e limitador contra estouro
  liga() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.g = this.ctx.createGain(); this.g.gain.value = 2.4; const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.1; this.g.connect(lim); lim.connect(this.ctx.destination); } catch (e) { this.ctx = null; } }
  tom(freq, dur, tipo = 'sine', vol = 0.2, ate = null, atraso = 0) {
    if (!this.ctx || !(this.a.volume > 0) || this.a.mudo) return; const t = this.ctx.currentTime + atraso; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(freq, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * this.a.volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.g); o.start(t); o.stop(t + dur + 0.02);
  }
  ruido(dur, vol = 0.15, freq = 1200) { if (!this.ctx || !(this.a.volume > 0) || this.a.mudo) return; const n = Math.floor(this.ctx.sampleRate * dur); const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = this.ctx.createBufferSource(); s.buffer = b; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; const g = this.ctx.createGain(); g.gain.value = vol * this.a.volume; s.connect(f); f.connect(g); g.connect(this.g); s.start(); }
  vibra(ms) { if (this.a.vibra && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }
  toca(nome, perto = 1) {
    const v = Math.max(0.05, perto);
    switch (nome) {
      case 'tiro': this.tom(720, 0.16, 'sawtooth', 0.16 * v, 180); this.ruido(0.07, 0.08 * v, 2400); break;
      case 'tiroLonge': this.tom(520, 0.12, 'triangle', 0.07 * v, 160); break;
      case 'acerto': this.tom(1250, 0.07, 'square', 0.14); this.tom(1700, 0.07, 'square', 0.1, null, 0.05); this.vibra(20); break;
      case 'dano': this.tom(150, 0.22, 'sawtooth', 0.25, 70); this.vibra(60); break;
      case 'recarga': this.tom(880, 0.08, 'sine', 0.12); this.tom(1320, 0.12, 'sine', 0.12, null, 0.07); break;
      case 'vazio': this.tom(200, 0.06, 'square', 0.08); break;
      case 'esquiva': this.ruido(0.16, 0.14, 700); break;
      case 'captura': this.tom(523, 0.12, 'triangle', 0.18); this.tom(659, 0.12, 'triangle', 0.18, null, 0.1); this.tom(784, 0.2, 'triangle', 0.18, null, 0.2); break;
      case 'perda': this.tom(440, 0.14, 'triangle', 0.16); this.tom(330, 0.22, 'triangle', 0.16, null, 0.12); break;
      case 'ajuda': this.tom(660, 0.1, 'sine', 0.16); this.tom(660, 0.1, 'sine', 0.16, null, 0.18); break;
      case 'confirma': this.tom(700, 0.09, 'sine', 0.16); this.tom(1050, 0.16, 'sine', 0.16, null, 0.08); break;
      case 'alerta': this.tom(980, 0.09, 'square', 0.14); this.tom(980, 0.09, 'square', 0.14, null, 0.16); break;
      case 'queda': this.tom(300, 0.4, 'sawtooth', 0.2, 60); break;
      case 'conta': this.tom(600, 0.09, 'sine', 0.18); break;
      case 'vai': this.tom(900, 0.3, 'triangle', 0.22, 1300); break;
      case 'fim': this.tom(523, 0.16, 'triangle', 0.2); this.tom(659, 0.16, 'triangle', 0.2, null, 0.15); this.tom(784, 0.16, 'triangle', 0.2, null, 0.3); this.tom(1046, 0.4, 'triangle', 0.2, null, 0.45); break;
      case 'toque': this.tom(500, 0.05, 'sine', 0.1); break;
    }
  }
}
