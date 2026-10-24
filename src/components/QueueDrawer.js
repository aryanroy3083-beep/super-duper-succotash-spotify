// Slide-over Queue Drawer Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';
import { formatTime } from '../utils/formatters.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderQueueDrawer() {
  if (!store.queueOpen) return '';

  const currentTrack = store.currentTrack;
  const queue = store.queue || [];
  const nextTracks = queue.slice(store.queueIndex + 1);
  const isPlaying = store.isPlaying;

  return `
    <aside class="queue-drawer-panel animate-slide-left" id="queueDrawerPanel">
      <div class="queue-header">
        <h2 class="queue-title">Queue</h2>
        <div class="queue-header-actions">
          <button class="queue-clear-btn" id="clearQueueBtn" title="Clear all queued songs">Clear queue</button>
          <button class="queue-close-btn" id="closeQueueBtn" title="Close queue">
            ${icon('close', 18)}
          </button>
        </div>
      </div>

      <div class="queue-body-scroll">
        <!-- Now Playing Section -->
        ${currentTrack ? `
          <div class="queue-section">
            <h3 class="queue-section-heading">Now playing</h3>
            <div class="queue-item current-playing-item">
              <img class="queue-item-art" src="${currentTrack.cover}" alt="${currentTrack.title}" />
              <div class="queue-item-info">
                <span class="queue-item-title text-accent">${currentTrack.title}</span>
                <span class="queue-item-artist">${currentTrack.artist}</span>
              </div>
              <div class="queue-equalizer">
                ${isPlaying ? icon('equalizer', 14) : ''}
              </div>
              <span class="queue-item-time">${formatTime(currentTrack.duration)}</span>
            </div>
          </div>
        ` : ''}

        <!-- Next in Queue Section -->
        <div class="queue-section">
          <div class="queue-subheader-row">
            <h3 class="queue-section-heading">Next up</h3>
            <span class="queue-count-badge">${nextTracks.length} ${nextTracks.length === 1 ? 'song' : 'songs'}</span>
          </div>

          ${nextTracks.length === 0 ? `
            <div class="empty-queue-msg">
              <p>No more songs in queue.</p>
              <span>Add songs to your queue from any playlist or album using the context menu.</span>
            </div>
          ` : `
            <div class="queue-tracks-list">
              ${nextTracks.map((track, i) => {
                const actualIndex = store.queueIndex + 1 + i;
                return `
                  <div class="queue-item group" data-queue-index="${actualIndex}">
                    <span class="queue-index-num">${i + 1}</span>
                    <img class="queue-item-art" src="${track.cover}" alt="${track.title}" />
                    <div class="queue-item-info">
                      <span class="queue-item-title">${track.title}</span>
                      <span class="queue-item-artist">${track.artist}</span>
                    </div>
                    <span class="queue-item-time">${formatTime(track.duration)}</span>
                    <button class="queue-remove-btn" data-remove-index="${actualIndex}" title="Remove from queue">
                      ${icon('close', 14)}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    </aside>
  `;
}

export function attachQueueEvents(container) {
  const closeBtn = container.querySelector('#closeQueueBtn');
  const clearBtn = container.querySelector('#clearQueueBtn');

  if (closeBtn) {
    closeBtn.onclick = () => store.toggleQueue();
  }
  if (clearBtn) {
    clearBtn.onclick = () => store.clearQueue();
  }

  // Remove track from queue
  container.querySelectorAll('[data-remove-index]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const index = parseInt(btn.getAttribute('data-remove-index'), 10);
      store.removeFromQueue(index);
    };
  });

  // Click track in queue to play immediately
  container.querySelectorAll('.queue-item[data-queue-index]').forEach(item => {
    item.onclick = (e) => {
      if (e.target.closest('button')) return;
      const index = parseInt(item.getAttribute('data-queue-index'), 10);
      if (!isNaN(index) && store.queue[index]) {
        store.queueIndex = index;
        store.playTrack(store.queue[index]);
      }
    };
  });
}
