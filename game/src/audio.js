// Synthesised sound effects with WebAudio: no audio files, everything is
// generated in code. Silent until the first user gesture creates the context.

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustNodes = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const audio = {
    unlock() { if (ensure() && ctx.state === 'suspended') void ctx.resume(); },

    setMuted(m) {
      muted = m;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) audio.setThrust(0);
    },
    isMuted() { return muted; },

    // Continuous engine hum while thrusting; level 0..1.
    setThrust(level) {
      if (muted) level = 0;
      if (level <= 0) {
        if (thrustNodes) {
          try { thrustNodes.osc.stop(); } catch { /* already stopped */ }
          thrustNodes = null;
        }
        return;
      }
      if (!ensure()) return;
      if (!thrustNodes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 52;
        g.gain.value = 0;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 320;
        osc.connect(filt);
        filt.connect(g);
        g.connect(master);
        osc.start();
        thrustNodes = { osc, g };
      }
      thrustNodes.g.gain.setTargetAtTime(0.05 + level * 0.08, ctx.currentTime, 0.08);
      thrustNodes.osc.frequency.setTargetAtTime(52 + level * 40, ctx.currentTime, 0.1);
    },

    click() { tone(660, 0.07, 'square', 0.08); },
    scanStart() { tone(880, 0.25, 'sine', 0.12, 1320); },
    scanDone() { tone(1174, 0.3, 'sine', 0.12); tone(1568, 0.4, 'sine', 0.09); },
    collect() {
      tone(523, 0.12, 'triangle', 0.12);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.12), 90);
      setTimeout(() => tone(784, 0.22, 'triangle', 0.12), 180);
    },
    dock() { tone(392, 0.18, 'triangle', 0.12); tone(523, 0.25, 'triangle', 0.1); },
    bank() {
      tone(880, 0.1, 'square', 0.07);
      setTimeout(() => tone(1108, 0.1, 'square', 0.07), 80);
      setTimeout(() => tone(1318, 0.2, 'square', 0.07), 160);
    },
    damage() { tone(160, 0.25, 'sawtooth', 0.16, 70); },
    alarm() { tone(980, 0.16, 'square', 0.07, 740); },
    launch() { tone(262, 0.15, 'triangle', 0.1); tone(392, 0.3, 'triangle', 0.1); },
    gameOver(win) {
      if (win) { tone(523, 0.2, 'triangle', 0.12); setTimeout(() => tone(784, 0.35, 'triangle', 0.12), 160); }
      else { tone(220, 0.5, 'sawtooth', 0.12, 55); }
    },
  };
  return audio;
}
