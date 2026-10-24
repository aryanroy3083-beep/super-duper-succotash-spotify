// Local PC & Device Storage Music Provider Adapter
import { BaseProvider } from './BaseProvider.js';
import { store } from '../state/store.js';

export class LocalMusicProvider extends BaseProvider {
  constructor() {
    super('local', 'Local PC Music', 'Local PC', '#10b981');
    this.serverStatus = null;
    this.checkServerStatus();
  }

  async checkServerStatus() {
    try {
      const res = await fetch('/api/local/status');
      if (res.ok) {
        this.serverStatus = await res.json();
      }
    } catch (e) {
      console.warn('Local music backend status check note:', e);
    }
  }

  async search(query) {
    const q = (query || '').trim().toLowerCase();
    const allTracks = store ? store.allTracks : [];
    
    // Search across local PC and device storage tracks
    const matches = allTracks.filter(t => 
      !q || 
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      (t.album && t.album.toLowerCase().includes(q))
    );

    const formattedResults = matches.map(t => ({
      ...t,
      source: t.source || 'local',
      providerId: t.providerId || 'local',
      sourceBadge: t.source === 'device' ? 'Device Storage' : 'Local PC',
      sourceColor: t.source === 'device' ? '#06b6d4' : '#10b981',
      playbackAction: t.source === 'device' ? 'Play Device Audio' : 'Play Local Audio',
      playbackType: t.source === 'device' ? 'html5_device_blob' : 'html5_range',
      isAvailable: true,
      attribution: t.source === 'device' ? 'Device Local Storage' : 'Authorized Local PC Library',
      streamUrl: t.streamUrl || t.audioSrc
    }));

    return {
      provider: this.name,
      results: formattedResults,
      count: formattedResults.length,
      notice: 'Local tracks stream directly with HTTP Range seek support across your PC and device.'
    };
  }

  async getTrackDetails(trackId) {
    const allTracks = store ? store.allTracks : [];
    const track = allTracks.find(t => t.id === trackId);
    if (!track) throw new Error('Local track not found');
    return {
      ...track,
      source: track.source || 'local',
      providerId: 'local',
      playbackAction: 'Play Local Audio'
    };
  }

  getPlaybackComponent(track) {
    return {
      type: 'html5_audio',
      streamUrl: track.streamUrl || track.audioSrc,
      track
    };
  }

  getAttribution() {
    return {
      text: 'Local PC Music (C:\\Users\\IDEAL\\OneDrive\\songs)',
      url: '#local'
    };
  }

  getStatus() {
    return {
      isAvailable: true,
      requiresAuth: true,
      statusText: 'Connected & Authenticated (HTTP Range seeking enabled)',
      setupHelp: 'Music files are stored safely on your PC / device and streamed securely.'
    };
  }
}
