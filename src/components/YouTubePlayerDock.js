// Official YouTube IFrame Player Dock Component
// Adheres strictly to YouTube Developer Terms: Video remains visible with official branding and attribution
import { playerManager } from '../audio/playerManager.js';
import { icon } from '../utils/icons.js';

let isScriptLoaded = false;
let isDockMounted = false;
let ytInstance = null;
let currentVideoId = 'kPa7bsKwL-8'; // Default initial video

function loadYouTubeIframeApi() {
  if (isScriptLoaded || window.YT) return Promise.resolve();

  return new Promise((resolve) => {
    isScriptLoaded = true;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

    window.onYouTubeIframeAPIReady = () => {
      resolve();
    };
  });
}

export function initYouTubeDock() {
  if (isDockMounted) return;

  // Create persistent dock container outside of reactive re-rendering DOM tree
  let dockWrapper = document.getElementById('youtubeDockPersistentWrapper');
  if (!dockWrapper) {
    dockWrapper = document.createElement('aside');
    dockWrapper.id = 'youtubeDockPersistentWrapper';
    dockWrapper.className = 'youtube-player-dock hidden';
    dockWrapper.setAttribute('aria-label', 'Official YouTube Video Player');
    document.body.appendChild(dockWrapper);
  }

  isDockMounted = true;
  renderDockContents(dockWrapper);
  setupDockEvents(dockWrapper);

  loadYouTubeIframeApi().then(() => {
    initIframePlayer();
  });

  // Listen to PlayerManager dock state changes
  playerManager.on('dockchange', ({ visible, minimized }) => {
    if (!dockWrapper) return;
    if (visible) {
      dockWrapper.classList.remove('hidden');
      if (minimized) {
        dockWrapper.classList.add('minimized');
      } else {
        dockWrapper.classList.remove('minimized');
      }
    } else {
      dockWrapper.classList.add('hidden');
    }
  });

  playerManager.on('trackchange', (track) => {
    hideDockError();
    if (track && track.youtubeId && track.youtubeId !== currentVideoId) {
      currentVideoId = track.youtubeId;
      updateDockMeta(track);
    }
  });

  playerManager.on('yterror', (err) => {
    showDockError(err);
  });
}

function renderDockContents(wrapper) {
  const currentTrack = playerManager.currentTrack;
  const title = currentTrack ? currentTrack.title : 'Official Music Video';
  const artist = currentTrack ? currentTrack.artist : 'YouTube Music';
  const watchUrl = currentTrack?.watchUrl || `https://www.youtube.com/watch?v=${currentVideoId}`;

  wrapper.innerHTML = `
    <!-- Dock Header -->
    <div class="dock-header">
      <div class="dock-header-left">
        <span class="yt-brand-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#ff0000">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        </span>
        <div class="dock-title-info">
          <span class="dock-title" id="dockVideoTitle">${title}</span>
          <span class="dock-artist" id="dockVideoArtist">${artist}</span>
        </div>
      </div>
      <div class="dock-actions">
        <a href="${watchUrl}" target="_blank" rel="noopener noreferrer" class="dock-btn yt-link" title="Watch on YouTube" id="dockWatchLink">
          ${icon('share', 14)}
        </a>
        <button class="dock-btn" id="dockMinimizeBtn" title="Minimize/Expand">
          ${icon('chevron-down', 14)}
        </button>
        <button class="dock-btn close-btn" id="dockCloseBtn" title="Close Video">
          ${icon('close', 14)}
        </button>
      </div>
    </div>

    <!-- Official Visible YouTube Player Frame -->
    <div class="dock-video-viewport" id="dockVideoViewport">
      <div id="ytPlayerTarget"></div>
      
      <!-- Error & Restriction Overlay -->
      <div class="dock-error-overlay hidden" id="dockErrorOverlay">
        <div class="dock-error-content">
          <span class="dock-error-icon">⚠️</span>
          <h4 class="dock-error-title" id="dockErrorTitle">Playback Restricted</h4>
          <p class="dock-error-desc" id="dockErrorDesc">This video cannot be played in the embedded player.</p>
          <a href="${watchUrl}" target="_blank" rel="noopener noreferrer" class="dock-error-btn" id="dockErrorWatchBtn">
            Watch directly on YouTube
          </a>
        </div>
      </div>
    </div>

    <!-- Dock Footer Notice -->
    <div class="dock-footer-attribution">
      <span>Official Video Streaming via YouTube IFrame API</span>
    </div>
  `;
}

function updateDockMeta(track) {
  const titleEl = document.getElementById('dockVideoTitle');
  const artistEl = document.getElementById('dockVideoArtist');
  const linkEl = document.getElementById('dockWatchLink');
  const errorWatchBtn = document.getElementById('dockErrorWatchBtn');
  const watchUrl = track.watchUrl || `https://www.youtube.com/watch?v=${track.youtubeId}`;

  if (titleEl) titleEl.textContent = track.title;
  if (artistEl) artistEl.textContent = track.artist;
  if (linkEl) linkEl.href = watchUrl;
  if (errorWatchBtn) errorWatchBtn.href = watchUrl;
}

function showDockError(err) {
  const overlay = document.getElementById('dockErrorOverlay');
  const titleEl = document.getElementById('dockErrorTitle');
  const descEl = document.getElementById('dockErrorDesc');
  const watchBtn = document.getElementById('dockErrorWatchBtn');

  if (overlay) {
    overlay.classList.remove('hidden');
    if (titleEl) titleEl.textContent = err.isEmbeddingDisabled ? 'Embedding Restricted' : 'Playback Unavailable';
    if (descEl) descEl.textContent = err.message || 'This video cannot be played inside the embedded player.';
    if (watchBtn && err.watchUrl) watchBtn.href = err.watchUrl;
  }
}

function hideDockError() {
  const overlay = document.getElementById('dockErrorOverlay');
  if (overlay) {
    overlay.classList.add('hidden');
  }
}

function initIframePlayer() {
  if (!window.YT || !window.YT.Player) {
    setTimeout(initIframePlayer, 200);
    return;
  }

  try {
    ytInstance = new window.YT.Player('ytPlayerTarget', {
      height: '190',
      width: '340',
      videoId: currentVideoId,
      playerVars: {
        autoplay: 0,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        enablejsapi: 1,
        origin: window.location.origin
      },
      events: {
        onReady: (event) => {
          playerManager.registerYouTubePlayer(event.target);
        },
        onStateChange: (event) => {
          playerManager.handleYouTubeStateChange(event.data);
        },
        onError: (event) => {
          playerManager.handleYouTubeError(event.data);
        }
      }
    });
  } catch (err) {
    console.error('Failed to instantiate YouTube player:', err);
  }
}

function setupDockEvents(wrapper) {
  const minBtn = wrapper.querySelector('#dockMinimizeBtn');
  const closeBtn = wrapper.querySelector('#dockCloseBtn');

  if (minBtn) {
    minBtn.onclick = () => {
      const isMin = wrapper.classList.contains('minimized');
      if (isMin) {
        wrapper.classList.remove('minimized');
        playerManager.setDockMinimized(false);
      } else {
        wrapper.classList.add('minimized');
        playerManager.setDockMinimized(true);
      }
    };
  }

  if (closeBtn) {
    closeBtn.onclick = () => {
      playerManager.closeDock();
    };
  }
}
