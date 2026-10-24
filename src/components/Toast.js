// Toast Notification Component for Spotify Web Player Replica
import { store } from '../state/store.js';

export function renderToasts() {
  if (!store.toasts || store.toasts.length === 0) return '';

  return `
    <div class="toast-stack-container" id="toastStackContainer">
      ${store.toasts.map(t => `
        <div class="toast-card animate-toast-slide" data-toast-id="${t.id}">
          <span class="toast-message">${t.message}</span>
        </div>
      `).join('')}
    </div>
  `;
}
