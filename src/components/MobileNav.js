// Mobile Bottom Navigation Bar for AARUSYNC Web Player
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';

export function renderMobileNav() {
  const isHome = store.activeView === 'home';
  const isSearch = store.activeView === 'search';
  const isDevice = store.activeView === 'playlist' && store.activePlaylistId === 'pl-device-storage';
  const isLibrary = !isDevice && (store.activeView === 'playlist' || store.activeView === 'liked');

  return `
    <nav class="mobile-bottom-nav" id="mobileBottomNav">
      <button class="mobile-nav-btn ${isHome ? 'active' : ''}" id="mobileHomeBtn">
        ${icon('home', 22)}
        <span>Home</span>
      </button>
      <button class="mobile-nav-btn ${isSearch ? 'active' : ''}" id="mobileSearchBtn">
        ${icon('search', 22)}
        <span>Search</span>
      </button>
      <button class="mobile-nav-btn ${isLibrary ? 'active' : ''}" id="mobileLibraryBtn">
        ${icon('library', 22)}
        <span>Your Library</span>
      </button>
      <button class="mobile-nav-btn ${isDevice ? 'active' : ''}" id="mobileStorageBtn" title="Device Storage">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
        </svg>
        <span>Storage</span>
      </button>
    </nav>
  `;
}

export function attachMobileNavEvents(container) {
  const homeBtn = container.querySelector('#mobileHomeBtn');
  const searchBtn = container.querySelector('#mobileSearchBtn');
  const libBtn = container.querySelector('#mobileLibraryBtn');
  const storageBtn = container.querySelector('#mobileStorageBtn');

  if (homeBtn) homeBtn.onclick = () => store.navigate('home');
  if (searchBtn) searchBtn.onclick = () => store.navigate('search');
  if (libBtn) libBtn.onclick = () => store.navigate('liked');
  if (storageBtn) {
    storageBtn.onclick = () => {
      const hasDevicePl = store.allPlaylists.some(p => p.id === 'pl-device-storage');
      if (hasDevicePl) {
        store.navigate('playlist', 'pl-device-storage');
      } else {
        store.toggleStorageAccessModal(true);
      }
    };
  }
}
