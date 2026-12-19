export class AudioEngine {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private buffer: Float32Array<ArrayBuffer> = new Float32Array(2048);
  sampleRate = 44100;

  async start(): Promise<void> {
    // The browser's speech processing is off: noise suppression treats a steady flute tone as noise.
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.context = new AudioContext();
    this.sampleRate = this.context.sampleRate;
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = this.buffer.length;
    this.context.createMediaStreamSource(this.stream).connect(this.analyser);
  }

  /** The latest time-domain samples. Shape: (2048,) */
  getBuffer(): Float32Array<ArrayBuffer> {
    this.analyser?.getFloatTimeDomainData(this.buffer);
    return this.buffer;
  }

  stop(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.context?.close();
    this.stream = null;
    this.context = null;
    this.analyser = null;
  }
}
