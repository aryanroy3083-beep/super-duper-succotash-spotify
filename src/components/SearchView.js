// Unified Search View Component for AARUSYNC (Local PC + YouTube + Spotify)
import { store } from '../state/store.js';
import { providerRegistry } from '../providers/ProviderRegistry.js';
import { playerManager } from '../audio/playerManager.js';
import { browseCategories } from '../data/mockData.js';
import { icon } from '../utils/icons.js';
import { formatTime } from '../utils/formatters.js';

// Cache latest unified search state
let currentSearchQuery = null;
let currentSearchFilter = null;
let currentSearchResults = null;
let isSearching = false;
let searchError = null;

export function renderSearchView() {
  const query = (store.searchQuery || '').trim();
  const filter = store.searchSourceFilter || 'all';
  const isPlaying = playerManager.isPlaying;

  // 1. Empty query state: Show Music Source Hub & Browse Categories
  if (!query) {
    const statuses = providerRegistry.getAllStatuses();

    return `
      <div class="search-view-container animate-fade-in">
        <!-- Unified Sources Status Banner -->
        <section class="sources-hub-banner">
          <div class="sources-hub-header">
            <div>
              <h2 class="sources-hub-title">Unified Discovery Sources</h2>
              <p class="sources-hub-subtitle">Seamlessly switch between local PC files and authorized online platforms</p>
            </div>
            <button class="provider-config-btn" id="openProviderSettingsFromSearch">
              ${icon('sliders', 14)}
              <span>Configure Providers</span>
            </button>
          </div>

          <div class="sources-status-grid">
            ${statuses.map(s => `
              <div class="source-status-card">
                <div class="card-pill" style="--pill-color: ${s.color};">
                  <span class="source-dot"></span>
                  <strong>${s.badge}</strong>
                </div>
                <div class="card-status-text">${s.status.statusText}</div>
                <div class="card-attribution">${s.attribution.text}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Category Tiles -->
        <section class="browse-all-section">
          <h1 class="section-main-title">Browse all</h1>
          <div class="browse-categories-grid">
            ${browseCategories.map(cat => `
              <div class="category-tile" style="--tile-bg: ${cat.color};" data-cat-id="${cat.id}" data-cat-name="${cat.name}">
                <h3 class="category-tile-title">${cat.name}</h3>
                <img class="category-tile-img" src="${cat.img}" alt="${cat.name}" loading="lazy" />
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  // 2. Trigger search if query or filter changed
  if (currentSearchQuery !== query || currentSearchFilter !== filter) {
    currentSearchQuery = query;
    currentSearchFilter = filter;
    isSearching = true;
    searchError = null;

    providerRegistry.searchAll(query, filter)
      .then(res => {
        currentSearchResults = res;
        isSearching = false;
        store.notify();
      })
      .catch(err => {
        searchError = err.message;
        isSearching = false;
        store.notify();
      });
  }

  // Loading state
  if (isSearching && !currentSearchResults) {
    return `
      <div class="search-view-container animate-fade-in">
        ${renderFilterPills(filter, null)}
        <div class="search-loading-state">
          <div class="loading-spinner"></div>
          <p>Searching across Local PC, YouTube, and Spotify...</p>
        </div>
      </div>
    `;
  }

  const results = currentSearchResults ? currentSearchResults.results : [];
  const counts = currentSearchResults ? currentSearchResults.counts : { total: 0, local: 0, youtube: 0, spotify: 0 };
  const notices = currentSearchResults?.notices || [];
  const setupRequirements = currentSearchResults?.setupRequirements || [];
  const errors = currentSearchResults?.errors || [];

  // Empty state across selected source
  if (results.length === 0 && setupRequirements.length === 0) {
    return `
      <div class="search-view-container animate-fade-in">
        ${renderFilterPills(filter, counts)}
        <div class="search-empty-state">
          <div class="empty-state-box">
            <h2>No results found for "${query}"</h2>
            <p>We couldn't find any tracks in ${filter === 'all' ? 'any connected provider' : filter} matching your search.</p>
            ${filter !== 'all' ? `
              <button class="filter-pill active reset-filter-btn" data-search-filter="all" style="margin-top: 16px;">
                Search All Sources
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  const topResult = results[0] || null;

  return `
    <div class="search-view-container search-results-container animate-fade-in">
      <!-- Source Filter Pills -->
      ${renderFilterPills(filter, counts)}

      <!-- Provider Notices / Compliance alerts -->
      ${notices.length > 0 ? `
        <div class="provider-notices-container">
          ${notices.map(n => `
            <div class="provider-notice-badge">
              <span class="notice-badge-dot"></span>
              <span><strong>${n.name}:</strong> ${n.notice}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Setup Requirements Banner (e.g. Spotify Token Needed) -->
      ${setupRequirements.map(req => `
        <div class="provider-setup-banner">
          <div class="setup-banner-left">
            <span class="setup-icon">${icon('sliders', 20)}</span>
            <div>
              <h3 class="setup-title">${req.name} Setup Required</h3>
              <p class="setup-desc">${req.error || 'Official developer authentication token required for playback.'}</p>
              ${req.guide?.requirements ? `
                <ul class="setup-requirements-list">
                  ${req.guide.requirements.map(r => `<li>${r}</li>`).join('')}
                </ul>
              ` : ''}
            </div>
          </div>
          <button class="setup-action-btn" id="openProviderSettingsFromBanner">
            Configure ${req.name}
          </button>
        </div>
      `).join('')}

      <!-- Error notices if any -->
      ${errors.map(e => `
        <div class="provider-error-banner">
          <span><strong>${e.name} Notice:</strong> ${e.error}</span>
        </div>
      `).join('')}

      ${results.length > 0 ? `
        <!-- Top Result & Tracks Split View -->
        <div class="search-results-top-split">
          ${topResult ? `
            <div class="top-result-card-wrapper">
              <h2 class="search-section-heading">Top result</h2>
              <div class="top-result-card group" data-action="track" data-track-id="${topResult.id}">
                <img class="top-result-art" src="${topResult.cover}" alt="${topResult.title}" />
                <h3 class="top-result-title">${topResult.title}</h3>
                <div class="top-result-meta">
                  <span class="top-result-artist">${topResult.artist}</span>
                  <span class="provider-source-tag" style="--tag-color: ${topResult.sourceColor || '#10b981'};">
                    <span class="source-dot"></span>
                    ${topResult.sourceBadge || 'Track'}
                  </span>
                </div>
                <div class="top-result-action-label">
                  ${topResult.playbackAction || 'Play'}
                </div>
                <button class="top-result-floating-play ${store.currentTrack?.id === topResult.id && isPlaying ? 'playing' : ''}" title="${topResult.playbackAction}" data-play-track="${topResult.id}">
                  ${icon(store.currentTrack?.id === topResult.id && isPlaying ? 'pause' : 'play', 24)}
                </button>
              </div>
            </div>
          ` : ''}

          <!-- Matching Tracks List -->
          <div class="matching-songs-wrapper">
            <h2 class="search-section-heading">Tracks & Videos (${results.length})</h2>
            <div class="matching-songs-list">
              ${results.slice(0, 10).map((track) => {
                const isCurrent = store.currentTrack?.id === track.id;
                const isPlayingThis = isCurrent && isPlaying;
                const isLiked = store.isLiked(track.id);

                return `
                  <div class="search-track-row group ${isCurrent ? 'active-track' : ''}" data-track-id="${track.id}">
                    <div class="search-track-art-box">
                      <img class="search-track-art" src="${track.cover}" alt="${track.title}" />
                      <button class="search-track-play-btn" data-play-track="${track.id}" title="${track.playbackAction || 'Play'}">
                        ${icon(isPlayingThis ? 'pause' : 'play', 16)}
                      </button>
                    </div>

                    <div class="search-track-info">
                      <span class="search-track-title ${isCurrent ? 'text-accent' : ''}">${track.title}</span>
                      <div class="search-track-subline">
                        <span class="search-track-artist">${track.artist}</span>
                        <span class="provider-source-tag mini" style="--tag-color: ${track.sourceColor || '#10b981'};">
                          <span class="source-dot"></span>
                          ${track.sourceBadge || track.source}
                        </span>
                      </div>
                    </div>

                    <div class="search-track-action-box">
                      <span class="action-badge-pill">${track.playbackAction || 'Play'}</span>
                    </div>

                    <div class="search-track-actions">
                      <button class="like-btn ${isLiked ? 'liked' : ''}" data-like-track="${track.id}" title="${isLiked ? 'Remove from Liked' : 'Save to Liked'}">
                        ${icon(isLiked ? 'heart-filled' : 'heart', 16)}
                      </button>
                      <span class="search-track-duration">${formatTime(track.duration)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderFilterPills(activeFilter, counts) {
  const c = counts || { total: 0, local: 0, youtube: 0, spotify: 0 };

  return `
    <div class="search-source-filter-pills">
      <button class="filter-pill ${activeFilter === 'all' ? 'active' : ''}" data-source-filter="all">
        All Sources ${counts ? `(${c.total})` : ''}
      </button>
      <button class="filter-pill ${activeFilter === 'local' ? 'active' : ''}" data-source-filter="local">
        <span class="filter-dot" style="background: #10b981;"></span>
        Local PC ${counts ? `(${c.local})` : ''}
      </button>
      <button class="filter-pill ${activeFilter === 'youtube' ? 'active' : ''}" data-source-filter="youtube">
        <span class="filter-dot" style="background: #ff0000;"></span>
        YouTube Video ${counts ? `(${c.youtube})` : ''}
      </button>
      <button class="filter-pill ${activeFilter === 'spotify' ? 'active' : ''}" data-source-filter="spotify">
        <span class="filter-dot" style="background: #1db954;"></span>
        Spotify SDK ${counts ? `(${c.spotify})` : ''}
      </button>
    </div>
  `;
}

export function attachSearchEvents(container) {
  // Source Filter Clicks
  container.querySelectorAll('[data-source-filter]').forEach(btn => {
    btn.onclick = () => {
      const targetFilter = btn.getAttribute('data-source-filter');
      store.setSearchSourceFilter(targetFilter);
    };
  });

  const resetBtn = container.querySelector('.reset-filter-btn');
  if (resetBtn) {
    resetBtn.onclick = () => store.setSearchSourceFilter('all');
  }

  // Open Provider Settings Modal
  const openSettingsBtn1 = container.querySelector('#openProviderSettingsFromSearch');
  const openSettingsBtn2 = container.querySelector('#openProviderSettingsFromBanner');
  if (openSettingsBtn1) openSettingsBtn1.onclick = () => store.toggleProviderSettings(true);
  if (openSettingsBtn2) openSettingsBtn2.onclick = () => store.toggleProviderSettings(true);

  // Category tile click
  container.querySelectorAll('.category-tile').forEach(tile => {
    tile.onclick = () => {
      const catName = tile.getAttribute('data-cat-name');
      store.setSearchQuery(catName);
    };
  });

  // Track play clicks
  container.querySelectorAll('[data-play-track]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-play-track');
      const track = findTrackInCurrentResults(trId);
      if (track) {
        if (store.currentTrack?.id === track.id) {
          playerManager.togglePlay();
        } else {
          store.playTrack(track, currentSearchResults?.results || [track]);
        }
      }
    };
  });

  // Like toggle
  container.querySelectorAll('[data-like-track]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const trId = btn.getAttribute('data-like-track');
      store.toggleLike(trId);
    };
  });

  // Search track row click
  container.querySelectorAll('.search-track-row').forEach(row => {
    row.onclick = (e) => {
      if (e.target.closest('button')) return;
      const trId = row.getAttribute('data-track-id');
      const track = findTrackInCurrentResults(trId);
      if (track) {
        store.playTrack(track, currentSearchResults?.results || [track]);
      }
    };
  });

  // Top result card click
  const topCard = container.querySelector('.top-result-card');
  if (topCard) {
    topCard.onclick = (e) => {
      if (e.target.closest('button')) return;
      const trId = topCard.getAttribute('data-track-id');
      const track = findTrackInCurrentResults(trId);
      if (track) {
        store.playTrack(track, currentSearchResults?.results || [track]);
      }
    };
  }
}

function findTrackInCurrentResults(trackId) {
  if (currentSearchResults && currentSearchResults.results) {
    const found = currentSearchResults.results.find(t => t.id === trackId);
    if (found) return found;
  }
  return null;
}
