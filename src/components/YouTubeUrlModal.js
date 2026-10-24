// YouTube URL Player Modal Component
// Allows pasting and launching official YouTube video streaming from any YouTube link or video ID
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';
import { extractYouTubeVideoId, fetchYouTubeMetadata } from '../utils/youtubeUrlParser.js';

export function renderYouTubeUrlModal() {
  if (!store.youtubeUrlModalOpen) return '';

  return `
    <div class="provider-modal-backdrop animate-fade-in" id="ytUrlModalBackdrop">
      <div class="provider-modal-card yt-url-modal-card" id="ytUrlModalCard">
        <div class="provider-modal-header">
          <div class="modal-header-titles">
            <div class="yt-modal-brand-row">
              <span class="yt-brand-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#ff0000">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </span>
              <h2 class="modal-title">Play from YouTube URL</h2>
            </div>
            <p class="modal-subtitle">Stream official video audio within AARUSYNC using the YouTube IFrame API</p>
          </div>
          <button class="modal-close-btn" id="ytUrlModalCloseBtn" title="Close">
            ${icon('close', 20)}
          </button>
        </div>

        <div class="provider-modal-body">
          <!-- Input Form Group -->
          <div class="yt-url-input-container">
            <label class="input-label" for="ytModalUrlInput">Enter YouTube Video Link or ID</label>
            <div class="yt-input-action-row">
              <input 
                type="text" 
                id="ytModalUrlInput" 
                class="provider-input yt-url-input" 
                placeholder="https://www.youtube.com/watch?v=... or youtu.be/... or shorts/..." 
                autocomplete="off"
                spellcheck="false"
              />
              <button class="yt-paste-btn" id="ytModalPasteBtn" title="Paste from clipboard">
                Paste
              </button>
              <button class="yt-play-submit-btn" id="ytModalPlaySubmitBtn">
                ${icon('play', 16)}
                <span>Play</span>
              </button>
            </div>

            <!-- Validation Error Alert -->
            <div class="yt-url-error-box hidden" id="ytModalErrorBox">
              <span class="error-icon">⚠️</span>
              <span class="error-text" id="ytModalErrorText"></span>
            </div>

            <!-- Loading Spinner State -->
            <div class="yt-url-loading-box hidden" id="ytModalLoadingBox">
              <span class="spinner-ring"></span>
              <span>Resolving video information from YouTube...</span>
            </div>

            <!-- Live Metadata Preview Card -->
            <div class="yt-preview-card hidden" id="ytModalPreviewCard">
              <img class="yt-preview-thumb" id="ytModalPreviewThumb" src="" alt="Thumbnail" />
              <div class="yt-preview-info">
                <span class="yt-preview-badge">Ready to Play</span>
                <h4 class="yt-preview-title" id="ytModalPreviewTitle"></h4>
                <p class="yt-preview-artist" id="ytModalPreviewArtist"></p>
              </div>
            </div>
          </div>

          <!-- Quick Sample Testing Links (Requirement 9) -->
          <div class="yt-sample-links-section">
            <span class="sample-links-label">Try a verified sample link:</span>
            <div class="sample-pills-row">
              <button class="sample-pill-btn" data-url="https://www.youtube.com/watch?v=kPa7bsKwL-8">
                Lady Gaga - Die With A Smile
              </button>
              <button class="sample-pill-btn" data-url="https://youtu.be/mRD0-GxqHVo">
                Glass Animals - Heat Waves
              </button>
              <button class="sample-pill-btn" data-url="https://www.youtube.com/shorts/z4qL4kK1Jv0">
                Djo - End of Beginning (Shorts)
              </button>
            </div>
          </div>

          <!-- Format Guide List -->
          <div class="yt-format-guide-box">
            <span class="guide-title">Supported URL Formats:</span>
            <ul class="guide-list">
              <li><code>https://www.youtube.com/watch?v=VIDEO_ID</code> (Standard watch links)</li>
              <li><code>https://youtu.be/VIDEO_ID</code> (Share / Shortened links)</li>
              <li><code>https://www.youtube.com/shorts/VIDEO_ID</code> (YouTube Shorts)</li>
              <li><code>https://m.youtube.com/watch?v=VIDEO_ID</code> (Mobile links)</li>
              <li>Direct 11-character Video ID (e.g., <code>kPa7bsKwL-8</code>)</li>
            </ul>
          </div>
        </div>

        <div class="provider-modal-footer">
          <div class="footer-compliance-text">
            <span>Compliant with official YouTube Developer Terms. Video renders visibly inside the AARUSYNC player dock.</span>
          </div>
          <button class="provider-btn-secondary" id="ytUrlModalDoneBtn">Close</button>
        </div>
      </div>
    </div>
  `;
}

