import type { SoundType } from '../types';

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function playTone(freq: number, duration: number, type: OscillatorType, vol: number, startOffset = 0) {
  const ac = getCtx();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.type = type;
  osc.frequency.value = freq;
  const start = ac.currentTime + startOffset;
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.start(start);
  osc.stop(start + duration);
}

const sounds: Record<SoundType, (vol: number) => void> = {
  bell: (vol) => {
    playTone(880, 0.8, 'sine', vol, 0);
    playTone(1100, 0.6, 'sine', vol * 0.7, 0.9);
    playTone(880, 0.8, 'sine', vol, 1.8);
  },
  digital: (vol) => {
    for (let i = 0; i < 3; i++) {
      playTone(1000, 0.15, 'square', vol * 0.3, i * 0.25);
    }
  },
  soft: (vol) => {
    playTone(528, 1.2, 'sine', vol * 0.6, 0);
    playTone(660, 1.0, 'sine', vol * 0.4, 0.3);
  },
};

export function playSound(type: SoundType, volume: number) {
  try {
    if (ctx?.state === 'suspended') ctx.resume();
    sounds[type](volume);
  } catch {
    // audio not supported
  }
}
