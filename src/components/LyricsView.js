// Synced Karaoke Lyrics View Component for Spotify Web Player Replica
import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderLyricsView() {
  const track = store.currentTrack;
  if (!track || !store.lyricsOpen) return '';

  const lyrics = track.lyrics || [
    { time: 0, text: 'No lyrics available for this track.' }
  ];

  const currentTime = audioEngine.currentTime || 0;
  let activeIndex = 0;
  for (let i = 0; i < lyrics.length; i++) {
    if (currentTime >= lyrics[i].time) {
      activeIndex = i;
    }
  }

  return `
    <div class="lyrics-view-overlay animate-fade-in" style="--lyrics-ambient-color: ${track.dominantColor || '#1e3a8a'};">
      <div class="lyrics-top-bar">
        <div class="lyrics-track-info">
          <img class="lyrics-track-thumb" src="${track.cover}" alt="${track.title}" />
          <div>
            <span class="lyrics-track-title">${track.title}</span>
            <span class="lyrics-track-artist">${track.artist}</span>
          </div>
        </div>
        <button class="lyrics-close-btn" id="lyricsCloseBtn" title="Close lyrics">
          ${icon('close', 20)}
        </button>
      </div>

      <div class="lyrics-content-scroll" id="lyricsContentScroll">
        <div class="lyrics-lines-container">
          ${lyrics.map((line, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;

            return `
              <p 
                class="lyric-line ${isActive ? 'active-verse' : (isPast ? 'past-verse' : 'future-verse')}" 
                data-time="${line.time}"
                data-line-index="${idx}"
              >
                ${line.text}
              </p>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

export function attachLyricsEvents(container) {
  const closeBtn = container.querySelector('#lyricsCloseBtn');
  if (closeBtn) {
    closeBtn.onclick = () => store.toggleLyrics();
  }

  // Click any verse to seek directly to that lyric timestamp
  container.querySelectorAll('.lyric-line[data-time]').forEach(lineEl => {
    lineEl.onclick = () => {
      const time = parseFloat(lineEl.getAttribute('data-time'));
      if (!isNaN(time)) {
        audioEngine.seek(time);
        audioEngine.play();
      }
    };
  });
}

export function syncLyricsScroll(currentTime) {
  const scrollContainer = document.querySelector('#lyricsContentScroll');
  const track = store.currentTrack;
  if (!scrollContainer || !track || !track.lyrics) return;

  const lines = track.lyrics;
  let activeIndex = 0;
  for (let i = 0; i < lines.length; i++) {
    if (currentTime >= lines[i].time) {
      activeIndex = i;
    }
  }

  const lineElements = scrollContainer.querySelectorAll('.lyric-line');
  lineElements.forEach((el, idx) => {
    el.classList.toggle('active-verse', idx === activeIndex);
    el.classList.toggle('past-verse', idx < activeIndex);
    el.classList.toggle('future-verse', idx > activeIndex);
  });

  const activeEl = lineElements[activeIndex];
  if (activeEl) {
    const containerHeight = scrollContainer.clientHeight;
    const targetScroll = activeEl.offsetTop - (containerHeight / 2) + (activeEl.clientHeight / 2);
    scrollContainer.scrollTo({
      top: Math.max(0, targetScroll),
      behavior: 'smooth'
    });
  }
}
