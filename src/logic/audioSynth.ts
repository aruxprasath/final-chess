// Synthesized Web Audio API Sound Generator for 3D Gothic Wizard Chess
// Completely procedural with zero external 404 dependencies!

class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  public volume: number = 0.7;

  private getContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // 1. Move piece gentle stone slide & click
  playMove() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.12);

    gain.gain.setValueAtTime(0.2 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  // 2. Heavy stone drag audio for stalking capture approach
  playStoneDrag() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 0.45;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(140, ctx.currentTime + 0.45);
    filter.Q.value = 3.0;

    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.28 * this.volume, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(t);
    noise.stop(t + 0.48);
  }

  // 3. Kinetic melee impact strike + seismic shockwave boom
  playMeleeImpact(pieceType: string = 'p') {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;

    // Sub-bass heavy impact boom
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(pieceType === 'r' ? 65 : 85, t);
    subOsc.frequency.exponentialRampToValueAtTime(28, t + 0.35);

    subGain.gain.setValueAtTime(0.85 * this.volume, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(t);
    subOsc.stop(t + 0.45);

    // High crunch / crack
    const oscCrack = ctx.createOscillator();
    const crackGain = ctx.createGain();
    oscCrack.type = pieceType === 'q' ? 'sawtooth' : 'triangle';
    oscCrack.frequency.setValueAtTime(pieceType === 'q' ? 440 : 260, t);
    oscCrack.frequency.exponentialRampToValueAtTime(pieceType === 'q' ? 120 : 60, t + 0.2);

    crackGain.gain.setValueAtTime(0.5 * this.volume, t);
    crackGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    oscCrack.connect(crackGain);
    crackGain.connect(ctx.destination);
    oscCrack.start(t);
    oscCrack.stop(t + 0.25);
  }

  // 4. Stone shattering explosion & crumbling debris
  playStoneShatter() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 0.7;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Crackling noise with sharp peaks
      const envelope = 1 - (i / bufferSize);
      data[i] = (Math.random() * 2 - 1) * envelope * (Math.random() > 0.4 ? 1 : 0.3);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.7);

    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.6 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(t);
    noise.stop(t + 0.72);
  }

  // 5. Check alert (ominous dissonance)
  playCheck() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const freqs = [330, 440, 520];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.4);

      gain.gain.setValueAtTime(0.18 * this.volume, t + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + idx * 0.04);
      osc.stop(t + 0.5);
    });
  }

  // 6. Checkmate victory / defeat chime
  playCheckmate(isVictory: boolean) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notes = isVictory ? [261.6, 329.6, 392.0, 523.3] : [392.0, 349.2, 311.1, 261.6];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isVictory ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.14);

      gain.gain.setValueAtTime(0.28 * this.volume, t + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.65);
    });
  }

  // 7. Low time heartbeat pulse
  playHeartbeat() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    // Thump 1
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(75, t);
    osc1.frequency.exponentialRampToValueAtTime(35, t + 0.12);
    gain1.gain.setValueAtTime(0.35 * this.volume, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(t);
    osc1.stop(t + 0.14);

    // Thump 2 (slightly quieter)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(65, t + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(30, t + 0.28);
    gain2.gain.setValueAtTime(0.25 * this.volume, t + 0.16);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(t + 0.16);
    osc2.stop(t + 0.3);
  }

  // 8. Aliases for match lifecycle
  playVictory() {
    this.playCheckmate(true);
  }

  playDefeat() {
    this.playCheckmate(false);
  }

  playLowTimeTick() {
    this.playHeartbeat();
  }
}

export const sound = new AudioSynthesizer();
