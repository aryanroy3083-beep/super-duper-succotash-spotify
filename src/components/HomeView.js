// Home View Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { tracks, playlists, artists } from '../data/mockData.js';
import { getGreeting } from '../utils/formatters.js';
import { icon } from '../utils/icons.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderHomeView() {
  const greeting = getGreeting();
  const likedCount = store.getLikedTracks().length;
  const isPlaying = store.isPlaying;

  // Quick 6 items for top grid
  const quickItems = [
    {
      id: 'liked-songs',
      title: 'Liked Songs',
      type: 'liked',
      cover: null,
      trackList: store.getLikedTracks()
    },
    ...playlists.slice(0, 5).map(pl => ({
      id: pl.id,
      title: pl.title,
      type: 'playlist',
      cover: pl.cover,
      trackList: store.allTracks.filter(t => pl.trackIds.includes(t.id))
    }))
  ];

  return `
    <div class="home-view-container animate-fade-in">
      <!-- Greeting Header -->
      <section class="home-greeting-section">
        <h1 class="greeting-heading">${greeting}</h1>
        
        <!-- 6 Quick Cards Grid -->
        <div class="quick-cards-grid">
          ${quickItems.map(item => {
            const isLiked = item.type === 'liked';
            const isCurrentContext = isLiked 
              ? store.activeView === 'liked' 
              : (store.activeView === 'playlist' && store.activePlaylistId === item.id);
            const isPlayingHere = isCurrentContext && isPlaying;

            return `
              <div class="quick-card group" data-action="${item.type}" data-id="${item.id}">
                <div class="quick-card-art-box">
                  ${isLiked ? `
                    <div class="quick-art-liked">
                      ${icon('heart-filled', 22, 'white-heart')}
                    </div>
                  ` : `
                    <img class="quick-art-img" src="${item.cover}" alt="${item.title}" loading="lazy" />
                  `}
                </div>
                <span class="quick-card-title">${item.title}</span>
                <button class="quick-card-play-btn ${isPlayingHere ? 'playing' : ''}" title="${isPlayingHere ? 'Pause' : 'Play'}" data-play-action="${item.type}" data-id="${item.id}">
                  ${icon(isPlayingHere ? 'pause' : 'play', 20)}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- YouTube URL Player Section (UI Requirement) -->
      <section class="home-yt-player-section">
        <div class="yt-url-player-card">
          <div class="yt-card-header">
            <div class="yt-header-title-box">
              <span class="yt-brand-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="#ff0000">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </span>
              <div>
                <h2 class="yt-card-title">Play from YouTube URL</h2>
                <p class="yt-card-subtitle">Paste any YouTube watch link, youtu.be short link, or Shorts to stream via the official player</p>
              </div>
            </div>
            <span class="yt-badge">Official IFrame API</span>
          </div>

          <div class="yt-input-row">
            <div class="yt-input-wrapper">
              <span class="yt-input-icon">${icon('youtube', 18)}</span>
              <input 
                type="text" 
                class="yt-inline-input" 
                id="homeYtUrlInput" 
                placeholder="Paste YouTube link (e.g. https://www.youtube.com/watch?v=... or youtu.be/...)"
                autocomplete="off"
              />
              <button class="yt-inline-paste-btn" id="homeYtPasteBtn" title="Paste from clipboard">Paste</button>
            </div>
            <button class="yt-inline-play-btn" id="homeYtPlayBtn">
              ${icon('play', 18)}
              <span>Play Video</span>
            </button>
          </div>

          <!-- Error Alert Banner -->
          <div class="yt-url-error-box hidden" id="homeYtErrorBox">
            <span class="error-icon">⚠️</span>
            <span class="error-text" id="homeYtErrorText"></span>
          </div>

          <!-- Loading Box -->
          <div class="yt-url-loading-box hidden" id="homeYtLoadingBox">
            <span class="spinner-ring"></span>
            <span>Fetching video details from YouTube...</span>
          </div>

          <!-- Quick Sample Pill Options -->
          <div class="yt-quick-sample-row">
            <span class="quick-sample-label">Quick samples:</span>
            <button class="home-sample-pill" data-url="https://www.youtube.com/watch?v=kPa7bsKwL-8">Lady Gaga - Die With A Smile</button>
            <button class="home-sample-pill" data-url="https://youtu.be/mRD0-GxqHVo">Glass Animals - Heat Waves</button>
            <button class="home-sample-pill" data-url="https://www.youtube.com/shorts/z4qL4kK1Jv0">Djo - End of Beginning (Shorts)</button>
          </div>
        </div>
      </section>

      <!-- Shelves Section: Made For You -->
      <section class="home-shelf-section">
        <div class="shelf-header">
          <h2 class="shelf-title">Made For You</h2>
          <button class="show-all-btn">Show all</button>
        </div>
        <div class="shelf-grid">
          ${playlists.slice(0, 5).map(pl => {
            const isCurrent = store.activeView === 'playlist' && store.activePlaylistId === pl.id && isPlaying;
            return `
              <div class="media-card group" data-action="playlist" data-id="${pl.id}">
                <div class="media-card-art-wrapper">
                  <img class="media-card-art" src="${pl.cover}" alt="${pl.title}" loading="lazy" />
                  <button class="media-card-floating-play ${isCurrent ? 'playing' : ''}" title="Play" data-play-playlist="${pl.id}">
                    ${icon(isCurrent ? 'pause' : 'play', 22)}
                  </button>
                </div>
                <div class="media-card-info">
                  <h3 class="media-card-title">${pl.title}</h3>
                  <p class="media-card-desc">${pl.description}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Shelves Section: Today's Biggest Hits -->
      <section class="home-shelf-section">
        <div class="shelf-header">
          <h2 class="shelf-title">Today's Biggest Hits</h2>
          <button class="show-all-btn" data-action="playlist" data-id="pl-all-songs">Show all (${store.allTracks.length})</button>
        </div>
        <div class="shelf-grid">
          ${store.allTracks.slice(0, 10).map(track => {
            const isPlayingThisTrack = store.currentTrack?.id === track.id && isPlaying;
            return `
              <div class="media-card group" data-action="track" data-id="${track.id}">
                <div class="media-card-art-wrapper">
                  <img class="media-card-art" src="${track.cover}" alt="${track.title}" loading="lazy" />
                  <button class="media-card-floating-play ${isPlayingThisTrack ? 'playing' : ''}" title="Play" data-play-track="${track.id}">
                    ${icon(isPlayingThisTrack ? 'pause' : 'play', 22)}
                  </button>
                </div>
                <div class="media-card-info">
                  <h3 class="media-card-title ${isPlayingThisTrack ? 'text-accent' : ''}">${track.title}</h3>
                  <p class="media-card-desc">${track.artist} • ${track.album}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Shelves Section: More from Your OneDrive Library -->
      <section class="home-shelf-section">
        <div class="shelf-header">
          <h2 class="shelf-title">Trending & Viral Gems</h2>
          <button class="show-all-btn" data-action="playlist" data-id="pl-all-songs">Show all</button>
        </div>
        <div class="shelf-grid">
          ${tracks.slice(10, 20).map(track => {
            const isPlayingThisTrack = store.currentTrack?.id === track.id && isPlaying;
            return `
              <div class="media-card group" data-action="track" data-id="${track.id}">
                <div class="media-card-art-wrapper">
                  <img class="media-card-art" src="${track.cover}" alt="${track.title}" loading="lazy" />
                  <button class="media-card-floating-play ${isPlayingThisTrack ? 'playing' : ''}" title="Play" data-play-track="${track.id}">
                    ${icon(isPlayingThisTrack ? 'pause' : 'play', 22)}
                  </button>
                </div>
                <div class="media-card-info">
                  <h3 class="media-card-title ${isPlayingThisTrack ? 'text-accent' : ''}">${track.title}</h3>
                  <p class="media-card-desc">${track.artist} • ${track.album}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Shelves Section: Popular Artists -->
      <section class="home-shelf-section">
        <div class="shelf-header">
          <h2 class="shelf-title">Popular Artists</h2>
          <button class="show-all-btn">Show all</button>
        </div>
        <div class="shelf-grid">
          ${artists.map(art => `
            <div class="media-card group artist-card" data-action="artist" data-id="${art.id}">
              <div class="media-card-art-wrapper artist-avatar-wrapper">
                <img class="media-card-art circular-art" src="${art.avatar}" alt="${art.name}" loading="lazy" />
                <button class="media-card-floating-play" title="Play ${art.name}" data-play-artist="${art.id}">
                  ${icon('play', 22)}
                </button>
              </div>
              <div class="media-card-info">
                <h3 class="media-card-title">${art.name}</h3>
                <p class="media-card-desc">Artist</p>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}

export function attachHomeEvents(container) {
  // Navigation clicks on quick cards
  container.querySelectorAll('.quick-card[data-action]').forEach(card => {
    card.onclick = (e) => {
      if (e.target.closest('[data-play-action]')) return;
      const action = card.getAttribute('data-action');
      const id = card.getAttribute('data-id');
      if (action === 'liked') {
        store.navigate('liked');
      } else {
        store.navigate('playlist', id);
      }
    };
  });

  // Quick card direct play buttons
  container.querySelectorAll('[data-play-action]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const action = btn.getAttribute('data-play-action');
      const id = btn.getAttribute('data-id');
      if (action === 'liked') {
        const liked = store.getLikedTracks();
        if (liked.length > 0) {
          store.playTrack(liked[0], liked);
        } else {
          store.showToast('No liked songs yet');
        }
      } else {
        const pl = playlists.find(p => p.id === id);
        if (pl) {
          const plTracks = tracks.filter(t => pl.trackIds.includes(t.id));
          if (plTracks.length > 0) {
            store.playTrack(plTracks[0], plTracks);
          }
        }
      }
    };
  });

  // Media card clicks
  container.querySelectorAll('.media-card[data-action]').forEach(card => {
    card.onclick = (e) => {
      if (e.target.closest('.media-card-floating-play')) return;
      const action = card.getAttribute('data-action');
      const id = card.getAttribute('data-id');
      if (action === 'playlist') {
        store.navigate('playlist', id);
      } else if (action === 'artist') {
        store.navigate('artist', id);
      } else if (action === 'track') {
        const track = tracks.find(t => t.id === id);
        if (track) store.playTrack(track, tracks);
      }
    };
  });

  // Show all button click
  container.querySelectorAll('.show-all-btn[data-action]').forEach(btn => {
    btn.onclick = () => {
      const plId = btn.getAttribute('data-id');
      store.navigate('playlist', plId);
    };
  });

  // Direct play from floating play buttons
  container.querySelectorAll('[data-play-playlist]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const plId = btn.getAttribute('data-play-playlist');
      const pl = playlists.find(p => p.id === plId);
      if (pl) {
        const plTracks = tracks.filter(t => pl.trackIds.includes(t.id));
        if (plTracks.length > 0) store.playTrack(plTracks[0], plTracks);
      }
    };
  });

  container.querySelectorAll('[data-play-track]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-play-track');
      const tr = tracks.find(t => t.id === trId);
      if (tr) store.playTrack(tr, tracks);
    };
  });

  container.querySelectorAll('[data-play-artist]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const artId = btn.getAttribute('data-play-artist');
      const artTracks = tracks.filter(t => t.artistId === artId);
      if (artTracks.length > 0) {
        store.playTrack(artTracks[0], artTracks);
      } else {
        store.navigate('artist', artId);
      }
    };
  });

  // YouTube URL Player on Home Page
  const ytInput = container.querySelector('#homeYtUrlInput');
  const ytPlayBtn = container.querySelector('#homeYtPlayBtn');
  const ytPasteBtn = container.querySelector('#homeYtPasteBtn');
  const ytErrorBox = container.querySelector('#homeYtErrorBox');
  const ytErrorText = container.querySelector('#homeYtErrorText');
  const ytLoadingBox = container.querySelector('#homeYtLoadingBox');

  const clearHomeYtError = () => {
    if (ytErrorBox) ytErrorBox.classList.add('hidden');
    if (ytErrorText) ytErrorText.textContent = '';
  };

  const showHomeYtError = (msg) => {
    if (ytErrorBox && ytErrorText) {
      ytErrorText.textContent = msg;
      ytErrorBox.classList.remove('hidden');
    }
  };

  const handleHomeYtSubmit = async () => {
    if (!ytInput) return;
    const val = ytInput.value.trim();
    clearHomeYtError();

    if (!val) {
      showHomeYtError('Please paste a YouTube URL (e.g. https://www.youtube.com/watch?v=...)');
      ytInput.focus();
      return;
    }

    if (ytLoadingBox) ytLoadingBox.classList.remove('hidden');
    if (ytPlayBtn) ytPlayBtn.disabled = true;

    const result = await store.playFromYouTubeUrl(val);

    if (ytLoadingBox) ytLoadingBox.classList.add('hidden');
    if (ytPlayBtn) ytPlayBtn.disabled = false;

    if (!result.success) {
      showHomeYtError(result.error || 'Failed to play YouTube video.');
    }
  };

  if (ytPlayBtn) {
    ytPlayBtn.onclick = handleHomeYtSubmit;
  }

  if (ytInput) {
    ytInput.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleHomeYtSubmit();
      }
    };
    ytInput.oninput = clearHomeYtError;
  }

  if (ytPasteBtn && ytInput) {
    ytPasteBtn.onclick = async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          if (text) {
            ytInput.value = text.trim();
            clearHomeYtError();
          }
        } else {
          ytInput.focus();
        }
      } catch (e) {
        ytInput.focus();
      }
    };
  }

  // Home Quick sample pills
  container.querySelectorAll('.home-sample-pill[data-url]').forEach(btn => {
    btn.onclick = () => {
      const url = btn.getAttribute('data-url');
      if (ytInput && url) {
        ytInput.value = url;
        clearHomeYtError();
        handleHomeYtSubmit();
      }
    };
  });
}

