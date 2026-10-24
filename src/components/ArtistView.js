// Artist Profile View Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { artists, tracks, playlists } from '../data/mockData.js';
import { icon } from '../utils/icons.js';
import { formatTime } from '../utils/formatters.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderArtistView() {
  const artist = artists.find(a => a.id === store.activeArtistId) || artists[0];
  const artistTracks = store.allTracks.filter(t => t.artistId === artist.id);
  const isPlaying = store.isPlaying;
  const isArtistActive = artistTracks.some(t => t.id === store.currentTrack?.id);
  const isPlayingThisContext = isArtistActive && isPlaying;

  return `
    <div class="artist-view-container animate-fade-in">
      <!-- Massive Hero Banner with Verified Badge -->
      <section class="artist-hero-banner" style="background-image: linear-gradient(rgba(0,0,0,0.1), rgba(18,18,18,1)), url('${artist.banner}');">
        <div class="artist-banner-content">
          <div class="verified-badge-row">
            ${icon('verified', 24)}
            <span class="verified-text">Verified Artist</span>
          </div>
          <h1 class="artist-hero-name">${artist.name}</h1>
          <p class="artist-monthly-listeners">${artist.monthlyListeners} monthly listeners</p>
        </div>
      </section>

      <!-- Action Bar -->
      <section class="artist-action-bar">
        <button class="playlist-giant-play-btn ${isPlayingThisContext ? 'playing' : ''}" id="artistMainPlayBtn" title="${isPlayingThisContext ? 'Pause' : 'Play'}">
          ${icon(isPlayingThisContext ? 'pause' : 'play', 28)}
        </button>

        <button class="artist-follow-btn" id="artistFollowBtn">
          Follow
        </button>

        <button class="playlist-action-icon-btn" id="artistMoreBtn" title="More options">
          ${icon('more-horizontal', 24)}
        </button>
      </section>

      <!-- Popular Tracks Section -->
      <section class="artist-section">
        <h2 class="artist-section-title">Popular</h2>
        <table class="tracks-table artist-popular-table">
          <tbody>
            ${artistTracks.map((track, idx) => {
              const isCurrent = store.currentTrack?.id === track.id;
              const isThisPlaying = isCurrent && isPlaying;
              const isLiked = store.isLiked(track.id);

              return `
                <tr class="track-row group ${isCurrent ? 'current-playing-row' : ''}" data-track-id="${track.id}">
                  <td class="col-index">
                    <span class="index-number ${isCurrent ? 'hidden' : ''}">${idx + 1}</span>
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
                        <span class="track-name-text ${isCurrent ? 'text-accent' : ''}">${track.title}</span>
                      </div>
                    </div>
                  </td>

                  <td class="col-playcount">
                    <span class="track-playcount-text">${track.playCount}</span>
                  </td>

                  <td class="col-duration">
                    <div class="duration-cell-content">
                      <button class="row-like-btn ${isLiked ? 'liked' : ''}" data-row-like="${track.id}" title="${isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}">
                        ${icon(isLiked ? 'heart-filled' : 'heart', 16)}
                      </button>
                      <span class="duration-text">${formatTime(track.duration)}</span>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </section>

      <!-- Discography / Featured In -->
      <section class="artist-section">
        <h2 class="artist-section-title">Discography</h2>
        <div class="shelf-grid">
          ${playlists.slice(0, 4).map(pl => `
            <div class="media-card group" data-action="playlist" data-id="${pl.id}">
              <div class="media-card-art-wrapper">
                <img class="media-card-art" src="${pl.cover}" alt="${pl.title}" loading="lazy" />
                <button class="media-card-floating-play" title="Play ${pl.title}" data-play-playlist="${pl.id}">
                  ${icon('play', 22)}
                </button>
              </div>
              <div class="media-card-info">
                <h3 class="media-card-title">${pl.title}</h3>
                <p class="media-card-desc">2026 • Album</p>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}

export function attachArtistEvents(container) {
  const artist = artists.find(a => a.id === store.activeArtistId) || artists[0];
  const artistTracks = tracks.filter(t => t.artistId === artist.id);

  const mainPlayBtn = container.querySelector('#artistMainPlayBtn');
  if (mainPlayBtn) {
    mainPlayBtn.onclick = () => {
      if (artistTracks.length > 0) {
        const isCurrentActive = artistTracks.some(t => t.id === store.currentTrack?.id);
        if (isCurrentActive) {
          audioEngine.togglePlay();
        } else {
          store.playTrack(artistTracks[0], artistTracks);
        }
      }
    };
  }

  const followBtn = container.querySelector('#artistFollowBtn');
  if (followBtn) {
    let following = false;
    followBtn.onclick = () => {
      following = !following;
      followBtn.textContent = following ? 'Following' : 'Follow';
      followBtn.classList.toggle('active', following);
      store.showToast(following ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);
    };
  }

  container.querySelectorAll('[data-row-play]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-row-play');
      const track = tracks.find(t => t.id === trId);
      if (track) {
        if (store.currentTrack?.id === track.id) {
          audioEngine.togglePlay();
        } else {
          store.playTrack(track, artistTracks);
        }
      }
    };
  });

  container.querySelectorAll('[data-row-like]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-row-like');
      store.toggleLike(trId);
    };
  });

  // Track row single-tap click
  container.querySelectorAll('.track-row').forEach(row => {
    row.onclick = (e) => {
      if (e.target.closest('button')) return;
      const trId = row.getAttribute('data-track-id');
      const track = store.allTracks.find(t => t.id === trId) || tracks.find(t => t.id === trId);
      if (track) {
        if (store.currentTrack?.id === track.id) {
          store.togglePlay();
        } else {
          store.playTrack(track, artistTracks);
        }
      }
    };
  });

  container.querySelectorAll('[data-action="playlist"]').forEach(card => {
    card.onclick = () => {
      const plId = card.getAttribute('data-id');
      store.navigate('playlist', plId);
    };
  });
}
