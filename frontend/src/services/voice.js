/**
 * EXAMPROCTOR v6.0 CLOUD — SPEECH SYNTHESIS & AUDIBLE ALERT ANNOUNCER
 * Speaks high-priority audible room warnings for invigilators and candidates,
 * with Web Audio API chime fallback and Chrome autoplay unlock handlers.
 */

class VoiceAnnouncer {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.audioCtx = null;
    this.lastSpokenAt = 0;
    this.minIntervalMs = 2500;
    this.voices = [];
    this.isUnlocked = false;
    this._hasAnnouncedLock = false;

    if (this.synth) {
      this.loadVoices();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.loadVoices();
        };
      }
    }
  }

  loadVoices() {
    if (!this.synth) return;
    try {
      this.voices = this.synth.getVoices() || [];
    } catch {
      this.voices = [];
    }
  }

  /**
   * Must be called during a user gesture (e.g., clicking "Enter Examination")
   * to unlock browser autoplay restrictions in Chrome / Edge.
   */
  unlockAudio() {
    try {
      if (!this.audioCtx && typeof window !== 'undefined') {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (this.synth) {
        this.synth.resume();
      }
      this.isUnlocked = true;
    } catch (e) {
      console.warn('Audio unlock warning:', e);
    }
  }

  /**
   * Play an audible oscillator chime via Web Audio API.
   */
  playChime(frequency = 520, duration = 0.25, type = 'sine') {
    try {
      // Do not attempt chime playback or AudioContext initialization before user unlock
      if (!this.isUnlocked) return;
      if (!this.audioCtx && typeof window !== 'undefined') {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().then(() => {
          this._renderTone(frequency, duration, type);
        }).catch(() => {});
        return;
      }
      this._renderTone(frequency, duration, type);
    } catch (e) {
      console.warn('Chime playback error:', e);
    }
  }

  _renderTone(frequency, duration, type) {
    if (!this.audioCtx || this.audioCtx.state !== 'running') return;
    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch {
      // Ignore oscillator playback issues
    }
  }

  speak(text, priority = false, chimeFreq = 580) {
    if (!text || !String(text).trim()) return;
    const lower = String(text).toLowerCase();
    // Voice announcements are strictly restricted to screen / window switching, lock events, and critical room broadcasts
    const isAllowedSpeech = lower.includes('switch') || lower.includes('screen') || lower.includes('window') || lower.includes('fullscreen') || lower.includes('lock') || lower.includes('attention') || lower.includes('announcement') || lower.includes('warning') || lower.includes('broadcast') || lower.includes('tab');
    if (!isAllowedSpeech) return;

    const now = Date.now();
    if (!priority && now - this.lastSpokenAt < this.minIntervalMs) {
      return;
    }

    // Play attention chime only when announcement passes throttle check
    this.playChime(chimeFreq, 0.22, 'triangle');

    if (!this.synth) return;

    try {
      this.synth.resume();
      const wasBusy = Boolean(this.synth.speaking || this.synth.pending);
      if (wasBusy) {
        this.synth.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      this.currentUtterance = utterance;
      utterance.onend = () => { if (this.currentUtterance === utterance) this.currentUtterance = null; };
      utterance.onerror = () => { if (this.currentUtterance === utterance) this.currentUtterance = null; };

      if (this.voices.length === 0) {
        this.loadVoices();
      }

      const engVoice = this.voices.find(v =>
        v.lang.startsWith('en') &&
        (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('David') || v.name.includes('Zira') || v.name.includes('Samantha'))
      ) || this.voices.find(v => v.lang.startsWith('en'));

      if (engVoice) {
        utterance.voice = engVoice;
      }

      this.lastSpokenAt = now;
      if (wasBusy) {
        setTimeout(() => {
          try {
            if (this.currentUtterance === utterance) this.synth.speak(utterance);
          } catch { /* ignore */ }
        }, 50);
      } else {
        this.synth.speak(utterance);
      }
    } catch (e) {
      console.warn('Voice announcement error:', e);
    }
  }

  announceExamStart(_examTitle) {
    // Subtle start chime instead of loud speech in quiet exam room
    this.playChime(660, 0.3, 'sine');
  }

  announceFullscreenExit() {
    this.playChime(880, 0.25, 'triangle');
  }

  announceTabSwitch() {
    this.playChime(880, 0.25, 'triangle');
  }

  announcePasteBlocked() {
    this.playChime(740, 0.2, 'triangle');
  }

  announceTenMinutesLeft() {
    // Kept visual-only per announcement policy
  }

  announceQuarantineLock() {
    this.speak('Your examination workstation is locked. Please contact the invigilator.', true, 440);
  }
}

export const voiceAnnouncer = new VoiceAnnouncer();
