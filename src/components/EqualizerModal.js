// Sound Equalizer Modal Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { audioEngine } from '../audio/audioEngine.js';
import { icon } from '../utils/icons.js';

export function renderEqualizerModal() {
  if (!store.equalizerOpen) return '';

  const presets = [
    { id: 'flat', name: 'Flat', desc: 'Standard neutral studio frequency curve.' },
    { id: 'bass-boost', name: 'Bass Boost', desc: 'Deep, punchy 808s and subwoofer emphasis (+8dB low-shelf).' },
    { id: 'vocal', name: 'Vocal Enhancer', desc: 'Crisp vocal presence with subdued rumble (+5dB high-shelf).' },
    { id: 'electronic', name: 'Electronic Dance', desc: 'Club energy with enhanced low and high frequencies.' },
    { id: 'treble', name: 'Treble Boost', desc: 'Airy acoustic transparency and sparkling highs.' }
  ];

  const currentPreset = store.currentPreset || 'flat';

  return `
    <div class="modal-backdrop animate-fade-in" id="eqModalBackdrop">
      <div class="modal-card equalizer-modal-card" id="eqModalCard">
        <div class="modal-header">
          <div class="modal-title-row">
            ${icon('sliders', 22, 'brand-green-icon')}
            <h2 class="modal-title">Audio Equalizer & DSP</h2>
          </div>
          <button class="modal-close-btn" id="closeEqModalBtn" title="Close">
            ${icon('close', 20)}
          </button>
        </div>

        <p class="modal-desc">
          Powered directly by Web Audio API BiquadFilterNodes. Real-time dynamic frequency shaping applied to audio output.
        </p>

        <!-- Presets Selection -->
        <div class="equalizer-presets-list">
          ${presets.map(p => {
            const isSelected = p.id === currentPreset;
            return `
              <div class="preset-card ${isSelected ? 'selected' : ''}" data-preset-id="${p.id}">
                <div class="preset-info">
                  <h4 class="preset-name">${p.name}</h4>
                  <p class="preset-desc">${p.desc}</p>
                </div>
                <div class="preset-check">
                  ${isSelected ? icon('check', 18, 'text-accent') : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Bouncing Equalizer Simulation -->
        <div class="eq-visualizer-box">
          <span class="eq-visualizer-label">DSP Analyzer:</span>
          <div class="eq-bars-row">
            <span class="eq-live-bar" style="height: 60%;"></span>
            <span class="eq-live-bar" style="height: 90%;"></span>
            <span class="eq-live-bar" style="height: 45%;"></span>
            <span class="eq-live-bar" style="height: 80%;"></span>
            <span class="eq-live-bar" style="height: 95%;"></span>
            <span class="eq-live-bar" style="height: 70%;"></span>
            <span class="eq-live-bar" style="height: 85%;"></span>
            <span class="eq-live-bar" style="height: 50%;"></span>
          </div>
        </div>

        <div class="modal-footer">
          <button class="modal-btn-primary" id="confirmEqBtn">Done</button>
        </div>
      </div>
    </div>
  `;
}

export function attachEqualizerEvents(container) {
  const closeBtn = container.querySelector('#closeEqModalBtn');
  const confirmBtn = container.querySelector('#confirmEqBtn');
  const backdrop = container.querySelector('#eqModalBackdrop');

  const close = () => {
    store.equalizerOpen = false;
    store.notify();
  };

  if (closeBtn) closeBtn.onclick = close;
  if (confirmBtn) confirmBtn.onclick = close;
  if (backdrop) {
    backdrop.onclick = (e) => {
      if (e.target === backdrop) close();
    };
  }

  container.querySelectorAll('.preset-card[data-preset-id]').forEach(card => {
    card.onclick = () => {
      const id = card.getAttribute('data-preset-id');
      store.currentPreset = id;
      audioEngine.setEqualizerPreset(id);
      store.showToast(`Applied Equalizer Preset: ${card.querySelector('.preset-name').textContent}`);
      store.notify();
    };
  });
}
