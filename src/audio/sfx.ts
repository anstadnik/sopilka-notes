// Short synthesized sounds for answers and results. They never play while the microphone listens:
// the pitch detector would hear them as notes.

const MUTE_KEY = "sopilka-mute";
let context: AudioContext | null = null;

export function isMuted(): boolean {
  return localStorage.getItem(MUTE_KEY) === "true";
}

export function setMuted(muted: boolean): void {
  localStorage.setItem(MUTE_KEY, String(muted));
}

/** Vibrates the phone, where the browser can (not on iPhone). `pattern` is milliseconds on, off, on... */
export function buzz(pattern: number | number[]): void {
  navigator.vibrate?.(pattern);
}

/** Plays `midis` one after another, each for `seconds`. */
function play(midis: number[], seconds: number, type: OscillatorType, volume: number): void {
  if (isMuted()) return;
  context ??= new AudioContext();
  void context.resume();
  const output = context.destination;
  midis.forEach((midi, index) => {
    const start = context!.currentTime + index * seconds;
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds * 1.6);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + seconds * 1.6);
  });
}

export const BUZZ_RIGHT = 20;
export const BUZZ_WRONG = [40, 50, 40];

export const sfx = {
  right() {
    buzz(BUZZ_RIGHT);
    play([88, 93], 0.07, "sine", 0.12);
  },
  wrong() {
    buzz(BUZZ_WRONG);
    play([52, 49], 0.11, "triangle", 0.14);
  },
  levelUp: () => play([76, 79, 84, 88], 0.09, "sine", 0.13),
  fanfare: () => play([72, 76, 79, 84, 88, 91], 0.1, "triangle", 0.13),
  gameOver: () => play([67, 63, 60, 55], 0.16, "triangle", 0.13),
};
