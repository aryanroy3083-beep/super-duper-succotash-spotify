// Client-Side Authentication Service for AARUSYNC Local Audio Backend
// Acquires session tokens dynamically at runtime without hardcoded secrets

class AuthService {
  constructor() {
    this.sessionToken = null;
    this.tokenExpiresAt = 0;
    this.initPromise = null;
  }

  /**
   * Initializes or refreshes an authenticated session with the local backend
   * @returns {Promise<string>} Active session token
   */
  async initSession() {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      // 1. Check if valid token exists in sessionStorage
      const cached = sessionStorage.getItem('aarusync_session_token');
      const cachedExpiry = parseInt(sessionStorage.getItem('aarusync_session_expires') || '0', 10);

      if (cached && Date.now() < cachedExpiry - 60000) {
        // Verify with backend
        try {
          const res = await fetch(`/api/auth/verify?token=${encodeURIComponent(cached)}`);
          if (res.ok) {
            this.sessionToken = cached;
            this.tokenExpiresAt = cachedExpiry;
            return this.sessionToken;
          }
        } catch (e) {
          // Fall through to request fresh session
        }
      }

      // 2. Request fresh authenticated session token from backend
      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (!res.ok) {
          throw new Error(`Auth session failed with status ${res.status}`);
        }

        const data = await res.json();
        this.sessionToken = data.token;
        this.tokenExpiresAt = Date.now() + (data.expiresIn * 1000);

        // Store in sessionStorage (never hardcoded in source code)
        sessionStorage.setItem('aarusync_session_token', this.sessionToken);
        sessionStorage.setItem('aarusync_session_expires', this.tokenExpiresAt.toString());

        return this.sessionToken;
      } catch (err) {
        console.warn('[AuthService] Could not establish authenticated session:', err);
        return null;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Get current session token
   * @returns {string|null}
   */
  getToken() {
    if (this.sessionToken && Date.now() < this.tokenExpiresAt) {
      return this.sessionToken;
    }
    const cached = sessionStorage.getItem('aarusync_session_token');
    const cachedExpiry = parseInt(sessionStorage.getItem('aarusync_session_expires') || '0', 10);
    if (cached && Date.now() < cachedExpiry) {
      this.sessionToken = cached;
      this.tokenExpiresAt = cachedExpiry;
      return this.sessionToken;
    }
    return null;
  }

  /**
   * Builds an authenticated HTTP URL for streaming a local MP3 track
   * @param {string} fileNameOrPath e.g. "track-1.mp3" or "/songs/track-1.mp3"
   * @returns {Promise<string>} Full authenticated stream URL
   */
  async buildStreamUrl(fileNameOrPath) {
    if (!fileNameOrPath) return '';

    // If it's a blob: URL (device storage) or http: remote URL, return as-is
    if (fileNameOrPath.startsWith('blob:') || fileNameOrPath.startsWith('http://') || fileNameOrPath.startsWith('https://')) {
      return fileNameOrPath;
    }

    let cleanFile = fileNameOrPath;
    if (cleanFile.startsWith('/songs/')) {
      cleanFile = cleanFile.replace('/songs/', '');
    }
    if (!cleanFile.endsWith('.mp3')) {
      cleanFile = `${cleanFile}.mp3`;
    }

    let token = this.getToken();
    if (!token) {
      token = await this.initSession();
    }

    const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';
    return `/api/local/stream?file=${encodeURIComponent(cleanFile)}${tokenParam}`;
  }

  /**
   * Clear session token
   */
  clearSession() {
    this.sessionToken = null;
    this.tokenExpiresAt = 0;
    sessionStorage.removeItem('aarusync_session_token');
    sessionStorage.removeItem('aarusync_session_expires');
  }
}

export const authService = new AuthService();
