// Persistent Bottom Now-Playing Bar for AARUSYNC Web Player
import { store } from '../state/store.js';
import { playerManager } from '../audio/playerManager.js';
import { icon } from '../utils/icons.js';
import { formatTime } from '../utils/formatters.js';

export function renderPlayerBar() {
  const track = store.currentTrack;
  const isPlaying = store.isPlaying;
  const isLiked = track ? store.isLiked(track.id) : false;
  const isShuffle = store.shuffle;
  const repeatMode = store.repeatMode;
  const currentTime = playerManager.currentTime || 0;
  const duration = playerManager.duration || (track ? track.duration : 180);
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const volume = playerManager.volume;
  const isMuted = playerManager.isMuted || volume === 0;
  const activeSource = playerManager.activeSource;
  const playbackState = store.playbackState;
  const playbackError = store.playbackError;

  if (!track) {
    return `<footer class="spotify-player-bar empty-player" id="spotifyPlayerBar"></footer>`;
  }

  // Source Pill formatting
  let sourceBadgeColor = '#10b981';
  let sourceLabel = 'Local PC';
  if (activeSource === 'youtube') {
    sourceBadgeColor = '#ff0000';
    sourceLabel = 'YouTube';
  } else if (activeSource === 'device') {
    sourceBadgeColor = '#06b6d4';
    sourceLabel = 'Device Storage';
  } else if (activeSource === 'spotify') {
    sourceBadgeColor = '#1db954';
    sourceLabel = 'Spotify SDK';
  }

  // State Badge Pill
  let statePill = '';
  if (playbackState === 'loading') {
    statePill = `<span class="player-state-pill loading" title="Loading audio stream..."><span class="spinner-ring"></span> Loading...</span>`;
  } else if (playbackState === 'buffering') {
    statePill = `<span class="player-state-pill buffering" title="Buffering data..."><span class="buffering-dot"></span> Buffering</span>`;
  } else if (playbackState === 'error') {
    const msg = playbackError?.message || 'File unavailable or playback error';
    statePill = `<span class="player-state-pill error" title="${msg}">⚠️ Unavailable File</span>`;
  }

  return `
    <footer class="spotify-player-bar" id="spotifyPlayerBar">
      <!-- Mobile Top Progress Bar Line -->
      <div class="mobile-player-progress-line" id="mobileProgressLine" title="Scrub">
        <div class="mobile-progress-bar-fill" id="mobileProgressFill" style="width: ${progressPercent}%;"></div>
      </div>

      <!-- Left Column: Current Track Info & State -->
      <div class="player-left-col">
        <div class="player-track-art-box">
          <img class="player-track-art" src="${track.cover}" alt="${track.title}" id="playerTrackArt" />
        </div>
        <div class="player-track-meta">
          <div class="player-track-title-wrapper">
            <span class="player-track-title ${playbackState === 'error' ? 'text-error' : ''}" id="playerTrackTitle">${track.title}</span>
            <span class="player-source-pill" style="--badge-color: ${sourceBadgeColor};" title="Playback Source: ${sourceLabel}">
              <span class="source-dot"></span>
              ${sourceLabel}
            </span>
            ${statePill}
          </div>
          <span class="player-track-artist" id="playerTrackArtist" data-artist-id="${track.artistId || ''}">${track.artist}</span>
        </div>
        <button class="player-icon-btn like-btn ${isLiked ? 'liked' : ''}" id="playerLikeBtn" title="${isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}">
          ${icon(isLiked ? 'heart-filled' : 'heart', 18)}
        </button>
      </div>

      <!-- Center Column: Playback Controls & Progress Scrubber -->
      <div class="player-center-col">
        <div class="player-controls-row">
          <button class="player-icon-btn ${isShuffle ? 'active-green' : ''}" id="playerShuffleBtn" title="Enable shuffle (S)">
            ${icon('shuffle', 16)}
            ${isShuffle ? '<span class="control-dot"></span>' : ''}
          </button>

          <button class="player-icon-btn" id="playerPrevBtn" title="Previous (Restart if > 3s)">
            ${icon('skip-back', 18)}
          </button>

          <button class="player-main-play-btn ${isPlaying ? 'playing' : ''} ${playbackState === 'loading' ? 'is-loading' : ''}" id="playerPlayBtn" title="${isPlaying ? 'Pause' : 'Play'} (Space)">
            ${playbackState === 'loading' 
              ? `<span class="btn-spinner"></span>` 
              : icon(isPlaying ? 'pause' : 'play', 18)
            }
          </button>

          <button class="player-icon-btn" id="playerNextBtn" title="Next song">
            ${icon('skip-forward', 18)}
          </button>

          <button class="player-icon-btn ${repeatMode !== 'off' ? 'active-green' : ''}" id="playerRepeatBtn" title="Repeat mode: ${repeatMode} (R)">
            ${icon('repeat', 16)}
            ${repeatMode === 'one' ? '<span class="repeat-one-badge">1</span>' : (repeatMode === 'all' ? '<span class="control-dot"></span>' : '')}
          </button>
        </div>

        <!-- Scrubber Row -->
        <div class="player-scrub-row">
          <span class="time-text current-time" id="playerCurrentTime">${formatTime(currentTime)}</span>
          <div class="scrub-bar-track group ${playbackState === 'buffering' ? 'is-buffering' : ''}" id="playerScrubTrack" title="Seek (Left/Right Arrow)">
            <div class="scrub-bar-fill" id="playerScrubFill" style="width: ${progressPercent}%;"></div>
            <div class="scrub-bar-thumb" id="playerScrubThumb" style="left: ${progressPercent}%;"></div>
          </div>
          <span class="time-text total-time" id="playerTotalTime">${formatTime(duration)}</span>
        </div>
      </div>

      <!-- Right Column: Lyrics, Queue, Equalizer & Volume -->
      <div class="player-right-col">
        <button class="player-icon-btn yt-player-trigger-btn" id="playerYouTubeUrlBtn" title="Play from YouTube URL">
          ${icon('youtube', 18)}
        </button>

        <button class="player-icon-btn ${store.lyricsOpen ? 'active-green' : ''}" id="playerLyricsBtn" title="Lyrics (L)">
          ${icon('mic', 16)}
        </button>

        <button class="player-icon-btn ${store.queueOpen ? 'active-green' : ''}" id="playerQueueBtn" title="Queue (Q)">
          ${icon('queue', 16)}
        </button>

        <button class="player-icon-btn ${store.equalizerOpen ? 'active-green' : ''}" id="playerEqBtn" title="Audio Equalizer">
          ${icon('sliders', 16)}
        </button>

        <!-- Volume Bar -->
        <div class="player-volume-wrapper">
          <button class="player-icon-btn" id="playerMuteBtn" title="${isMuted ? 'Unmute (M)' : 'Mute (M)'}">
            ${icon(isMuted ? 'volume-muted' : 'volume', 18)}
          </button>
          <div class="volume-bar-track group" id="playerVolumeTrack" title="Volume (Up/Down Arrow)">
            <div class="volume-bar-fill" id="playerVolumeFill" style="width: ${isMuted ? 0 : volume * 100}%;"></div>
            <div class="volume-bar-thumb" id="playerVolumeThumb" style="left: ${isMuted ? 0 : volume * 100}%;"></div>
          </div>
        </div>
      </div>
    </footer>
  `;
}

