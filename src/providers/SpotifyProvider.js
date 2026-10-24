// Official Spotify Web Playback SDK Provider Adapter
import { BaseProvider } from './BaseProvider.js';

export class SpotifyProvider extends BaseProvider {
  constructor() {
    super('spotify', 'Spotify Web SDK', 'Spotify SDK', '#1db954');
  }

  getOAuthToken() {
    return localStorage.getItem('aarusync_spotify_oauth_token') || '';
  }

  isConfigured() {
    return Boolean(this.getOAuthToken());
  }

  getStatus() {
    const hasToken = this.isConfigured();
    return {
      isAvailable: hasToken,
      requiresAuth: true,
      statusText: hasToken ? 'Connected (Authenticated Premium)' : 'Setup Required (Spotify Premium + OAuth Token)',
      setupHelp: 'Spotify Web Playback SDK requires an authenticated Spotify Premium account and an OAuth token with streaming scope. Add your token in Settings to enable direct Spotify playback.'
    };
  }

  async search(query) {
    const token = this.getOAuthToken();
    const q = (query || '').trim();

    if (!token) {
      return {
        provider: this.name,
        results: [],
        count: 0,
        setupRequired: true,
        error: 'Spotify Web Playback SDK requires an authenticated Spotify Premium account.',
        setupGuide: {
          title: 'Spotify Web Playback SDK Integration',
          requirements: [
            'Spotify Premium subscription required by Spotify Developer Terms.',
            'Requires an OAuth access token with "streaming", "user-read-email", "user-read-private" scopes.',
            'No unauthorized stream extraction or DRM bypass is allowed.'
          ],
          actionText: 'Configure Spotify Token in Settings'
        }
      };
    }

    try {
      const url = `https://api.spotify.com/v1/search?type=track&limit=10&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        if (res.status === 401) {
          return {
            provider: this.name,
            results: [],
            count: 0,
            setupRequired: true,
            error: 'Spotify OAuth token expired or invalid. Please refresh token in Settings.'
          };
        }
        throw new Error(`Spotify API error ${res.status}`);
      }

      const data = await res.json();
      const tracks = (data.tracks?.items || []).map(item => ({
        id: `sp-${item.id}`,
        spotifyUri: item.uri,
        title: item.name,
        artist: item.artists.map(a => a.name).join(', '),
        album: item.album.name,
        cover: item.album.images[0]?.url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400',
        duration: Math.round(item.duration_ms / 1000),
        source: 'spotify',
        providerId: 'spotify',
        sourceBadge: 'Spotify SDK',
        sourceColor: '#1db954',
        playbackAction: 'Play via Spotify Connect',
        playbackType: 'spotify_sdk',
        isAvailable: true,
        attribution: 'Spotify Web API & Official Web Playback SDK'
      }));

      return {
        provider: this.name,
        results: tracks,
        count: tracks.length,
        notice: 'Live results from Spotify Web API for Premium accounts.'
      };
    } catch (err) {
      return {
        provider: this.name,
        results: [],
        count: 0,
        error: err.message
      };
    }
  }

  async getTrackDetails(trackId) {
    const token = this.getOAuthToken();
    if (!token) throw new Error('Spotify authentication token required');
    const cleanId = trackId.replace('sp-', '');
    const res = await fetch(`https://api.spotify.com/v1/tracks/${cleanId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to load Spotify track');
    return await res.json();
  }

  getPlaybackComponent(track) {
    return {
      type: 'spotify_sdk',
      spotifyUri: track.spotifyUri,
      track
    };
  }

  getAttribution() {
    return {
      text: 'Spotify AB • Spotify Web Playback SDK',
      url: 'https://developer.spotify.com/documentation/web-playback-sdk'
    };
  }
}
