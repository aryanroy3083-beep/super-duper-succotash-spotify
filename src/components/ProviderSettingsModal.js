// Music Provider Settings & Compliance Modal
import { store } from '../state/store.js';
import { providerRegistry } from '../providers/ProviderRegistry.js';
import { icon } from '../utils/icons.js';

export function renderProviderSettingsModal() {
  if (!store.providerSettingsOpen) return '';

  const ytApiKey = localStorage.getItem('aarusync_youtube_api_key') || '';
  const spotifyToken = localStorage.getItem('aarusync_spotify_oauth_token') || '';

  const statuses = providerRegistry.getAllStatuses();
  const localStatus = statuses.find(s => s.id === 'local')?.status;
  const ytStatus = statuses.find(s => s.id === 'youtube')?.status;
  const spStatus = statuses.find(s => s.id === 'spotify')?.status;

  return `
    <div class="provider-modal-backdrop animate-fade-in" id="providerModalBackdrop">
      <div class="provider-modal-card" id="providerModalCard">
        <div class="provider-modal-header">
          <div class="modal-header-titles">
            <h2 class="modal-title">Music Providers & Audio Sources</h2>
            <p class="modal-subtitle">Configure discovery engines and verify compliance with official playback terms</p>
          </div>
          <button class="modal-close-btn" id="providerModalCloseBtn" title="Close">
            ${icon('close', 20)}
          </button>
        </div>

        <div class="provider-modal-body">
          <!-- Local PC Music Card -->
          <div class="provider-card-item">
            <div class="provider-card-top">
              <div class="provider-badge-pill" style="--pill-color: #10b981;">
                <span class="source-dot"></span>
                <span>Local PC Music</span>
              </div>
              <span class="provider-status-tag ready">Active & Ready</span>
            </div>
            <p class="provider-desc">
              Indexed directly from your PC music directory (<code>C:\\Users\\IDEAL\\OneDrive\\songs</code>). Supports HTTP Range (206) scrubbing and secure PC-to-phone streaming.
            </p>
            <div class="provider-meta-row">
              <div class="meta-item">
                <span class="meta-label">Indexed Songs:</span>
                <span class="meta-val">44 Local Tracks</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Range Seeking:</span>
                <span class="meta-val">HTTP 206 Supported</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Authentication:</span>
                <span class="meta-val">Token Session Protected</span>
              </div>
            </div>
          </div>

          <!-- Device Local Storage Card -->
          <div class="provider-card-item">
            <div class="provider-card-top">
              <div class="provider-badge-pill" style="--pill-color: #06b6d4;">
                <span class="source-dot"></span>
                <span>Device Local Storage</span>
              </div>
              <span class="provider-status-tag ${store.deviceTracks && store.deviceTracks.length > 0 ? 'ready' : 'info'}">
                ${store.deviceTracks && store.deviceTracks.length > 0 ? `${store.deviceTracks.length} Songs Loaded` : 'Access On Demand'}
              </span>
            </div>
            <p class="provider-desc">
              Play music files (.mp3, .m4a, .wav, .flac) stored on your local phone or PC disk via the HTML5 File System Access API. Your files remain on your device and are never uploaded.
            </p>
            <div style="margin-top: 12px;">
              <button class="provider-btn-secondary" id="openStorageAccessModalFromSettingsBtn">
                Select Music Folder / Files
              </button>
            </div>
          </div>

          <!-- YouTube Music Provider Card -->
          <div class="provider-card-item">
            <div class="provider-card-top">
              <div class="provider-badge-pill" style="--pill-color: #ff0000;">
                <span class="source-dot"></span>
                <span>YouTube Music (Official IFrame API)</span>
              </div>
              <span class="provider-status-tag ${ytApiKey ? 'ready' : 'info'}">
                ${ytApiKey ? 'API Key Active' : 'Curated Catalog Active'}
              </span>
            </div>
            <p class="provider-desc">
              Official YouTube video playback adhering strictly to Google & YouTube Terms of Service. Video displays visibly with channel attribution; no audio ripping or DRM bypass.
            </p>
            <div class="api-key-input-group">
              <label class="input-label" for="ytApiKeyInput">
                Optional: YouTube Data API v3 Key (for unlimited live video search)
              </label>
              <div class="input-row">
                <input 
                  type="password" 
                  id="ytApiKeyInput" 
                  class="provider-input" 
                  placeholder="Paste your Google Cloud YouTube API Key" 
                  value="${ytApiKey}"
                />
                <button class="provider-btn-secondary" id="saveYtApiKeyBtn">Save Key</button>
              </div>
              <span class="input-hint">
                Without a key, AARUSYNC searches the built-in curated catalog of authorized official music videos.
              </span>
            </div>
          </div>

          <!-- Spotify Web Playback SDK Card -->
          <div class="provider-card-item">
            <div class="provider-card-top">
              <div class="provider-badge-pill" style="--pill-color: #1db954;">
                <span class="source-dot"></span>
                <span>Spotify Web Playback SDK</span>
              </div>
              <span class="provider-status-tag ${spotifyToken ? 'ready' : 'setup'}">
                ${spotifyToken ? 'Authenticated' : 'Setup Required'}
              </span>
            </div>
            <p class="provider-desc">
              Spotify requires an authenticated Spotify Premium account and an authorized OAuth token with <code>streaming</code> scope. Playback runs through Spotify's authorized web player.
            </p>
            <div class="api-key-input-group">
              <label class="input-label" for="spotifyTokenInput">
                Spotify OAuth Access Token
              </label>
              <div class="input-row">
                <input 
                  type="password" 
                  id="spotifyTokenInput" 
                  class="provider-input" 
                  placeholder="Paste Spotify Bearer OAuth Token (streaming scope)" 
                  value="${spotifyToken}"
                />
                <button class="provider-btn-secondary" id="saveSpotifyTokenBtn">Save Token</button>
              </div>
              <div class="token-helper-links">
                <a href="https://developer.spotify.com/documentation/web-playback-sdk/tutorials/getting-started" target="_blank" rel="noopener noreferrer" class="link-spotify-guide">
                  ${icon('share', 14)}
                  <span>Get token from Spotify Developer Console</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div class="provider-modal-footer">
          <div class="footer-compliance-text">
            <span>All providers operate in compliance with official platform terms and licensing rules.</span>
          </div>
          <button class="provider-btn-primary" id="providerModalDoneBtn">Done</button>
        </div>
      </div>
    </div>
  `;
}

