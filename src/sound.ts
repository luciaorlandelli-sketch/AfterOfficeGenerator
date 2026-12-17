/** Tiny chiptune bleeps made with Web Audio: no sound files to download. Off until the player turns it on. */
let enabled = false;
let ctx: AudioContext | null = null;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

type Note = [freq: number, ms: number];

const TUNES: Record<'click' | 'success' | 'shuffle' | 'tada' | 'alarm', Note[]> = {
  click: [[880, 40]],
  success: [[660, 70], [990, 110]],
  shuffle: [[440, 40], [554, 40], [659, 40], [880, 60]],
  tada: [[523, 90], [659, 90], [784, 90], [1047, 220]],
  alarm: [[988, 150], [0, 80], [988, 150], [0, 80], [988, 300]],
};

export function bleep(tune: keyof typeof TUNES): void {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    let t = ctx.currentTime;
    for (const [freq, ms] of TUNES[tune]) {
      const dur = ms / 1000;
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
      }
      t += dur;
    }
  } catch {
    // no audio available: stay quiet
  }
}

/** Fires the pixel-confetti overlay (see Confetti.tsx). */
export function celebrate(): void {
  window.dispatchEvent(new Event('afterhours:confetti'));
  bleep('tada');
}
