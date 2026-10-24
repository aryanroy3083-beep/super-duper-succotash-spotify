// Base Provider Interface for Unified Music System

export class BaseProvider {
  constructor(id, name, badge, color) {
    this.id = id;
    this.name = name;
    this.badge = badge;
    this.color = color;
  }

  /**
   * Search tracks on this provider
   * @param {string} query
   * @returns {Promise<{ results: Array, error?: string, setupRequired?: boolean, notice?: string }>}
   */
  async search(query) {
    throw new Error('search(query) must be implemented by provider');
  }

  /**
   * Get full details for a track
   * @param {string} trackId
   * @returns {Promise<Object>}
   */
  async getTrackDetails(trackId) {
    throw new Error('getTrackDetails(trackId) must be implemented by provider');
  }

  /**
   * Get playback component descriptor / config
   * @param {Object} track
   * @returns {Object}
   */
  getPlaybackComponent(track) {
    return {
      type: 'default',
      track
    };
  }

  /**
   * Get attribution text and branding details
   * @returns {{ text: string, url: string, logoUrl?: string }}
   */
  getAttribution() {
    return {
      text: this.name,
      url: '#'
    };
  }

  /**
   * Check if provider is configured and available
   * @returns {boolean}
   */
  isConfigured() {
    return true;
  }

  /**
   * Get provider status and developer requirements
   * @returns {{ isAvailable: boolean, requiresAuth: boolean, statusText: string, setupHelp?: string }}
   */
  getStatus() {
    return {
      isAvailable: true,
      requiresAuth: false,
      statusText: 'Ready'
    };
  }
}
