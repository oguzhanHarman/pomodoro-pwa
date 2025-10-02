// Basit bip sesi için WebAudio
let ctx;
export function beep({ volume = 0.6, duration = 0.2, freq = 880 } = {}) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.value = volume;
    o.start();
    setTimeout(() => { o.stop(); }, duration * 1000);
  } catch {}
}

