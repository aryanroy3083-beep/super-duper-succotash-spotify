// Central State Management for AARUSYNC Web Player
import { tracks, playlists, artists } from '../data/mockData.js';
import { playerManager } from '../audio/playerManager.js';
import { deviceStorageManager } from '../audio/deviceStorageManager.js';
import { authService } from '../services/authService.js';
import { extractYouTubeVideoId, fetchYouTubeMetadata } from '../utils/youtubeUrlParser.js';

class Store {
  constructor() {
    this.subscribers = new Set();

    // 1. Separate persistence for Liked Songs (Requirement 8)
    const storedLikes = localStorage.getItem('aarusync_liked_tracks');
    this.likedTrackIds = new Set(storedLikes ? JSON.parse(storedLikes) : ['tr-1', 'tr-2', 'tr-sample']);

    // 2. Separate persistence for Custom Playlists (Requirement 8)
    const storedPlaylists = localStorage.getItem('aarusync_custom_playlists');
    this.customPlaylists = storedPlaylists ? JSON.parse(storedPlaylists) : [];

    // Master track registry (mock tracks + imported device tracks)
    this.deviceTracks = [];
    this.allTracks = [...tracks];

    // Master playlist registry
    this.allPlaylists = [...playlists, ...this.customPlaylists];

    // Navigation & View state
    this.activeView = 'home'; // 'home' | 'search' | 'playlist' | 'artist' | 'liked' | 'device'
    this.activePlaylistId = 'pl-all-songs';
    this.activeArtistId = 'art-lana';
    this.searchQuery = '';
    this.searchFilter = 'all'; // 'all' | 'music' | 'podcasts'
    this.searchSourceFilter = 'all'; // 'all' | 'local' | 'device' | 'youtube' | 'spotify'
    this.libraryFilter = 'all'; // 'all' | 'playlists' | 'artists' | 'albums'

    // History stack for < and > navigation buttons
    this.viewHistory = [{ view: 'home', id: null }];
    this.historyIndex = 0;

    // Playback & Queue State
    this.currentTrack = tracks[0];
    this.queue = [...tracks];
    this.queueIndex = 0;
    this.shuffle = false;
    this.repeatMode = 'all'; // 'off' | 'all' | 'one'
    this.isPlaying = false;
    this.playbackState = 'idle'; // 'idle' | 'loading' | 'buffering' | 'ready' | 'playing' | 'paused' | 'seeking' | 'error'
    this.playbackError = null;

    // Panel toggles
    this.lyricsOpen = false;
    this.queueOpen = false;
    this.equalizerOpen = false;
    this.providerSettingsOpen = false;
    this.storageModalOpen = false;
    this.youtubeUrlModalOpen = false;

    // Toast notifications
    this.toasts = [];

    this.setupAudioListeners();
    // Initialize backend session token asynchronously
    authService.initSession().catch(() => {});
  }

  setupAudioListeners() {
    playerManager.on('ended', () => {
      this.handleTrackEnded();
    });

    playerManager.on('playstatechange', (isPlaying) => {
      this.isPlaying = isPlaying;
      this.notify();
    });

    playerManager.on('statechange', ({ state, error }) => {
      this.playbackState = state;
      this.playbackError = error;
      this.notify();
    });

    playerManager.on('trackchange', (track) => {
      this.currentTrack = track;
      this.notify();
    });

    playerManager.on('error', (err) => {
      this.playbackError = err;
      this.playbackState = 'error';
      this.showToast(`Playback Notice: ${err.message || 'Track unavailable'}`);
      this.notify();
    });

    playerManager.on('toast', (msg) => {
      this.showToast(msg);
    });
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    this.subscribers.forEach(cb => cb(this));
  }

  // --- View Navigation ---
  navigate(view, id = null, addToHistory = true) {
    if (this.activeView === view && (id === null || id === this.activePlaylistId || id === this.activeArtistId)) {
      return;
    }

    this.activeView = view;
    if (view === 'playlist') {
      this.activePlaylistId = id || 'pl-top-hits';
    } else if (view === 'artist') {
      this.activeArtistId = id || 'art-lana';
    }

    if (addToHistory) {
      this.viewHistory = this.viewHistory.slice(0, this.historyIndex + 1);
      this.viewHistory.push({ view, id });
      this.historyIndex = this.viewHistory.length - 1;
    }

    this.notify();
  }

  canGoBack() {
    return this.historyIndex > 0;
  }

  canGoForward() {
    return this.historyIndex < this.viewHistory.length - 1;
  }

  goBack() {
    if (!this.canGoBack()) return;
    this.historyIndex--;
    const step = this.viewHistory[this.historyIndex];
    this.navigate(step.view, step.id, false);
  }

