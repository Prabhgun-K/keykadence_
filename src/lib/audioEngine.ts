// src/lib/audioEngine.ts

export type SwitchType = 'blue' | 'brown' | 'red';

class SoundEngine {
  private audioContext: AudioContext | null = null;

  public playKeySound(type: SwitchType = 'blue') {
    if (typeof window === 'undefined') return;

    try {
      if (!this.audioContext) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.audioContext = new AudioContextClass();
      }

      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();

      if (type === 'blue') osc.frequency.value = 600;
      else if (type === 'brown') osc.frequency.value = 400;
      else osc.frequency.value = 250;

      gain.gain.setValueAtTime(0.05, this.audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.audioContext.destination);

      osc.start();
      osc.stop(this.audioContext.currentTime + 0.08);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Audio synthesis skipped or blocked:', error);
      }
    }
  }
}

export const soundEngine = new SoundEngine();