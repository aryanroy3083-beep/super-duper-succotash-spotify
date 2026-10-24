// Playlist & Liked Songs Detail View Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { tracks } from '../data/mockData.js';
import { icon } from '../utils/icons.js';
import { formatTime } from '../utils/formatters.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderPlaylistView() {
  const isLikedView = store.activeView === 'liked';
  let playlist, playlistTracks, dominantColor;

  if (isLikedView) {
    playlistTracks = store.getLikedTracks();
    dominantColor = '#5038a0';
    playlist = {
      id: 'liked-songs',
      title: 'Liked Songs',
      description: 'All your saved tracks in one place.',
      cover: null,
      creator: 'You',
      followers: `${playlistTracks.length} songs`
    };
  } else {
    playlist = store.allPlaylists.find(p => p.id === store.activePlaylistId) || store.allPlaylists[0];
    playlistTracks = store.allTracks.filter(t => (playlist.trackIds || []).includes(t.id));
    dominantColor = playlist.dominantColor || '#1e40af';
  }

  const isPlaying = store.isPlaying;
  const isPlaylistActive = playlistTracks.some(t => t.id === store.currentTrack?.id);
  const isPlayingThisContext = isPlaylistActive && isPlaying;

  const totalDuration = playlistTracks.reduce((acc, t) => acc + (t.duration || 180), 0);
  const durationMins = Math.floor(totalDuration / 60);

  return `
    <div class="playlist-view-container animate-fade-in" style="--dominant-color: ${dominantColor};">
      <!-- Mobile Library Playlist Switcher -->
      <div class="mobile-library-pill-row">
        <button class="mobile-lib-pill ${isLikedView ? 'active' : ''}" data-nav-target="liked">
          ♥ Liked (${store.getLikedTracks().length})
        </button>
        ${store.allPlaylists.map(p => `
          <button class="mobile-lib-pill ${!isLikedView && store.activePlaylistId === p.id ? 'active' : ''}" data-nav-playlist="${p.id}">
            ${p.title}
          </button>
        `).join('')}
      </div>

      <!-- Dynamic Dominant Color Gradient Banner -->
      <section class="playlist-hero-banner">
        <div class="playlist-hero-art-box">
          ${isLikedView ? `
            <div class="playlist-liked-big-art">
              ${icon('heart-filled', 64, 'white-heart')}
            </div>
          ` : `
            <img class="playlist-big-cover" src="${playlist.cover}" alt="${playlist.title}" />
          `}
        </div>

        <div class="playlist-hero-details">
          <span class="playlist-type-badge">${isLikedView ? 'Playlist' : 'Public Playlist'}</span>
          <h1 class="playlist-hero-title">${playlist.title}</h1>
          <p class="playlist-hero-desc">${playlist.description || ''}</p>
          <div class="playlist-meta-row">
            <span class="playlist-creator-name">${playlist.creator}</span>
            <span class="meta-dot">•</span>
            <span class="playlist-track-count">${playlistTracks.length} songs</span>
            <span class="meta-dot">•</span>
            <span class="playlist-total-time">about ${durationMins} min</span>
          </div>
        </div>
      </section>

      <!-- Action Bar (Play, Like, More) -->
      <section class="playlist-action-bar">
        <button class="playlist-giant-play-btn ${isPlayingThisContext ? 'playing' : ''}" id="playlistMainPlayBtn" title="${isPlayingThisContext ? 'Pause' : 'Play'}">
          ${icon(isPlayingThisContext ? 'pause' : 'play', 28)}
        </button>

        ${!isLikedView ? `
          <button class="playlist-action-icon-btn" id="playlistFollowBtn" title="Save to Your Library">
            ${icon('heart', 28)}
          </button>
        ` : ''}

        <button class="playlist-action-icon-btn" id="playlistMoreBtn" title="More options">
          ${icon('more-horizontal', 24)}
        </button>
      </section>

      <!-- Tracklist Table -->
      <section class="playlist-tracks-section">
        <table class="tracks-table">
          <thead>
            <tr class="table-header-row">
              <th class="col-index">#</th>
              <th class="col-title">Title</th>
              <th class="col-album">Album</th>
              <th class="col-date">Date added</th>
              <th class="col-duration">${icon('clock', 16)}</th>
            </tr>
          </thead>
          <tbody>
            ${playlistTracks.length === 0 ? `
              <tr>
                <td colspan="5" class="empty-tracks-cell">
                  <div class="empty-state-tracks">
                    <h3>Songs you like will appear here</h3>
                    <p>Save songs by tapping the heart icon anywhere in the player.</p>
                  </div>
                </td>
              </tr>
            ` : playlistTracks.map((track, idx) => {
              const isCurrentTrack = store.currentTrack?.id === track.id;
              const isThisPlaying = isCurrentTrack && isPlaying;
              const isLiked = store.isLiked(track.id);

              return `
                <tr class="track-row group ${isCurrentTrack ? 'current-playing-row' : ''}" data-track-id="${track.id}">
                  <td class="col-index">
                    <span class="index-number ${isCurrentTrack ? 'hidden' : ''}">${idx + 1}</span>
                    ${isThisPlaying ? `
                      <div class="equalizer-indicator">${icon('equalizer', 14)}</div>
                    ` : ''}
                    <button class="row-play-btn ${isThisPlaying ? 'playing' : ''}" data-row-play="${track.id}" title="${isThisPlaying ? 'Pause' : 'Play'}">
                      ${icon(isThisPlaying ? 'pause' : 'play', 14)}
                    </button>
                  </td>

                  <td class="col-title">
                    <div class="track-title-cell">
                      <img class="track-mini-art" src="${track.cover}" alt="${track.title}" loading="lazy" />
                      <div class="track-text-meta">
                        <span class="track-name-text ${isCurrentTrack ? 'text-accent' : ''}">${track.title}</span>
                        <span class="track-artist-text" data-artist-id="${track.artistId}">${track.artist}</span>
                      </div>
                    </div>
                  </td>

                  <td class="col-album">
                    <span class="album-name-text">${track.album}</span>
                  </td>

                  <td class="col-date">
                    <span class="date-added-text">2 days ago</span>
                  </td>

                  <td class="col-duration">
                    <div class="duration-cell-content">
                      <button class="row-like-btn ${isLiked ? 'liked' : ''}" data-row-like="${track.id}" title="${isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}">
                        ${icon(isLiked ? 'heart-filled' : 'heart', 16)}
                      </button>
                      <span class="duration-text">${formatTime(track.duration)}</span>
                      <button class="row-more-btn" data-row-more="${track.id}" title="More options">
                        ${icon('more-horizontal', 16)}
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </section>
    </div>
  `;
}

export function attachPlaylistEvents(container) {
  const isLikedView = store.activeView === 'liked';
  let playlistTracks;

  if (isLikedView) {
    playlistTracks = store.getLikedTracks();
  } else {
    const pl = store.allPlaylists.find(p => p.id === store.activePlaylistId) || store.allPlaylists[0];
    playlistTracks = tracks.filter(t => (pl.trackIds || []).includes(t.id));
  }

  // Giant play button
  const mainPlayBtn = container.querySelector('#playlistMainPlayBtn');
  if (mainPlayBtn) {
    mainPlayBtn.onclick = () => {
      const isPlaylistActive = playlistTracks.some(t => t.id === store.currentTrack?.id);
      if (isPlaylistActive) {
        audioEngine.togglePlay();
      } else if (playlistTracks.length > 0) {
        store.playTrack(playlistTracks[0], playlistTracks);
      }
    };
  }

  // Row play buttons
  container.querySelectorAll('[data-row-play]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-row-play');
      const track = tracks.find(t => t.id === trId);
      if (track) {
        if (store.currentTrack?.id === track.id) {
          audioEngine.togglePlay();
        } else {
          store.playTrack(track, playlistTracks);
        }
      }
    };
  });

  // Mobile Library Switcher Pills
  container.querySelectorAll('.mobile-library-pill-row button').forEach(btn => {
    btn.onclick = () => {
      const target = btn.getAttribute('data-nav-target');
      if (target === 'liked') {
        store.navigate('liked');
      } else {
        const plId = btn.getAttribute('data-nav-playlist');
        if (plId) store.navigate('playlist', plId);
      }
    };
  });

  // Row clicks (single tap for mobile/desktop convenience)
  container.querySelectorAll('.track-row').forEach(row => {
    row.onclick = (e) => {
      if (e.target.closest('button') || e.target.closest('.track-artist-text')) return;
      const trId = row.getAttribute('data-track-id');
      const track = store.allTracks.find(t => t.id === trId) || tracks.find(t => t.id === trId);
      if (track) {
        if (store.currentTrack?.id === track.id) {
          store.togglePlay();
        } else {
          store.playTrack(track, playlistTracks);
        }
      }
    };
  });

  // Row like buttons
  container.querySelectorAll('[data-row-like]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-row-like');
      store.toggleLike(trId);
    };
  });

  // Artist click
  container.querySelectorAll('.track-artist-text[data-artist-id]').forEach(el => {
    el.onclick = (e) => {
      e.stopPropagation();
      const artId = el.getAttribute('data-artist-id');
      store.navigate('artist', artId);
    };
  });

  // Row more menu
  container.querySelectorAll('[data-row-more]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-row-more');
      const track = tracks.find(t => t.id === trId);
      if (track) {
        store.addToQueue(track);
      }
    };
  });

  const moreBtn = container.querySelector('#playlistMoreBtn');
  if (moreBtn) {
    moreBtn.onclick = () => {
      store.showToast('Playlist options: Link copied to clipboard');
    };
  }
}
