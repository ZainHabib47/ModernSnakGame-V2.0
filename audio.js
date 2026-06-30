/**
 * Cyber Arcade - Audio Manager
 * Uses Web Audio API to synthesize retro SFX and background tempo pulses offline.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.isMuted = localStorage.getItem('game_muted') === 'true';
    this.pulseState = 0; // Alternates for two-tone walking bass
  }

  init() {
    if (this.ctx) return;
    
    // Create AudioContext (requires user interaction gesture)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    localStorage.setItem('game_muted', this.isMuted.toString());
    return this.isMuted;
  }

  // Helper to create and return nodes for standard oscillator-based FX
  createOscillator(type, startFreq, endFreq, duration, volume = 0.1) {
    if (this.isMuted || !this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
    
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
    }

    gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    return { osc, gainNode };
  }

  playEat() {
    this.init();
    const fx = this.createOscillator('sine', 400, 880, 0.08, 0.15);
    if (fx) {
      fx.osc.start();
      fx.osc.stop(this.ctx.currentTime + 0.08);
    }
  }

  playPowerup() {
    this.init();
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    // Dynamic arpeggio sweep
    const now = this.ctx.currentTime;
    const duration = 0.25;
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.12, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    gainNode.connect(this.ctx.destination);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(261.63, now); // C4
    osc1.frequency.setValueAtTime(329.63, now + 0.06); // E4
    osc1.frequency.setValueAtTime(392.00, now + 0.12); // G4
    osc1.frequency.setValueAtTime(523.25, now + 0.18); // C5
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(523.25, now);
    osc2.frequency.exponentialRampToValueAtTime(1046.50, now + duration);

    osc1.connect(gainNode);
    osc2.connect(gainNode);

    osc1.start(now);
    osc1.stop(now + duration);
    osc2.start(now);
    osc2.stop(now + duration);
  }

  playCrash() {
    this.init();
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const duration = 0.8;

    // Create custom White Noise Buffer
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    // Filter node to create a deep bassy explosion
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + duration);

    // Gain node for decay
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Deep sub bass oscillator for physical weight
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(90, now);
    subOsc.frequency.exponentialRampToValueAtTime(30, now + duration);
    
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.2, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Connect noise
    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    // Connect sub bass
    subOsc.connect(subGain);
    subGain.connect(this.ctx.destination);

    // Start playback
    noiseSource.start(now);
    noiseSource.stop(now + duration);
    subOsc.start(now);
    subOsc.stop(now + duration);
  }

  /**
   * Generates a rhythmic dual-tone bass beat that acts as background music.
   * Can be triggered on game ticks.
   */
  playBeat() {
    this.init();
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const duration = 0.12;
    
    // Alternate frequencies for a classic arcade heartbeat effect
    const freq = this.pulseState === 0 ? 55 : 48.99; // A1 or G1
    this.pulseState = 1 - this.pulseState;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    
    gainNode.gain.setValueAtTime(0.18, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }
}

// Global audio singleton
const audioManager = new AudioManager();
