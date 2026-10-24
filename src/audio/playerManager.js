// Unified Player Manager: Orchestrates HTML5 Audio (Local Range Streaming & Device Storage) and YouTube IFrame Player
// Enforces mutual exclusivity so only one audio/video source plays at any time.
import { audioEngine } from './audioEngine.js';

class PlayerManager {
  constructor() {
    this.activeSource = 'local'; // 'local' | 'device' | 'youtube' | 'spotify'
    this.currentTrack = null;
    this.isPlaying = false;
    this.currentTime = 0;
    this.duration = 0;
    this.volume = 0.8;
    this.isMuted = false;
    this.playbackState = 'idle'; // 'idle' | 'loading' | 'buffering' | 'ready' | 'playing' | 'paused' | 'seeking' | 'error'
    this.playbackError = null;

    // YouTube Player State
    this.ytPlayer = null;
    this.isYtReady = false;
    this.ytPollInterval = null;
    this.ytDockVisible = false;
    this.ytDockMinimized = false;

    this.listeners = new Map();
    this.setupLocalAudioBridge();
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
          console.error(`PlayerManager event ${event} handler error:`, e);
        }
      });
    }
  }

  // --- Local / Device Audio Bridge ---
  setupLocalAudioBridge() {
    audioEngine.on('playstatechange', (playing) => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.isPlaying = playing;
        this.emit('playstatechange', playing);
      }
    });

    audioEngine.on('statechange', ({ state, error }) => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.playbackState = state;
        this.playbackError = error;
        this.emit('statechange', { state, error });
      }
    });

    audioEngine.on('trackchange', (track) => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.currentTrack = track;
        this.emit('trackchange', track);
      }
    });

    audioEngine.on('timeupdate', ({ currentTime, duration, progress }) => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.currentTime = currentTime;
        this.duration = duration;
        this.emit('timeupdate', { currentTime, duration, progress });
      }
    });

    audioEngine.on('ended', () => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.emit('ended');
      }
    });

    audioEngine.on('volumechange', ({ volume, isMuted }) => {
      this.volume = volume;
      this.isMuted = isMuted;
      this.emit('volumechange', { volume, isMuted });
    });

    audioEngine.on('error', (err) => {
      if (this.activeSource === 'local' || this.activeSource === 'device') {
        this.playbackError = err;
        this.playbackState = 'error';
        this.emit('error', err);
      }
    });
  }

  // --- Register YouTube Player Instance ---
  registerYouTubePlayer(ytPlayer) {
    this.ytPlayer = ytPlayer;
    this.isYtReady = true;
  }

  handleYouTubeStateChange(state) {
    // -1: UNSTARTED, 0: ENDED, 1: PLAYING, 2: PAUSED, 3: BUFFERING, 5: CUED
    if (this.activeSource !== 'youtube') return;

    if (state === 1) { // PLAYING
      this.isPlaying = true;
      this.playbackState = 'playing';
      this.playbackError = null;
      this.startYtPolling();
      this.emit('playstatechange', true);
      this.emit('statechange', { state: 'playing', error: null });
    } else if (state === 2) { // PAUSED
      this.isPlaying = false;
      this.playbackState = 'paused';
      this.stopYtPolling();
      this.emit('playstatechange', false);
      this.emit('statechange', { state: 'paused', error: null });
    } else if (state === 3) { // BUFFERING
      this.playbackState = 'buffering';
      this.emit('statechange', { state: 'buffering', error: null });
    } else if (state === 0) { // ENDED
      this.isPlaying = false;
      this.playbackState = 'idle';
      this.stopYtPolling();
      this.emit('playstatechange', false);
      this.emit('statechange', { state: 'idle', error: null });
      this.emit('ended');
    }
  }

  handleYouTubeError(code) {
    let msg = 'YouTube playback error.';
    let isEmbeddingDisabled = false;

    switch (code) {
      case 2:
        msg = 'Invalid YouTube video ID parameter.';
        break;
      case 5:
        msg = 'HTML5 player playback error occurred.';
        break;
      case 100:
        msg = 'Video not found or has been removed/made private.';
        break;
      case 101:
      case 150:
        msg = 'Embedding restricted by owner: The creator does not allow playback in embedded players.';
        isEmbeddingDisabled = true;
        break;
      default:
        msg = `YouTube player error (${code}).`;
        break;
    }

    this.playbackState = 'error';
    this.playbackError = {
      code: `YT_ERR_${code}`,
      message: msg,
      isEmbeddingDisabled,
      watchUrl: this.currentTrack?.watchUrl || (this.currentTrack?.youtubeId ? `https://www.youtube.com/watch?v=${this.currentTrack.youtubeId}` : '')
    };

    this.isPlaying = false;
    this.stopYtPolling();
    this.emit('statechange', { state: 'error', error: this.playbackError });
    this.emit('playstatechange', false);
    this.emit('error', this.playbackError);
    this.emit('yterror', this.playbackError);
  }

  startYtPolling() {
    this.stopYtPolling();
    this.ytPollInterval = setInterval(() => {
      if (this.ytPlayer && this.activeSource === 'youtube' && typeof this.ytPlayer.getCurrentTime === 'function') {
        try {
          const cur = this.ytPlayer.getCurrentTime() || 0;
          const dur = this.ytPlayer.getDuration() || (this.currentTrack ? this.currentTrack.duration : 200);
          this.currentTime = cur;
          this.duration = dur;
          const progress = dur > 0 ? (cur / dur) * 100 : 0;
          this.emit('timeupdate', { currentTime: cur, duration: dur, progress });
        } catch (e) {
          // Player might be re-buffering
        }
      }
    }, 250);
  }

  stopYtPolling() {
    if (this.ytPollInterval) {
      clearInterval(this.ytPollInterval);
      this.ytPollInterval = null;
    }
  }

  // --- Play Track Orchestration (Enforcing Mutual Exclusivity) ---
  playTrack(track) {
    if (!track) return;

    const source = track.source || (track.youtubeId ? 'youtube' : 'local');

    if (source === 'youtube') {
      // 1. Immediately pause local audio engine
      audioEngine.pause();

      this.activeSource = 'youtube';
      this.currentTrack = track;
      this.isPlaying = true;
      this.currentTime = 0;
      this.duration = track.duration || 210;
      this.playbackState = 'loading';
      this.playbackError = null;
      this.ytDockVisible = true;

      this.emit('trackchange', track);
      this.emit('sourcechange', 'youtube');
      this.emit('dockchange', { visible: true, minimized: this.ytDockMinimized });
      this.emit('statechange', { state: 'loading', error: null });

      // Load into YouTube Player
      if (this.ytPlayer && typeof this.ytPlayer.loadVideoById === 'function') {
        try {
          this.ytPlayer.loadVideoById({
            videoId: track.youtubeId,
            startSeconds: 0
          });
          this.ytPlayer.playVideo();
        } catch (err) {
          console.warn('YouTube loadVideoById notice:', err);
        }
      }
    } else if (source === 'device') {
      // Device Storage Audio (Blob URL)
      this.pauseYouTube();
      this.activeSource = 'device';
      this.currentTrack = track;
      this.playbackError = null;
      this.emit('sourcechange', 'device');

      audioEngine.loadTrack(track, true);
    } else if (source === 'spotify') {
      // Spotify Connect
      this.pauseYouTube();
      audioEngine.pause();

      this.activeSource = 'spotify';
      this.currentTrack = track;
      this.emit('trackchange', track);
      this.emit('sourcechange', 'spotify');
      this.emit('toast', 'Spotify Connect playback requires authenticated Spotify Premium device.');
    } else {
      // Default: Local PC Audio (Authorized HTTP Range Streaming)
      // 1. Immediately pause YouTube player
      this.pauseYouTube();

      this.activeSource = 'local';
      this.currentTrack = track;
      this.playbackError = null;
      this.emit('sourcechange', 'local');

      audioEngine.loadTrack(track, true);
    }
  }

  pauseYouTube() {
    this.stopYtPolling();
    if (this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
      try {
        this.ytPlayer.pauseVideo();
      } catch (e) {
        console.warn('YouTube pauseVideo notice:', e);
      }
    }
  }

  togglePlay() {
    if (this.activeSource === 'youtube') {
      if (this.isPlaying) {
        this.pauseYouTube();
        this.isPlaying = false;
        this.playbackState = 'paused';
        this.emit('playstatechange', false);
        this.emit('statechange', { state: 'paused', error: null });
      } else {
        // Enforce exclusivity: pause local audio
        audioEngine.pause();
        if (this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
          try {
            this.ytPlayer.playVideo();
            this.isPlaying = true;
            this.playbackState = 'playing';
            this.emit('playstatechange', true);
            this.emit('statechange', { state: 'playing', error: null });
            this.startYtPolling();
          } catch (e) {
            console.warn('YouTube playVideo notice:', e);
          }
        }
      }
    } else {
      // Local or Device audio
      if (audioEngine.isPlaying) {
        audioEngine.pause();
      } else {
        // Enforce exclusivity: pause YouTube
        this.pauseYouTube();
        audioEngine.play();
      }
    }
  }

  pause() {
    if (this.activeSource === 'youtube') {
      this.pauseYouTube();
      this.isPlaying = false;
      this.playbackState = 'paused';
      this.emit('playstatechange', false);
      this.emit('statechange', { state: 'paused', error: null });
    } else {
      audioEngine.pause();
    }
  }

  play() {
    if (this.activeSource === 'youtube') {
      audioEngine.pause();
      if (this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
        this.ytPlayer.playVideo();
        this.isPlaying = true;
        this.playbackState = 'playing';
        this.emit('playstatechange', true);
        this.emit('statechange', { state: 'playing', error: null });
        this.startYtPolling();
      }
    } else {
      this.pauseYouTube();
      audioEngine.play();
    }
  }

  seek(seconds) {
    if (this.activeSource === 'youtube') {
      if (this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
        try {
          this.ytPlayer.seekTo(seconds, true);
          this.currentTime = seconds;
          const dur = this.duration || 200;
          this.emit('timeupdate', {
            currentTime: seconds,
            duration: dur,
            progress: (seconds / dur) * 100
          });
        } catch (e) {
          console.warn('YouTube seekTo notice:', e);
        }
      }
    } else {
      audioEngine.seek(seconds);
    }
  }

  seekPercentage(percent) {
    const target = (percent / 100) * (this.duration || 180);
    this.seek(target);
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.volume = clamped;
    this.isMuted = clamped === 0;

    // Apply to local audio
    audioEngine.setVolume(clamped);

    // Apply to YouTube player
    if (this.ytPlayer && typeof this.ytPlayer.setVolume === 'function') {
      try {
        this.ytPlayer.setVolume(Math.round(clamped * 100));
        if (clamped === 0) {
          this.ytPlayer.mute();
        } else {
          this.ytPlayer.unMute();
        }
      } catch (e) {
        // ignore
      }
    }

    this.emit('volumechange', { volume: this.volume, isMuted: this.isMuted });
  }

  toggleMute() {
    if (this.isMuted) {
      this.setVolume(this.volume || 0.8);
    } else {
      this.setVolume(0);
    }
  }

  setDockMinimized(minimized) {
    this.ytDockMinimized = minimized;
    this.emit('dockchange', { visible: this.ytDockVisible, minimized });
  }

  closeDock() {
    this.ytDockVisible = false;
    this.pauseYouTube();
    this.emit('dockchange', { visible: false, minimized: this.ytDockMinimized });
  }
}

export const playerManager = new PlayerManager();
