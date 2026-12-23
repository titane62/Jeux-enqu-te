// Tous les sons sont fabriqués par le navigateur : aucun fichier audio à charger.
"use strict";
const Sound = (() => {
  let ctx, master, noise, bed = null, ticker = null;
  let on = true;
  try { on = localStorage.getItem("minuit-son") !== "non"; } catch {}

  function ready() {
    if (!on) return false;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.8;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== "running") ctx.resume();
      return true;
    } catch { return false; }
  }

  // Enveloppe commune : attaque, décroissance, position gauche-droite (pan de -1 à 1).
  function out(at, attack, length, volume, pan = 0) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(master);
    } else g.connect(master);
    return g;
  }
  function hiss(delay, length, volume, freq, { type = "lowpass", attack = 0.005, pan = 0, to = freq, q = 1 } = {}) {
    const t = ctx.currentTime + delay, src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    src.connect(f).connect(out(t, attack, length, volume, pan));
    src.start(t, Math.random() * 2);
    src.stop(t + length);
  }
  function tone(delay, freq, length, volume, { type = "sine", attack = 0.01, to = freq, pan = 0, cut = 0 } = {}) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    let node = o;
    if (cut) {
      const f = ctx.createBiquadFilter();
      f.frequency.value = cut;
      node = o.connect(f);
    }
    node.connect(out(t, attack, length, volume, pan));
    o.start(t);
    o.stop(t + length);
  }
  const cello = (notes, delay, length, volume) => notes.forEach((f) => [0.996, 1.004].forEach((d) =>
    tone(delay, f * d, length, volume, { type: "sawtooth", attack: 0.12, cut: 700 })));

  const effects = {
    dice() { [0.36, 0.68, 0.98, 1.3, 1.5].forEach((d, i) => { hiss(d * 1.02, 0.09, 0.5 / (i + 1), 1900, { type: "bandpass", q: 2 }); tone(d * 1.02, 170, 0.12, 0.4 / (i + 1), { to: 80 }); }); },
    step(pan) { [0, 0.3, 0.6].forEach((d, i) => { tone(d, 95, 0.14, 0.32, { to: 55, pan }); if (i === 1) tone(d, 310, 0.38, 0.035, { type: "sawtooth", to: 430, cut: 1200, pan }); }); },
    card() { hiss(0, 0.2, 0.16, 900, { type: "bandpass", to: 3800, attack: 0.05 }); },
    stamp() { tone(0, 130, 0.22, 0.6, { to: 45 }); hiss(0, 0.07, 0.3, 700); },
    thunder(pan) { hiss(0, 4.5, 0.42, 240, { attack: 0.35, to: 50, pan }); hiss(0.5, 3.4, 0.3, 120, { attack: 0.5, to: 40, pan: -pan }); },
    accuse() { cello([73.4, 110, 146.8, 174.6], 0, 4.2, 0.055); tone(0, 55, 2.5, 0.35, { to: 40 }); },
    right() { cello([146.8, 220, 293.7, 370], 0, 3.2, 0.045); [587, 740, 880, 1175].forEach((f, i) => tone(0.12 * i, f, 1.2, 0.1)); },
    wrong() { cello([69.3, 73.4, 103.8], 0, 2.2, 0.08); tone(0, 80, 0.9, 0.6, { to: 30 }); }
  };

  function ambience(start) {
    if (bed) { bed.src.stop(); clearInterval(ticker); bed = null; }
    if (!start || !ready()) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise;
    src.loop = true;
    f.type = "bandpass";
    f.frequency.value = 1500;
    f.Q.value = 0.4;
    g.gain.value = 0.028; // pluie
    src.connect(f).connect(g).connect(master);
    src.start();
    bed = { src };
    let side = 0;
    ticker = setInterval(() => { // horloge du salon
      if (document.hidden || ctx.state !== "running") return;
      side = 1 - side;
      tone(0, side ? 1900 : 1500, 0.035, 0.022, { type: "square", cut: 2600 });
    }, 1000);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
  });

  return {
    get on() { return on; },
    play(name, pan = 0) { if (ready()) try { effects[name](pan); } catch {} },
    ambience,
    toggle(table) {
      on = !on;
      try { localStorage.setItem("minuit-son", on ? "oui" : "non"); } catch {}
      if (on) ambience(table);
      else { ambience(false); if (ctx) ctx.suspend(); }
    }
  };
})();
