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
    this.lastKeyWarnAt = 0;
    this.lastAnomalyWarnAt = 0;
    this.lastExamStartAt = 0;
    this.minIntervalMs = 2500;
    this.voices = [];
    this.isUnlocked = false;
    this._hasAnnouncedLock = false;
    this._pendingSpeech = null;
    this._retryTimer = null;

    if (this.synth) {
      this.loadVoices();
      const onVoices = () => {
        this.loadVoices();
        if (this._pendingSpeech && !this.synth.speaking && !this.synth.pending) {
          const pending = this._pendingSpeech;
          this._pendingSpeech = null;
          this.speak(pending.text, true, pending.chimeFreq);
        }
      };
      if (typeof this.synth.addEventListener === 'function') {
        this.synth.addEventListener('voiceschanged', onVoices);
      } else {
        this.synth.onvoiceschanged = onVoices;
      }
    }
    if (typeof document !== 'undefined') {
      const autoUnlock = () => {
        this.unlockAudio();
        if (this._pendingSpeech && this.synth && !this.synth.speaking && !this.synth.pending) {
          const pending = this._pendingSpeech;
          this._pendingSpeech = null;
          this.speak(pending.text, true, pending.chimeFreq);
        }
        document.removeEventListener('pointerdown', autoUnlock, true);
        document.removeEventListener('keydown', autoUnlock, true);
      };
      document.addEventListener('pointerdown', autoUnlock, { capture: true, once: true });
      document.addEventListener('keydown', autoUnlock, { capture: true, once: true });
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
    // Voice announcements are restricted to exam start, window/focus, key/anomaly warnings, lock events, and room broadcasts
    const isAllowedSpeech = (
      lower.includes('switch') || lower.includes('screen') || lower.includes('window')
      || lower.includes('fullscreen') || lower.includes('lock') || lower.includes('attention')
      || lower.includes('announcement') || lower.includes('warning') || lower.includes('broadcast')
      || lower.includes('tab') || lower.includes('exam started') || lower.includes('restricted')
      || lower.includes('functional key') || lower.includes('anomaly')
    );
    if (!isAllowedSpeech) return;

    const now = Date.now();
    if (!priority && now - this.lastSpokenAt < this.minIntervalMs) {
      return;
    }

    // Play attention chime only when announcement passes throttle check
    this.playChime(chimeFreq, 0.22, 'triangle');

    if (!this.synth) return;

    try {
      if (typeof this.synth.resume === 'function') this.synth.resume();
      const wasBusy = Boolean(this.synth.speaking || this.synth.pending);
      if (wasBusy) {
        this.synth.cancel();
      }
      if (this._retryTimer) {
        clearTimeout(this._retryTimer);
        this._retryTimer = null;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';
      this.currentUtterance = utterance;
      if (typeof window !== 'undefined') {
        window.__uaiCurrentUtterance = utterance;
      }
      let started = false;
      const clearRefs = () => {
        if (this.currentUtterance === utterance) this.currentUtterance = null;
        if (typeof window !== 'undefined' && window.__uaiCurrentUtterance === utterance) {
          window.__uaiCurrentUtterance = null;
        }
      };
      utterance.onstart = () => {
        started = true;
        this._pendingSpeech = null;
      };
      utterance.onend = () => {
        this._pendingSpeech = null;
        clearRefs();
      };
      utterance.onerror = (ev) => {
        clearRefs();
        const err = ev?.error || '';
        if (!started && (err === 'not-allowed' || err === 'interrupted')) {
          this._pendingSpeech = { text, chimeFreq };
        }
      };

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
      const dispatchSpeak = () => {
        try {
          if (this.currentUtterance === utterance) {
            this.synth.speak(utterance);
            if (typeof this.synth.resume === 'function') this.synth.resume();
          }
        } catch { /* ignore */ }
      };
      if (wasBusy) {
        setTimeout(dispatchSpeak, 60);
      } else {
        dispatchSpeak();
      }
      // Retry once if browser was busy switching fullscreen / loading voices and never started speaking
      this._retryTimer = setTimeout(() => {
        this._retryTimer = null;
        if (!started && this.currentUtterance === utterance && this.synth && !this.synth.speaking) {
          try {
            if (typeof this.synth.resume === 'function') this.synth.resume();
            this.synth.speak(utterance);
          } catch { /* ignore */ }
        }
      }, 650);
    } catch (e) {
      console.warn('Voice announcement error:', e);
    }
  }

  announceExamStart(_examTitle) {
    const now = Date.now();
    if (now - this.lastExamStartAt < 5000) return;
    this.lastExamStartAt = now;
    this.speak('Exam started. Please remain in fullscreen and begin your examination.', true, 660);
  }

  announceRestrictedKeyWarning(kind = 'restricted') {
    const now = Date.now();
    if (now - this.lastKeyWarnAt < 8000) return;
    this.lastKeyWarnAt = now;
    if (kind === 'function') {
      this.speak('Please do not click restricted keys. You are clicking functional keys which are restricted during the exam.', true, 780);
    } else {
      this.speak('Please do not click restricted keys. Keyboard shortcuts are restricted during the exam.', true, 780);
    }
  }

  announceAnomalyEscalation(points, maxPoints = null) {
    const now = Date.now();
    if (now - this.lastAnomalyWarnAt < 6000) return;
    this.lastAnomalyWarnAt = now;
    const cap = maxPoints ? ` out of ${maxPoints}` : '';
    this.speak(`Warning: Your anomaly score has reached ${points}${cap}. Please do not click restricted keys or switch windows.`, true, 720);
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