export function attachYouTubeUrlModalEvents(container) {
  const closeBtn = container.querySelector('#ytUrlModalCloseBtn');
  const doneBtn = container.querySelector('#ytUrlModalDoneBtn');
  const backdrop = container.querySelector('#ytUrlModalBackdrop');
  const input = container.querySelector('#ytModalUrlInput');
  const pasteBtn = container.querySelector('#ytModalPasteBtn');
  const playBtn = container.querySelector('#ytModalPlaySubmitBtn');
  const errorBox = container.querySelector('#ytModalErrorBox');
  const errorText = container.querySelector('#ytModalErrorText');
  const loadingBox = container.querySelector('#ytModalLoadingBox');
  const previewCard = container.querySelector('#ytModalPreviewCard');
  const previewThumb = container.querySelector('#ytModalPreviewThumb');
  const previewTitle = container.querySelector('#ytModalPreviewTitle');
  const previewArtist = container.querySelector('#ytModalPreviewArtist');

  const closeModal = () => store.toggleYouTubeUrlModal(false);

  if (closeBtn) closeBtn.onclick = closeModal;
  if (doneBtn) doneBtn.onclick = closeModal;
  if (backdrop) {
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };
  }

  // Clear errors helper
  const clearError = () => {
    if (errorBox) errorBox.classList.add('hidden');
    if (errorText) errorText.textContent = '';
  };

  const showError = (msg) => {
    if (errorBox && errorText) {
      errorText.textContent = msg;
      errorBox.classList.remove('hidden');
    }
  };

  // Preview loader
  let previewDebounce = null;
  const updatePreview = () => {
    if (!input) return;
    const val = input.value.trim();
    clearError();

    if (!val) {
      if (previewCard) previewCard.classList.add('hidden');
      return;
    }

    const check = extractYouTubeVideoId(val);
    if (!check.valid) {
      if (previewCard) previewCard.classList.add('hidden');
      return;
    }

    if (loadingBox) loadingBox.classList.remove('hidden');

    fetchYouTubeMetadata(check.videoId).then(meta => {
      if (loadingBox) loadingBox.classList.add('hidden');
      if (previewCard && previewThumb && previewTitle && previewArtist) {
        previewThumb.src = meta.cover;
        previewTitle.textContent = meta.title;
        previewArtist.textContent = meta.artist;
        previewCard.classList.remove('hidden');
      }
    }).catch(() => {
      if (loadingBox) loadingBox.classList.add('hidden');
    });
  };

  if (input) {
    input.focus();
    input.oninput = () => {
      clearTimeout(previewDebounce);
      previewDebounce = setTimeout(updatePreview, 400);
    };

    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
  }

  // Paste from clipboard
  if (pasteBtn && input) {
    pasteBtn.onclick = async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          if (text) {
            input.value = text.trim();
            updatePreview();
          }
        } else {
          input.focus();
        }
      } catch (e) {
        input.focus();
      }
    };
  }

  // Submit and play
  const handleSubmit = async () => {
    if (!input) return;
    const val = input.value.trim();
    clearError();

    if (!val) {
      showError('Please paste a YouTube link or video ID to play.');
      input.focus();
      return;
    }

    if (loadingBox) loadingBox.classList.remove('hidden');
    if (playBtn) playBtn.disabled = true;

    const result = await store.playFromYouTubeUrl(val);

    if (loadingBox) loadingBox.classList.add('hidden');
    if (playBtn) playBtn.disabled = false;

    if (!result.success) {
      showError(result.error || 'Could not play video. Please verify the URL.');
    }
  };

  if (playBtn) {
    playBtn.onclick = handleSubmit;
  }

  // Quick Sample Link Pills
  container.querySelectorAll('.sample-pill-btn[data-url]').forEach(btn => {
    btn.onclick = () => {
      const url = btn.getAttribute('data-url');
      if (input && url) {
        input.value = url;
        updatePreview();
      }
    };
  });
}
