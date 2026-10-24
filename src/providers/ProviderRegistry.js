// Provider Registry: Coordinates search and discovery across local and authorized online providers
import { LocalMusicProvider } from './LocalMusicProvider.js';
import { YouTubeProvider } from './YouTubeProvider.js';
import { SpotifyProvider } from './SpotifyProvider.js';

export class ProviderRegistry {
  constructor() {
    this.localProvider = new LocalMusicProvider();
    this.youtubeProvider = new YouTubeProvider();
    this.spotifyProvider = new SpotifyProvider();

    this.providers = new Map([
      ['local', this.localProvider],
      ['youtube', this.youtubeProvider],
      ['spotify', this.spotifyProvider]
    ]);
  }

  getProviders() {
    return Array.from(this.providers.values());
  }

  getProvider(id) {
    return this.providers.get(id);
  }

  /**
   * Perform unified search across registered providers
   * @param {string} query Search keyword
   * @param {string} filter 'all' | 'local' | 'youtube' | 'spotify'
   * @returns {Promise<{
   *   query: string,
   *   filter: string,
   *   results: Array,
   *   bySource: { local: Array, youtube: Array, spotify: Array },
   *   counts: { total: number, local: number, youtube: number, spotify: number },
   *   notices: Array<{ source: string, notice: string }>,
   *   setupRequirements: Array<{ source: string, guide: Object, error?: string }>,
   *   errors: Array<{ source: string, error: string }>
   * }>}
   */
  async searchAll(query, filter = 'all') {
    const q = (query || '').trim();
    const targetProviders = [];

    if (filter === 'all') {
      targetProviders.push(this.localProvider, this.youtubeProvider, this.spotifyProvider);
    } else if (this.providers.has(filter)) {
      targetProviders.push(this.providers.get(filter));
    } else {
      targetProviders.push(this.localProvider);
    }

    const promises = targetProviders.map(async (provider) => {
      try {
        const res = await provider.search(q);
        return {
          id: provider.id,
          name: provider.name,
          res
        };
      } catch (err) {
        return {
          id: provider.id,
          name: provider.name,
          error: err.message || 'Unknown provider search failure'
        };
      }
    });

    const searchResponses = await Promise.all(promises);

    const mergedResults = [];
    const bySource = { local: [], youtube: [], spotify: [] };
    const notices = [];
    const setupRequirements = [];
    const errors = [];

    for (const item of searchResponses) {
      if (item.error) {
        errors.push({ source: item.id, name: item.name, error: item.error });
        continue;
      }

      const res = item.res || {};
      const results = res.results || [];

      if (bySource[item.id]) {
        bySource[item.id] = results;
      }

      mergedResults.push(...results);

      if (res.notice) {
        notices.push({ source: item.id, name: item.name, notice: res.notice });
      }

      if (res.setupRequired) {
        setupRequirements.push({
          source: item.id,
          name: item.name,
          guide: res.setupGuide || null,
          error: res.error || null
        });
      }

      if (res.error && !res.setupRequired) {
        errors.push({ source: item.id, name: item.name, error: res.error });
      }
    }

    return {
      query: q,
      filter,
      results: mergedResults,
      bySource,
      counts: {
        total: mergedResults.length,
        local: bySource.local.length,
        youtube: bySource.youtube.length,
        spotify: bySource.spotify.length
      },
      notices,
      setupRequirements,
      errors
    };
  }

  /**
   * Get status overview for all providers
   */
  getAllStatuses() {
    return this.getProviders().map(p => ({
      id: p.id,
      name: p.name,
      badge: p.badge,
      color: p.color,
      status: p.getStatus(),
      attribution: p.getAttribution()
    }));
  }
}

export const providerRegistry = new ProviderRegistry();