  goForward() {
    if (!this.canGoForward()) return;
    this.historyIndex++;
    const step = this.viewHistory[this.historyIndex];
    this.navigate(step.view, step.id, false);
  }

  // --- Playback Controls ---
  playTrack(track, contextTracks = null) {
    if (!track) return;

    if (contextTracks && contextTracks.length > 0) {
      this.queue = [...contextTracks];
      this.queueIndex = this.queue.findIndex(t => t.id === track.id);
      if (this.queueIndex === -1) {
        this.queue.unshift(track);
        this.queueIndex = 0;
      }
    }

    this.currentTrack = track;
    this.playbackError = null;
    playerManager.playTrack(track);
    this.notify();
  }

  togglePlay() {
    if (!this.currentTrack) {
      this.playTrack(this.allTracks[0]);
      return;
    }
    playerManager.togglePlay();
  }

  nextTrack() {
    if (this.repeatMode === 'one') {
      playerManager.seek(0);
      playerManager.play();
      return;
    }

    if (this.queue.length === 0) return;

    if (this.shuffle) {
      this.queueIndex = Math.floor(Math.random() * this.queue.length);
    } else {
      this.queueIndex = (this.queueIndex + 1) % this.queue.length;
    }

    const next = this.queue[this.queueIndex];
    this.playTrack(next);
  }

  prevTrack() {
    // If more than 3 seconds into track, restart current track
    if (playerManager.currentTime > 3) {
      playerManager.seek(0);
      return;
    }

    if (this.queue.length === 0) return;

    this.queueIndex = (this.queueIndex - 1 + this.queue.length) % this.queue.length;
    const prev = this.queue[this.queueIndex];
    this.playTrack(prev);
  }

  handleTrackEnded() {
    if (this.repeatMode === 'one') {
      playerManager.seek(0);
      playerManager.play();
    } else if (this.repeatMode === 'all' || this.queueIndex < this.queue.length - 1) {
      this.nextTrack();
    } else {
      playerManager.pause();
    }
  }

  toggleShuffle() {
    this.shuffle = !this.shuffle;
    this.showToast(this.shuffle ? 'Shuffle on' : 'Shuffle off');
    this.notify();
  }

  cycleRepeat() {
    if (this.repeatMode === 'off') {
      this.repeatMode = 'all';
      this.showToast('Repeat all');
    } else if (this.repeatMode === 'all') {
      this.repeatMode = 'one';
      this.showToast('Repeat one');
    } else {
      this.repeatMode = 'off';
      this.showToast('Repeat off');
    }
    this.notify();
  }

  // --- Likes & Playlists ---
  toggleLike(trackId) {
    const track = this.allTracks.find(t => t.id === trackId);
    if (!track) return;

    if (this.likedTrackIds.has(trackId)) {
      this.likedTrackIds.delete(trackId);
      this.showToast(`Removed from Your Liked Songs`);
    } else {
      this.likedTrackIds.add(trackId);
      this.showToast(`Added to Your Liked Songs`);
    }

    localStorage.setItem('aarusync_liked_tracks', JSON.stringify([...this.likedTrackIds]));
    this.notify();
  }

  isLiked(trackId) {
    return this.likedTrackIds.has(trackId);
  }

  getLikedTracks() {
    return this.allTracks.filter(t => this.likedTrackIds.has(t.id));
  }

  createPlaylist(name, description = '') {
    const newId = `pl-custom-${Date.now()}`;
    const newPlaylist = {
      id: newId,
      title: name || 'My Playlist #' + (this.customPlaylists.length + 1),
      description: description || 'Created by you.',
      cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
      dominantColor: '#10b981',
      creator: 'You',
      followers: '0 likes',
      trackIds: ['tr-1', 'tr-sample']
    };

    this.customPlaylists.push(newPlaylist);
    this.allPlaylists.push(newPlaylist);
    localStorage.setItem('aarusync_custom_playlists', JSON.stringify(this.customPlaylists));
    this.showToast(`Created playlist "${newPlaylist.title}"`);
    this.navigate('playlist', newId);
  }

  addToQueue(track) {
    this.queue.push(track);
    this.showToast(`Added to Queue: ${track.title}`);
    this.notify();
  }

  removeFromQueue(index) {
    if (index >= 0 && index < this.queue.length) {
      this.queue.splice(index, 1);
      if (index < this.queueIndex) {
        this.queueIndex--;
      }
      this.showToast(`Removed from Queue`);
      this.notify();
    }
  }

  clearQueue() {
    if (this.currentTrack) {
      this.queue = [this.currentTrack];
      this.queueIndex = 0;
    } else {
      this.queue = [];
      this.queueIndex = 0;
    }
    this.showToast('Queue cleared');
    this.notify();
  }

