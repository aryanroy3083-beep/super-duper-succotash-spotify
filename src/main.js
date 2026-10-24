// Master Entry Point for Spotify Web Player Replica
import './style.css';
import { store } from './state/store.js';
import { audioEngine } from './audio/audioEngine.js';
import { playerManager } from './audio/playerManager.js';

// Components
import { renderSidebar, attachSidebarEvents } from './components/Sidebar.js';
import { renderTopNav, attachTopNavEvents } from './components/TopNav.js';
import { renderHomeView, attachHomeEvents } from './components/HomeView.js';
import { renderSearchView, attachSearchEvents } from './components/SearchView.js';
import { renderPlaylistView, attachPlaylistEvents } from './components/PlaylistView.js';
import { renderArtistView, attachArtistEvents } from './components/ArtistView.js';
import { renderPlayerBar, attachPlayerEvents, updatePlayerProgress } from './components/PlayerBar.js';
import { renderLyricsView, attachLyricsEvents, syncLyricsScroll } from './components/LyricsView.js';
import { renderQueueDrawer, attachQueueEvents } from './components/QueueDrawer.js';
import { renderEqualizerModal, attachEqualizerEvents } from './components/EqualizerModal.js';
import { renderProviderSettingsModal, attachProviderSettingsEvents } from './components/ProviderSettingsModal.js';
import { renderStorageAccessModal, attachStorageAccessEvents } from './components/StorageAccessModal.js';
import { renderYouTubeUrlModal, attachYouTubeUrlModalEvents } from './components/YouTubeUrlModal.js';
import { initYouTubeDock } from './components/YouTubePlayerDock.js';
import { renderMobileNav, attachMobileNavEvents } from './components/MobileNav.js';
import { renderToasts } from './components/Toast.js';

const app = document.querySelector('#app');

function renderMainView() {
  switch (store.activeView) {
    case 'search':
      return renderSearchView();
    case 'playlist':
    case 'liked':
      return renderPlaylistView();
    case 'artist':
      return renderArtistView();
    case 'home':
    default:
      return renderHomeView();
  }
}

function attachMainViewEvents(container) {
  switch (store.activeView) {
    case 'search':
      attachSearchEvents(container);
      break;
    case 'playlist':
    case 'liked':
      attachPlaylistEvents(container);
      break;
    case 'artist':
      attachArtistEvents(container);
      break;
    case 'home':
    default:
      attachHomeEvents(container);
      break;
  }
}

function renderApp() {
  app.innerHTML = `
    <!-- Main Two-Column App Layout -->
    <div class="spotify-main-layout">
      ${renderSidebar()}

      <!-- Main Center Content Area -->
      <main class="spotify-main-content" id="mainContent">
        ${renderTopNav()}
        
        <div class="main-scroll-viewport" id="mainScrollViewport">
          ${renderMainView()}
        </div>

        <!-- Lyrics View Overlay -->
        ${renderLyricsView()}

        <!-- Slide-over Queue Drawer -->
        ${renderQueueDrawer()}
      </main>
    </div>

    <!-- Persistent Bottom Playback Bar -->
    ${renderPlayerBar()}

    <!-- Mobile Bottom Tab Navigation -->
    ${renderMobileNav()}

    <!-- Modals & Overlays -->
    ${renderEqualizerModal()}
    ${renderProviderSettingsModal()}
    ${renderStorageAccessModal()}
    ${renderYouTubeUrlModal()}

    <!-- Toast Feedback Stack -->
    ${renderToasts()}
  `;

  // Attach all interactive event handlers
  attachSidebarEvents(app);
  attachTopNavEvents(app);
  attachMainViewEvents(app);
  attachPlayerEvents(app);
  attachLyricsEvents(app);
  attachQueueEvents(app);
  attachEqualizerEvents(app);
  attachProviderSettingsEvents(app);
  attachStorageAccessEvents(app);
  attachYouTubeUrlModalEvents(app);
  attachMobileNavEvents(app);
}

// Initial render
renderApp();

// Mount persistent YouTube Video Dock (complies with YouTube Terms of Service)
initYouTubeDock();

// Reactive re-render on state changes
store.subscribe(() => {
  renderApp();
});

// Smooth 60fps audio progress updates across both local range audio & YouTube player
playerManager.on('timeupdate', ({ currentTime, duration, progress }) => {
  updatePlayerProgress(currentTime, duration, progress);
  if (store.lyricsOpen) {
    syncLyricsScroll(currentTime);
  }
});

// Global Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
  if (activeTag === 'input' || activeTag === 'textarea') return;

  switch (e.code) {
    case 'Space':
      e.preventDefault();
      store.togglePlay();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      playerManager.seek(playerManager.currentTime - 5);
      break;
    case 'ArrowRight':
      e.preventDefault();
      playerManager.seek(playerManager.currentTime + 5);
      break;
    case 'ArrowUp':
      e.preventDefault();
      playerManager.setVolume(playerManager.volume + 0.1);
      break;
    case 'ArrowDown':
      e.preventDefault();
      playerManager.setVolume(playerManager.volume - 0.1);
      break;
    case 'KeyM':
      playerManager.toggleMute();
      break;
    case 'KeyS':
      store.toggleShuffle();
      break;
    case 'KeyR':
      store.cycleRepeat();
      break;
    case 'KeyL':
      store.toggleLyrics();
      break;
    case 'KeyQ':
      store.toggleQueue();
      break;
  }
});

