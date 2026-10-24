// Sidebar Component for AARUSYNC Web Player Replica
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';

export function renderSidebar() {
  const isHome = store.activeView === 'home';
  const isSearch = store.activeView === 'search';
  const isLiked = store.activeView === 'liked';
  const isDevice = store.activeView === 'playlist' && store.activePlaylistId === 'pl-device-storage';
  const activePlaylistId = store.activePlaylistId;
  const likedCount = store.getLikedTracks().length;

  const filteredPlaylists = store.allPlaylists.filter(pl => {
    if (store.libraryFilter === 'playlists') return true;
    if (store.libraryFilter === 'artists' || store.libraryFilter === 'albums') return false;
    return true;
  });

  return `
    <aside class="spotify-sidebar" id="mainSidebar">
      <!-- Top Navigation Box -->
      <nav class="sidebar-box nav-box">
        <div class="logo-row" id="sidebarLogo" title="AARUSYNC Web Player">
          <span class="spotify-brand-icon">${icon('logo', 32, 'brand-green-icon')}</span>
          <span class="spotify-brand-text">AARUSYNC</span>
        </div>
        
        <ul class="nav-links">
          <li>
            <button class="nav-btn ${isHome ? 'active' : ''}" id="navHomeBtn">
              ${icon('home', 24)}
              <span>Home</span>
            </button>
          </li>
          <li>
            <button class="nav-btn ${isSearch ? 'active' : ''}" id="navSearchBtn">
              ${icon('search', 24)}
              <span>Search</span>
            </button>
          </li>
          <li>
            <button class="nav-btn ${isDevice ? 'active' : ''}" id="navDeviceStorageBtn" title="Play audio from phone or PC local storage">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
              </svg>
              <span>Device Storage</span>
            </button>
          </li>
        </ul>
      </nav>

      <!-- Library Box -->
      <section class="sidebar-box library-box">
        <div class="library-header">
          <button class="library-title-btn" id="libraryTitleBtn" title="Collapse Your Library">
            ${icon('library', 24)}
            <span>Your Library</span>
          </button>
          <div class="library-actions">
            <button class="icon-circle-btn sm" id="openStorageBtn" title="Import from Device Storage">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
              </svg>
            </button>
            <button class="icon-circle-btn sm" id="createPlaylistBtn" title="Create playlist or folder">
              ${icon('plus', 18)}
            </button>
          </div>
        </div>

        <!-- Library Filter Tags -->
        <div class="library-filters">
          <button class="filter-pill ${store.libraryFilter === 'all' ? 'active' : ''}" data-lib-filter="all">All</button>
          <button class="filter-pill ${store.libraryFilter === 'playlists' ? 'active' : ''}" data-lib-filter="playlists">Playlists</button>
          <button class="filter-pill ${store.libraryFilter === 'artists' ? 'active' : ''}" data-lib-filter="artists">Artists</button>
        </div>

        <!-- Library Search & Sort -->
        <div class="library-subheader">
          <button class="icon-circle-btn sm ghost" id="libSearchToggle" title="Search in Your Library">
            ${icon('search', 16)}
          </button>
          <button class="sort-dropdown-btn">
            <span>Recents</span>
            ${icon('more-horizontal', 14)}
          </button>
        </div>

        <!-- Scrollable Playlists / Items List -->
        <div class="library-scroll-list" id="libraryItemsList">
          <!-- Pinned Liked Songs Card -->
          <div class="library-item ${isLiked ? 'active' : ''}" id="libLikedSongsItem">
            <div class="lib-thumb-liked">
              ${icon('heart-filled', 18, 'white-heart')}
            </div>
            <div class="lib-info">
              <span class="lib-title ${isLiked ? 'text-accent' : ''}">Liked Songs</span>
              <span class="lib-subtitle">
                <span class="pin-badge">📌</span>
                Playlist • ${likedCount} ${likedCount === 1 ? 'song' : 'songs'}
              </span>
            </div>
          </div>

          <!-- Playlists -->
          ${filteredPlaylists.map(pl => {
            const isPlayingThis = store.activeView === 'playlist' && activePlaylistId === pl.id;
            return `
              <div class="library-item ${isPlayingThis ? 'active' : ''}" data-playlist-id="${pl.id}">
                <img class="lib-thumb" src="${pl.cover}" alt="${pl.title}" loading="lazy" />
                <div class="lib-info">
                  <span class="lib-title ${isPlayingThis ? 'text-accent' : ''}">${pl.title}</span>
                  <span class="lib-subtitle">${pl.isDeviceStorage ? 'Local Storage' : 'Playlist'} • ${pl.creator}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </aside>
  `;
}

export function attachSidebarEvents(container) {
  const homeBtn = container.querySelector('#navHomeBtn');
  const searchBtn = container.querySelector('#navSearchBtn');
  const deviceStorageBtn = container.querySelector('#navDeviceStorageBtn');
  const openStorageBtn = container.querySelector('#openStorageBtn');
  const logo = container.querySelector('#sidebarLogo');
  const createPlaylistBtn = container.querySelector('#createPlaylistBtn');
  const likedSongsItem = container.querySelector('#libLikedSongsItem');

  if (homeBtn) {
    homeBtn.onclick = () => store.navigate('home');
  }
  if (logo) {
    logo.onclick = () => store.navigate('home');
  }
  if (searchBtn) {
    searchBtn.onclick = () => store.navigate('search');
  }
  if (deviceStorageBtn) {
    deviceStorageBtn.onclick = () => {
      const hasDevicePl = store.allPlaylists.some(p => p.id === 'pl-device-storage');
      if (hasDevicePl) {
        store.navigate('playlist', 'pl-device-storage');
      } else {
        store.toggleStorageAccessModal(true);
      }
    };
  }
  if (openStorageBtn) {
    openStorageBtn.onclick = () => {
      store.toggleStorageAccessModal(true);
    };
  }
  if (likedSongsItem) {
    likedSongsItem.onclick = () => store.navigate('liked');
  }
  if (createPlaylistBtn) {
    createPlaylistBtn.onclick = () => {
      const name = prompt('Enter a title for your new playlist:', `My Playlist #${store.customPlaylists.length + 1}`);
      if (name && name.trim()) {
        store.createPlaylist(name.trim());
      }
    };
  }

  // Playlist items click
  container.querySelectorAll('.library-item[data-playlist-id]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-playlist-id');
      store.navigate('playlist', id);
    };
  });

  // Filter tags click
  container.querySelectorAll('[data-lib-filter]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const filter = btn.getAttribute('data-lib-filter');
      store.setLibraryFilter(filter);
    };
  });
}