  // --- Device Local Storage Access ---
  toggleStorageAccessModal(open = null) {
    this.storageModalOpen = open !== null ? open : !this.storageModalOpen;
    this.notify();
  }

  async promptDeviceStorageAccess() {
    this.toggleStorageAccessModal(false);
    this.showToast('Opening storage picker to select music files...');

    const result = await deviceStorageManager.requestStorageAccess();
    if (result.success && result.tracks && result.tracks.length > 0) {
      this.deviceTracks = result.tracks;
      // Merge with allTracks
      this.allTracks = [...result.tracks, ...tracks];

      // Create or update dedicated Device Storage playlist
      const devicePlaylistId = 'pl-device-storage';
      const existingPlIndex = this.allPlaylists.findIndex(p => p.id === devicePlaylistId);

      const devicePlaylist = {
        id: devicePlaylistId,
        title: `Device Storage (${result.directoryName || 'Local Music'})`,
        description: `Imported directly from your device storage (${result.tracks.length} tracks). Audio files are kept locally on your device.`,
        cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        dominantColor: '#10b981',
        creator: 'Device Storage',
        followers: `${result.tracks.length} tracks`,
        trackIds: result.tracks.map(t => t.id),
        isDeviceStorage: true
      };

      if (existingPlIndex >= 0) {
        this.allPlaylists[existingPlIndex] = devicePlaylist;
      } else {
        this.allPlaylists.unshift(devicePlaylist);
      }

      this.showToast(`Imported ${result.tracks.length} songs from device storage!`);
      // Navigate to this playlist
      this.navigate('playlist', devicePlaylistId);
    } else if (result.cancelled) {
      this.showToast('Storage access prompt cancelled.');
    } else {
      this.showToast(result.message || 'No audio files found in chosen folder.');
    }
  }

  // --- Panels & Dialogs ---
  toggleLyrics() {
    this.lyricsOpen = !this.lyricsOpen;
    if (this.lyricsOpen) {
      this.queueOpen = false;
    }
    this.notify();
  }

  toggleQueue() {
    this.queueOpen = !this.queueOpen;
    if (this.queueOpen) {
      this.lyricsOpen = false;
    }
    this.notify();
  }

  toggleEqualizer() {
    this.equalizerOpen = !this.equalizerOpen;
    this.notify();
  }

  toggleProviderSettings(open = null) {
    this.providerSettingsOpen = open !== null ? open : !this.providerSettingsOpen;
    this.notify();
  }

  toggleYouTubeUrlModal(open = null) {
    this.youtubeUrlModalOpen = open !== null ? open : !this.youtubeUrlModalOpen;
    this.notify();
  }

  async playFromYouTubeUrl(inputUrl) {
    const parseResult = extractYouTubeVideoId(inputUrl);
    if (!parseResult.valid) {
      return { success: false, error: parseResult.error };
    }

    const videoId = parseResult.videoId;
    this.showToast('Fetching YouTube video metadata...');

    try {
      const meta = await fetchYouTubeMetadata(videoId);
      const ytTrack = {
        id: `yt-${videoId}`,
        youtubeId: videoId,
        title: meta.title || 'Official YouTube Video',
        artist: meta.artist || 'YouTube Creator',
        artistId: 'art-youtube',
        album: 'YouTube Music Stream',
        duration: 210,
        cover: meta.cover || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        dominantColor: '#ff0000',
        source: 'youtube',
        providerId: 'youtube',
        sourceBadge: 'YouTube',
        sourceColor: '#ff0000',
        playbackType: 'youtube_iframe',
        watchUrl: parseResult.watchUrl,
        isAuthorized: true,
        lyrics: []
      };

      // Add to allTracks if not already present
      if (!this.allTracks.some(t => t.id === ytTrack.id)) {
        this.allTracks.unshift(ytTrack);
      }

      this.playTrack(ytTrack);
      this.toggleYouTubeUrlModal(false);
      this.showToast(`Playing from YouTube: ${ytTrack.title}`);
      return { success: true, track: ytTrack };
    } catch (err) {
      return { success: false, error: 'Could not load video metadata. Please check network connection.' };
    }
  }

  setSearchQuery(q) {
    this.searchQuery = q;
    this.notify();
  }

  setSearchSourceFilter(filter) {
    this.searchSourceFilter = filter;
    this.notify();
  }

  setSearchFilter(filter) {
    this.searchFilter = filter;
    this.notify();
  }

  setLibraryFilter(filter) {
    this.libraryFilter = filter;
    this.notify();
  }

  showToast(message) {
    const id = Date.now() + Math.random();
    this.toasts.push({ id, message });
    this.notify();

    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
      this.notify();
    }, 3200);
  }
}

export const store = new Store();
