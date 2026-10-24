// Unified HTML5 Audio Engine for AARUSYNC
// Uses browser HTMLAudioElement as the core player and exposes rich playback lifecycle states.
import { authService } from '../services/authService.js';

class AudioEngine {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';

    // Web Audio API state (for EQ and Visualizer)
    this.audioCtx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.biquadBass = null;
    this.biquadTreble = null;
    this.masterGain = null;
    this.isWebAudioConnected = false;

    // Playback state
    this.currentTrack = null;
    this.isPlaying = false;
    this.duration = 0;
    this.currentTime = 0;
    this.volume = 0.8;
    this.isMuted = false;
    this.previousVolume = 0.8;

    // Lifecycle state: 'idle' | 'loading' | 'buffering' | 'ready' | 'playing' | 'paused' | 'seeking' | 'error'
    this.state = 'idle';
    this.errorDetails = null;

    this.listeners = new Map();
    this.setupAudioEventListeners();
  }

  // --- Safe Web Audio API Initialization ---
  initAudioContext() {
    if (this.audioCtx && this.isWebAudioConnected) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioContextClass();
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 64;

        this.biquadBass = this.audioCtx.createBiquadFilter();
        this.biquadBass.type = 'lowshelf';
        this.biquadBass.frequency.value = 250;
        this.biquadBass.gain.value = 0;

        this.biquadTreble = this.audioCtx.createBiquadFilter();
        this.biquadTreble.type = 'highshelf';
        this.biquadTreble.frequency.value = 3500;
        this.biquadTreble.gain.value = 0;

        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = this.volume;
      }

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }

      // Only connect MediaElementSource once to prevent InvalidStateError
      if (!this.sourceNode && this.audio) {
        try {
          this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);
          this.sourceNode.connect(this.biquadBass);
          this.biquadBass.connect(this.biquadTreble);
          this.biquadTreble.connect(this.analyser);
          this.analyser.connect(this.masterGain);
          this.masterGain.connect(this.audioCtx.destination);
          this.isWebAudioConnected = true;
        } catch (sourceErr) {
          // If media element source cannot connect (e.g. crossOrigin restriction), HTMLAudioElement plays directly
          this.isWebAudioConnected = false;
        }
      }
    } catch (e) {
      console.warn('[AudioEngine] Web Audio init note:', e);
    }
  }

  // --- HTMLAudioElement Events ---
  setupAudioEventListeners() {
    // 1. Loading started
    this.audio.addEventListener('loadstart', () => {
      this.setState('loading');
    });

    // 2. Waiting / Buffering for data
    this.audio.addEventListener('waiting', () => {
      this.setState('buffering');
    });

    // 3. Ready to play
    this.audio.addEventListener('canplay', () => {
      if (this.state === 'loading' || this.state === 'buffering') {
        this.setState(this.isPlaying ? 'playing' : 'ready');
      }
    });

    // 4. Playback started / resumed
    this.audio.addEventListener('playing', () => {
      this.isPlaying = true;
      this.setState('playing');
      this.emit('playstatechange', true);
    });

    // 5. Playback paused
    this.audio.addEventListener('pause', () => {
      // Only emit pause if not seeking or loading
      if (this.state !== 'seeking' && this.state !== 'loading') {
        this.isPlaying = false;
        this.setState('paused');
        this.emit('playstatechange', false);
      }
    });

    // 6. Seeking started
    this.audio.addEventListener('seeking', () => {
      this.setState('seeking');
    });

    // 7. Seeking completed
    this.audio.addEventListener('seeked', () => {
      this.setState(this.isPlaying ? 'playing' : 'ready');
    });

    // 8. Time update
    this.audio.addEventListener('timeupdate', () => {
      this.currentTime = this.audio.currentTime || 0;
      this.duration = this.audio.duration || (this.currentTrack ? this.currentTrack.duration : 180);
      const progress = this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0;

      this.emit('timeupdate', {
        currentTime: this.currentTime,
        duration: this.duration,
        progress
      });
    });

    // 9. Track ended
    this.audio.addEventListener('ended', () => {
      this.isPlaying = false;
      this.setState('idle');
      this.emit('playstatechange', false);
      this.emit('ended');
    });

    // 10. Playback / Network Error
    this.audio.addEventListener('error', () => {
      const mediaErr = this.audio.error;
      let errMsg = 'Unknown audio playback error';
      let code = 'UNKNOWN';

      if (mediaErr) {
        switch (mediaErr.code) {
          case 1: // MEDIA_ERR_ABORTED
            code = 'ABORTED';
            errMsg = 'Playback aborted by user';
            break;
          case 2: // MEDIA_ERR_NETWORK
            code = 'NETWORK';
            errMsg = 'Network error while streaming audio';
            break;
          case 3: // MEDIA_ERR_DECODE
            code = 'DECODE';
            errMsg = 'Audio decoding error or corrupted file';
            break;
          case 4: // MEDIA_ERR_SRC_NOT_SUPPORTED
            code = 'NOT_SUPPORTED';
            errMsg = 'Audio format not supported or file unavailable (404/403/401)';
            break;
        }
      }

      this.isPlaying = false;
      this.errorDetails = { code, message: errMsg, isUnavailable: true };
      this.setState('error');
      this.emit('playstatechange', false);
      this.emit('error', this.errorDetails);
    });
  }

  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.emit('statechange', {
        state: newState,
        error: this.errorDetails
      });
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
    return () => {
      const arr = this.listeners.get(event);
      if (arr) {
        this.listeners.set(event, arr.filter(cb => cb !== callback));
      }
    };
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(cb => {
        try {
          cb(data);
        } catch (e) {
          console.error(`AudioEngine event '${event}' callback error:`, e);
        }
      });
    }
  }

  // --- Load and Play Audio Track ---
  async loadTrack(track, autoPlay = true) {
    if (!track) return;

    this.initAudioContext();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    this.currentTrack = track;
    this.currentTime = 0;
    this.duration = track.duration || 180;
    this.errorDetails = null;

    // Resolve URL: Device storage blob URL vs authenticated backend Range stream URL
    let streamUrl = track.streamUrl || track.audioSrc;
    if (track.source === 'device' || (streamUrl && streamUrl.startsWith('blob:'))) {
      // Local device blob URL: remove crossOrigin to avoid security errors on blob origins
      this.audio.removeAttribute('crossorigin');
    } else {
      // Authenticated Local Music Backend URL
      this.audio.crossOrigin = 'anonymous';
      streamUrl = await authService.buildStreamUrl(streamUrl || track.id);
    }

    this.audio.src = streamUrl;
    this.setState('loading');
    this.emit('trackchange', track);

    this.audio.load();

    if (autoPlay) {
      this.play();
    }
  }

  play() {
    this.initAudioContext();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const playPromise = this.audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          this.isPlaying = true;
          this.setState('playing');
          this.emit('playstatechange', true);
        })
        .catch(err => {
          if (err.name === 'NotAllowedError') {
            console.warn('[AudioEngine] Autoplay was prevented by browser policy until user interacts.');
            this.setState('paused');
          } else {
            console.warn('[AudioEngine] Audio play error:', err);
            this.errorDetails = { code: 'PLAY_ERROR', message: err.message || 'Playback blocked' };
            this.setState('error');
            this.emit('error', this.errorDetails);
          }
        });
    }
  }

  pause() {
    this.audio.pause();
    this.isPlaying = false;
    this.setState('paused');
    this.emit('playstatechange', false);
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  seek(seconds) {
    const clamped = Math.max(0, Math.min(seconds, this.duration || 180));
    this.currentTime = clamped;
    this.audio.currentTime = clamped;
    this.emit('timeupdate', {
      currentTime: this.currentTime,
      duration: this.duration,
      progress: this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0
    });
  }

  seekPercentage(percent) {
    const target = (percent / 100) * (this.duration || 180);
    this.seek(target);
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, val));
    this.volume = clamped;
    this.audio.volume = clamped;
    if (this.masterGain) {
      this.masterGain.gain.value = clamped;
    }
    this.isMuted = clamped === 0;
    this.emit('volumechange', { volume: this.volume, isMuted: this.isMuted });
  }

  toggleMute() {
    if (this.isMuted || this.volume === 0) {
      this.setVolume(this.previousVolume || 0.8);
      this.isMuted = false;
    } else {
      this.previousVolume = this.volume;
      this.setVolume(0);
      this.isMuted = true;
    }
  }

  setEqualizerPreset(presetName) {
    if (!this.biquadBass || !this.biquadTreble) return;
    switch (presetName) {
      case 'bass-boost':
        this.biquadBass.gain.value = 8;
        this.biquadTreble.gain.value = -1;
        break;
      case 'vocal':
        this.biquadBass.gain.value = -3;
        this.biquadTreble.gain.value = 5;
        break;
      case 'electronic':
        this.biquadBass.gain.value = 6;
        this.biquadTreble.gain.value = 4;
        break;
      case 'treble':
        this.biquadBass.gain.value = -4;
        this.biquadTreble.gain.value = 7;
        break;
      case 'flat':
      default:
        this.biquadBass.gain.value = 0;
        this.biquadTreble.gain.value = 0;
        break;
    }
    this.emit('presetchange', presetName);
  }

  getFrequencyData() {
    if (this.analyser && this.isWebAudioConnected) {
      const data = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(data);
      return data;
    }
    if (this.isPlaying) {
      return [
        Math.floor(80 + Math.random() * 140),
        Math.floor(110 + Math.random() * 120),
        Math.floor(60 + Math.random() * 160),
        Math.floor(90 + Math.random() * 110)
      ];
    }
    return [10, 10, 10, 10];
  }
}

export const audioEngine = new AudioEngine();