export function attachPlayerEvents(container) {
  const playBtn = container.querySelector('#playerPlayBtn');
  const prevBtn = container.querySelector('#playerPrevBtn');
  const nextBtn = container.querySelector('#playerNextBtn');
  const shuffleBtn = container.querySelector('#playerShuffleBtn');
  const repeatBtn = container.querySelector('#playerRepeatBtn');
  const likeBtn = container.querySelector('#playerLikeBtn');
  const lyricsBtn = container.querySelector('#playerLyricsBtn');
  const queueBtn = container.querySelector('#playerQueueBtn');
  const eqBtn = container.querySelector('#playerEqBtn');
  const muteBtn = container.querySelector('#playerMuteBtn');
  const ytUrlBtn = container.querySelector('#playerYouTubeUrlBtn');
  const scrubTrack = container.querySelector('#playerScrubTrack');
  const volumeTrack = container.querySelector('#playerVolumeTrack');
  const trackArtist = container.querySelector('#playerTrackArtist');

  const mobProgressLine = container.querySelector('#mobileProgressLine');

  if (playBtn) {
    playBtn.onclick = () => store.togglePlay();
  }
  if (prevBtn) {
    prevBtn.onclick = () => store.prevTrack();
  }
  if (nextBtn) {
    nextBtn.onclick = () => store.nextTrack();
  }
  if (shuffleBtn) {
    shuffleBtn.onclick = () => store.toggleShuffle();
  }
  if (repeatBtn) {
    repeatBtn.onclick = () => store.cycleRepeat();
  }
  if (likeBtn && store.currentTrack) {
    likeBtn.onclick = () => store.toggleLike(store.currentTrack.id);
  }
  if (lyricsBtn) {
    lyricsBtn.onclick = () => store.toggleLyrics();
  }
  if (queueBtn) {
    queueBtn.onclick = () => store.toggleQueue();
  }
  if (eqBtn) {
    eqBtn.onclick = () => store.toggleEqualizer();
  }
  if (muteBtn) {
    muteBtn.onclick = () => playerManager.toggleMute();
  }
  if (ytUrlBtn) {
    ytUrlBtn.onclick = () => store.toggleYouTubeUrlModal(true);
  }
  if (trackArtist) {
    trackArtist.onclick = () => {
      const artId = trackArtist.getAttribute('data-artist-id');
      if (artId) store.navigate('artist', artId);
    };
  }

  // Mobile Top Progress Line Touch Seeking
  if (mobProgressLine) {
    const handleMobSeek = (e) => {
      const rect = mobProgressLine.getBoundingClientRect();
      const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      const clickX = clientX - rect.left;
      const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
      playerManager.seekPercentage(percent);
    };

    mobProgressLine.onclick = handleMobSeek;
    mobProgressLine.ontouchstart = (e) => {
      handleMobSeek(e);
    };
    mobProgressLine.ontouchmove = (e) => {
      e.preventDefault();
      handleMobSeek(e);
    };
  }

  // Scrub Bar Click & Drag with instant Range Seek
  if (scrubTrack) {
    let isDragging = false;

    const handleScrub = (e) => {
      const rect = scrubTrack.getBoundingClientRect();
      const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      const clickX = clientX - rect.left;
      const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
      playerManager.seekPercentage(percent);
    };

    scrubTrack.onmousedown = (e) => {
      isDragging = true;
      handleScrub(e);

      const onMouseMove = (moveEvent) => {
        if (isDragging) handleScrub(moveEvent);
      };

      const onMouseUp = () => {
        isDragging = false;
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    // Touch support for mobile seeking
    scrubTrack.ontouchstart = (e) => {
      handleScrub(e);
    };
    scrubTrack.ontouchmove = (e) => {
      e.preventDefault();
      handleScrub(e);
    };
  }

  // Volume Bar Click & Drag
  if (volumeTrack) {
    let isDraggingVol = false;

    const handleVolume = (e) => {
      const rect = volumeTrack.getBoundingClientRect();
      const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      const clickX = clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, clickX / rect.width));
      playerManager.setVolume(ratio);
    };

    volumeTrack.onmousedown = (e) => {
      isDraggingVol = true;
      handleVolume(e);

      const onMouseMove = (moveEvent) => {
        if (isDraggingVol) handleVolume(moveEvent);
      };

      const onMouseUp = () => {
        isDraggingVol = false;
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    volumeTrack.ontouchstart = handleVolume;
    volumeTrack.ontouchmove = (e) => {
      e.preventDefault();
      handleVolume(e);
    };
  }
}

export function updatePlayerProgress(currentTime, duration, progressPercent) {
  const curTimeEl = document.querySelector('#playerCurrentTime');
  const totTimeEl = document.querySelector('#playerTotalTime');
  const fillEl = document.querySelector('#playerScrubFill');
  const thumbEl = document.querySelector('#playerScrubThumb');
  const mobFillEl = document.querySelector('#mobileProgressFill');

  if (curTimeEl) curTimeEl.textContent = formatTime(currentTime);
  if (totTimeEl) totTimeEl.textContent = formatTime(duration);
  if (fillEl) fillEl.style.width = `${progressPercent}%`;
  if (thumbEl) thumbEl.style.left = `${progressPercent}%`;
  if (mobFillEl) mobFillEl.style.width = `${progressPercent}%`;
}
