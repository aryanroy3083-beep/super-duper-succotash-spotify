// Device Local Storage Access Permission Modal
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';

export function renderStorageAccessModal() {
  if (!store.storageModalOpen) return '';

  return `
    <div class="provider-modal-backdrop animate-fade-in" id="storageModalBackdrop">
      <div class="provider-modal-card storage-access-card" id="storageModalCard">
        <div class="provider-modal-header">
          <div class="modal-header-titles">
            <h2 class="modal-title">Device Local Storage Access</h2>
            <p class="modal-subtitle">Play audio tracks directly from your phone or computer drive</p>
          </div>
          <button class="modal-close-btn" id="storageModalCloseBtn" title="Close">
            ${icon('close', 20)}
          </button>
        </div>

        <div class="provider-modal-body">
          <div class="storage-permission-banner">
            <div class="permission-icon-box">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
            <div class="permission-banner-text">
              <h3 class="banner-heading">Permission Request</h3>
              <p class="banner-subtext">
                To play your personal music library, AARUSYNC needs permission to access audio files stored on your local device.
              </p>
            </div>
          </div>

          <div class="storage-features-list">
            <div class="feature-item">
              <div class="feature-dot-icon">${icon('check', 16)}</div>
              <div class="feature-text">
                <strong>100% Private & Local:</strong> Your audio files never leave your device. All playback runs directly in your browser.
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-dot-icon">${icon('check', 16)}</div>
              <div class="feature-text">
                <strong>Universal Format Support:</strong> MP3, M4A, WAV, FLAC, OGG, and AAC files are indexed seamlessly into your AARUSYNC player.
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-dot-icon">${icon('check', 16)}</div>
              <div class="feature-text">
                <strong>Full Playback Control:</strong> Instant seeking, queue management, volume control, repeat, and custom playlist creation.
              </div>
            </div>
          </div>

          <div class="storage-instruction-box">
            <span>When prompted by your browser, choose <strong>"Allow"</strong> or select your music folder / audio files to begin streaming.</span>
          </div>
        </div>

        <div class="provider-modal-footer">
          <button class="provider-btn-secondary" id="cancelStorageAccessBtn">Cancel</button>
          <button class="provider-btn-primary" id="confirmStorageAccessBtn">
            <span>Grant Storage Access</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function attachStorageAccessEvents(container) {
  const closeBtn = container.querySelector('#storageModalCloseBtn');
  const cancelBtn = container.querySelector('#cancelStorageAccessBtn');
  const confirmBtn = container.querySelector('#confirmStorageAccessBtn');
  const backdrop = container.querySelector('#storageModalBackdrop');

  const closeModal = () => store.toggleStorageAccessModal(false);

  if (closeBtn) closeBtn.onclick = closeModal;
  if (cancelBtn) cancelBtn.onclick = closeModal;
  if (backdrop) {
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };
  }

  if (confirmBtn) {
    confirmBtn.onclick = () => {
      store.promptDeviceStorageAccess();
    };
  }
}
