// One sample per minor third from C3 to C6. Files are named by MIDI number.
// Samples: Salamander Grand Piano by Alexander Holm, CC BY 3.0.
const SAMPLE_MIDIS = [48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84];
const RELEASE_SECONDS = 0.15;

export class Piano {
  private readonly context = new AudioContext();
  private readonly buffers = new Map<number, AudioBuffer>();

  /** Must be called from a click or key handler, or the browser keeps the audio suspended. */
  async load(): Promise<void> {
    void this.context.resume();
    await Promise.all(
      SAMPLE_MIDIS.map(async (sampleMidi) => {
        const response = await fetch(`${import.meta.env.BASE_URL}piano/${sampleMidi}.mp3`);
        if (!response.ok) throw new Error(`Piano sample ${sampleMidi} failed to load: ${response.status}`);
        this.buffers.set(sampleMidi, await this.context.decodeAudioData(await response.arrayBuffer()));
      }),
    );
  }

  /**
   * Plays one note now. `midi` can be fractional: a sample is shifted by playback rate.
   * The sample is the one nearest to `sampleNear`. Each sample is a few cents off exact pitch,
   * so notes that must differ by a small exact interval have to share one sample.
   */
  play(midi: number, seconds: number, sampleNear = midi): void {
    const sampleMidi = SAMPLE_MIDIS.reduce((best, candidate) =>
      Math.abs(candidate - sampleNear) < Math.abs(best - sampleNear) ? candidate : best,
    );
    const source = this.context.createBufferSource();
    source.buffer = this.buffers.get(sampleMidi)!;
    source.playbackRate.value = 2 ** ((midi - sampleMidi) / 12);
    const gain = this.context.createGain();
    const end = this.context.currentTime + seconds;
    gain.gain.setValueAtTime(1, end);
    gain.gain.linearRampToValueAtTime(0, end + RELEASE_SECONDS);
    source.connect(gain).connect(this.context.destination);
    source.start();
    source.stop(end + RELEASE_SECONDS);
  }

  close(): void {
    void this.context.close();
  }
}
