// TopNav Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';

export function renderTopNav() {
  const canBack = store.canGoBack();
  const canForward = store.canGoForward();
  const isSearch = store.activeView === 'search';
  const isHome = store.activeView === 'home';

  return `
    <header class="spotify-top-nav" id="spotifyTopNav">
      <!-- Left: Navigation History Arrows & Search Input -->
      <div class="top-nav-left">
        <div class="history-controls">
          <button class="history-btn ${canBack ? '' : 'disabled'}" id="navBackBtn" title="Go back" ${canBack ? '' : 'disabled'}>
            ${icon('chevron-left', 20)}
          </button>
          <button class="history-btn ${canForward ? '' : 'disabled'}" id="navForwardBtn" title="Go forward" ${canForward ? '' : 'disabled'}>
            ${icon('chevron-right', 20)}
          </button>
        </div>

        ${isSearch ? `
          <div class="search-input-wrapper">
            <span class="search-icon">${icon('search', 18)}</span>
            <input 
              type="text" 
              class="top-search-input" 
              id="topSearchInput" 
              placeholder="What do you want to play?" 
              value="${store.searchQuery || ''}" 
              autocomplete="off"
              spellcheck="false"
            />
            ${store.searchQuery ? `
              <button class="clear-search-btn" id="clearSearchBtn" title="Clear search">
                ${icon('close', 16)}
              </button>
            ` : ''}
          </div>
        ` : ''}

        ${isHome ? `
          <div class="home-filter-pills">
            <button class="filter-pill ${store.searchFilter === 'all' ? 'active' : ''}" data-home-filter="all">All</button>
            <button class="filter-pill ${store.searchFilter === 'music' ? 'active' : ''}" data-home-filter="music">Music</button>
            <button class="filter-pill ${store.searchFilter === 'podcasts' ? 'active' : ''}" data-home-filter="podcasts">Podcasts</button>
          </div>
        ` : ''}
      </div>

      <!-- Right: Providers, Premium, Equalizer, Profile -->
      <div class="top-nav-right">
        <button class="install-pill-btn provider-nav-btn" id="navProvidersBtn" title="Music Providers & Sources">
          <span class="source-dot pulse-dot"></span>
          <span>Sources</span>
        </button>

        <button class="premium-pill-btn" id="explorePremiumBtn">Explore Premium</button>
        
        <button class="install-pill-btn yt-nav-btn" id="topNavYouTubeBtn" title="Play from YouTube URL">
          ${icon('youtube', 16)}
          <span>YouTube URL</span>
        </button>

        <button class="install-pill-btn" id="installAppBtn" title="Sound Equalizer">
          ${icon('sliders', 16)}
          <span>Audio EQ</span>
        </button>

        <div class="user-profile-menu-wrapper">
          <button class="user-avatar-btn" id="userProfileBtn" title="User Account">
            <img class="user-avatar-img" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" alt="Avatar" />
          </button>
          <div class="profile-dropdown hidden" id="profileDropdown">
            <a href="#sources" class="dropdown-item" id="dropdownSourcesItem">Music Providers & Sources</a>
            <a href="#account" class="dropdown-item">Account</a>
            <a href="#profile" class="dropdown-item">Profile</a>
            <a href="#premium" class="dropdown-item">Upgrade to Premium</a>
            <a href="#settings" class="dropdown-item" id="dropdownSettingsItem">Settings</a>
            <div class="dropdown-divider"></div>
            <a href="#logout" class="dropdown-item" id="logoutBtn">Log out</a>
          </div>
        </div>
      </div>
    </header>
  `;
}

export function attachTopNavEvents(container) {
  const backBtn = container.querySelector('#navBackBtn');
  const forwardBtn = container.querySelector('#navForwardBtn');
  const searchInput = container.querySelector('#topSearchInput');
  const clearSearchBtn = container.querySelector('#clearSearchBtn');
  const userProfileBtn = container.querySelector('#userProfileBtn');
  const profileDropdown = container.querySelector('#profileDropdown');
  const installAppBtn = container.querySelector('#installAppBtn');
  const premiumBtn = container.querySelector('#explorePremiumBtn');

  if (backBtn) {
    backBtn.onclick = () => store.goBack();
  }
  if (forwardBtn) {
    forwardBtn.onclick = () => store.goForward();
  }
  if (searchInput) {
    searchInput.focus();
    // Keep cursor at end
    const val = searchInput.value;
    searchInput.value = '';
    searchInput.value = val;

    searchInput.oninput = (e) => {
      store.setSearchQuery(e.target.value);
    };
  }
  if (clearSearchBtn) {
    clearSearchBtn.onclick = () => {
      store.setSearchQuery('');
      if (searchInput) searchInput.focus();
    };
  }

  // Home filter pills
  container.querySelectorAll('[data-home-filter]').forEach(btn => {
    btn.onclick = () => {
      const filter = btn.getAttribute('data-home-filter');
      store.setSearchFilter(filter);
    };
  });

  const navProvidersBtn = container.querySelector('#navProvidersBtn');
  const topNavYouTubeBtn = container.querySelector('#topNavYouTubeBtn');
  const dropdownSourcesItem = container.querySelector('#dropdownSourcesItem');
  const dropdownSettingsItem = container.querySelector('#dropdownSettingsItem');

  if (topNavYouTubeBtn) {
    topNavYouTubeBtn.onclick = () => store.toggleYouTubeUrlModal(true);
  }
  if (navProvidersBtn) {
    navProvidersBtn.onclick = () => store.toggleProviderSettings(true);
  }
  if (dropdownSourcesItem) {
    dropdownSourcesItem.onclick = (e) => {
      e.preventDefault();
      store.toggleProviderSettings(true);
    };
  }
  if (dropdownSettingsItem) {
    dropdownSettingsItem.onclick = (e) => {
      e.preventDefault();
      store.toggleProviderSettings(true);
    };
  }

  // Equalizer trigger
  if (installAppBtn) {
    installAppBtn.onclick = () => {
      store.toggleEqualizer();
    };
  }

  if (premiumBtn) {
    premiumBtn.onclick = () => {
      store.showToast('You already have AARUSYNC Premium Unlocked!');
    };
  }

  // Profile dropdown toggle
  if (userProfileBtn && profileDropdown) {
    userProfileBtn.onclick = (e) => {
      e.stopPropagation();
      profileDropdown.classList.toggle('hidden');
    };

    document.addEventListener('click', () => {
      if (!profileDropdown.classList.contains('hidden')) {
        profileDropdown.classList.add('hidden');
      }
    });
  }
}