export function attachProviderSettingsEvents(container) {
  const closeBtn = container.querySelector('#providerModalCloseBtn');
  const doneBtn = container.querySelector('#providerModalDoneBtn');
  const backdrop = container.querySelector('#providerModalBackdrop');
  const modalCard = container.querySelector('#providerModalCard');
  const saveYtBtn = container.querySelector('#saveYtApiKeyBtn');
  const saveSpotifyBtn = container.querySelector('#saveSpotifyTokenBtn');
  const ytInput = container.querySelector('#ytApiKeyInput');
  const spInput = container.querySelector('#spotifyTokenInput');

  const closeModal = () => store.toggleProviderSettings(false);

  if (closeBtn) closeBtn.onclick = closeModal;
  if (doneBtn) doneBtn.onclick = closeModal;
  if (backdrop) {
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };
  }

  const openStorageBtn = container.querySelector('#openStorageAccessModalFromSettingsBtn');
  if (openStorageBtn) {
    openStorageBtn.onclick = () => {
      closeModal();
      store.toggleStorageAccessModal(true);
    };
  }

  if (saveYtBtn && ytInput) {
    saveYtBtn.onclick = () => {
      const val = ytInput.value.trim();
      if (val) {
        localStorage.setItem('aarusync_youtube_api_key', val);
        store.showToast('YouTube API key saved! Live video search is active.');
      } else {
        localStorage.removeItem('aarusync_youtube_api_key');
        store.showToast('YouTube API key cleared. Using curated catalog.');
      }
      store.notify();
    };
  }

  if (saveSpotifyBtn && spInput) {
    saveSpotifyBtn.onclick = () => {
      const val = spInput.value.trim();
      if (val) {
        localStorage.setItem('aarusync_spotify_oauth_token', val);
        store.showToast('Spotify OAuth token saved! Premium playback enabled.');
      } else {
        localStorage.removeItem('aarusync_spotify_oauth_token');
        store.showToast('Spotify OAuth token removed.');
      }
      store.notify();
    };
  }
}
