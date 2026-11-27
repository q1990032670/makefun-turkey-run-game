// Every sound in Gobble Dash is synthesised with the Web Audio API — no audio
// files, nothing fetched. Each effect is a short envelope over an oscillator
// (or filtered noise for the thud), so the game stays silent until the first
// player gesture, as browsers require.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  // Browsers only let audio start after a gesture; call from the first input.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    } catch (error) {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  noise({ duration, volume, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(start);
  }

  // The turkey's own voice: three quick descending gobbles.
  gobble() {
    this.tone({ frequency: 340, endFrequency: 170, duration: 0.09, type: 'square', volume: 0.12 });
    this.tone({ frequency: 300, endFrequency: 150, duration: 0.09, type: 'square', volume: 0.12, delay: 0.1 });
    this.tone({ frequency: 260, endFrequency: 130, duration: 0.14, type: 'square', volume: 0.12, delay: 0.2 });
  }

  jump() {
    this.tone({ frequency: 280, endFrequency: 620, duration: 0.16, type: 'sine', volume: 0.16 });
  }

  dash() {
    this.noise({ duration: 0.18, volume: 0.14 });
    this.tone({ frequency: 500, endFrequency: 900, duration: 0.14, type: 'sawtooth', volume: 0.05 });
  }

  corn() {
    this.tone({ frequency: 880, duration: 0.08, type: 'sine', volume: 0.14 });
    this.tone({ frequency: 1318, duration: 0.12, type: 'sine', volume: 0.14, delay: 0.07 });
  }

  goldenCorn() {
    this.tone({ frequency: 880, duration: 0.09, type: 'sine', volume: 0.14 });
    this.tone({ frequency: 1108, duration: 0.09, type: 'sine', volume: 0.14, delay: 0.08 });
    this.tone({ frequency: 1318, duration: 0.16, type: 'sine', volume: 0.14, delay: 0.16 });
  }

  thud() {
    this.noise({ duration: 0.22, volume: 0.3 });
    this.tone({ frequency: 140, endFrequency: 55, duration: 0.22, type: 'sine', volume: 0.25 });
  }

  spotted() {
    this.tone({ frequency: 196, endFrequency: 392, duration: 0.2, type: 'sawtooth', volume: 0.1 });
    this.tone({ frequency: 196, endFrequency: 392, duration: 0.2, type: 'sawtooth', volume: 0.1, delay: 0.22 });
  }

  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.18, delay: i * 0.26 });
    });
  }

  escaped() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.16, delay: i * 0.13 });
    });
  }

  click() {
    this.tone({ frequency: 700, duration: 0.05, type: 'sine', volume: 0.1 });
  }
}
