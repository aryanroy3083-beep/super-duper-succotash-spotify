// Official YouTube Music Provider Adapter (YouTube IFrame Player API)
import { BaseProvider } from './BaseProvider.js';

// Authorized, curated official music videos with valid YouTube Video IDs
const CURATED_YOUTUBE_CATALOG = [
  {
    id: 'yt-1',
    youtubeId: 'kPa7bsKwL-8',
    title: 'Die With A Smile (Official Music Video)',
    artist: 'Lady Gaga & Bruno Mars',
    channelTitle: 'Lady Gaga',
    cover: 'https://i.ytimg.com/vi/kPa7bsKwL-8/hqdefault.jpg',
    duration: 252,
    dominantColor: '#991b1b',
    viewCount: '280M'
  },
  {
    id: 'yt-2',
    youtubeId: 'mRD0-GxqHVo',
    title: 'Heat Waves (Official Video)',
    artist: 'Glass Animals',
    channelTitle: 'Glass Animals',
    cover: 'https://i.ytimg.com/vi/mRD0-GxqHVo/hqdefault.jpg',
    duration: 235,
    dominantColor: '#0284c7',
    viewCount: '620M'
  },
  {
    id: 'yt-3',
    youtubeId: 'PEM0Vs8jf1w',
    title: 'golden hour (Official Music Video)',
    artist: 'JVKE',
    channelTitle: 'JVKE',
    cover: 'https://i.ytimg.com/vi/PEM0Vs8jf1w/hqdefault.jpg',
    duration: 212,
    dominantColor: '#f59e0b',
    viewCount: '340M'
  },
  {
    id: 'yt-4',
    youtubeId: 'z4qL4kK1Jv0',
    title: 'End of Beginning (Lyric Video)',
    artist: 'Djo',
    channelTitle: 'Djo Music',
    cover: 'https://i.ytimg.com/vi/z4qL4kK1Jv0/hqdefault.jpg',
    duration: 160,
    dominantColor: '#047857',
    viewCount: '190M'
  },
  {
    id: 'yt-5',
    youtubeId: 'nyuo9-OjNNg',
    title: 'I Wanna Be Yours (Official Audio)',
    artist: 'Arctic Monkeys',
    channelTitle: 'Official Arctic Monkeys',
    cover: 'https://i.ytimg.com/vi/nyuo9-OjNNg/hqdefault.jpg',
    duration: 184,
    dominantColor: '#111827',
    viewCount: '810M'
  },
  {
    id: 'yt-6',
    youtubeId: 'GCdwKhTtNNw',
    title: 'Sweater Weather (Official Video)',
    artist: 'The Neighbourhood',
    channelTitle: 'The Neighbourhood',
    cover: 'https://i.ytimg.com/vi/GCdwKhTtNNw/hqdefault.jpg',
    duration: 240,
    dominantColor: '#0f172a',
    viewCount: '950M'
  },
  {
    id: 'yt-7',
    youtubeId: 'TdrL3QxjyVw',
    title: 'Summertime Sadness (Official Music Video)',
    artist: 'Lana Del Rey',
    channelTitle: 'Lana Del Rey',
    cover: 'https://i.ytimg.com/vi/TdrL3QxjyVw/hqdefault.jpg',
    duration: 265,
    dominantColor: '#831843',
    viewCount: '520M'
  },
  {
    id: 'yt-8',
    youtubeId: 'Oextk-If8HQ',
    title: 'Somewhere Only We Know (Official Music Video)',
    artist: 'Keane',
    channelTitle: 'KeaneOfficial',
    cover: 'https://i.ytimg.com/vi/Oextk-If8HQ/hqdefault.jpg',
    duration: 236,
    dominantColor: '#0369a1',
    viewCount: '490M'
  },
  {
    id: 'yt-9',
    youtubeId: 'ApXoWvfEYVU',
    title: 'Sunflower (Spider-Man: Into the Spider-Verse)',
    artist: 'Post Malone & Swae Lee',
    channelTitle: 'Post Malone',
    cover: 'https://i.ytimg.com/vi/ApXoWvfEYVU/hqdefault.jpg',
    duration: 158,
    dominantColor: '#eab308',
    viewCount: '2.2B'
  },
  {
    id: 'yt-10',
    youtubeId: 'dflkM2r2z_c',
    title: 'Shinunoga E-Wa (Official Video)',
    artist: 'Fujii Kaze',
    channelTitle: 'Fujii Kaze',
    cover: 'https://i.ytimg.com/vi/dflkM2r2z_c/hqdefault.jpg',
    duration: 182,
    dominantColor: '#854d0e',
    viewCount: '180M'
  }
];

export class YouTubeProvider extends BaseProvider {
  constructor() {
    super('youtube', 'YouTube Music', 'YouTube', '#ff0000');
  }

  getApiKey() {
    return localStorage.getItem('aarusync_youtube_api_key') || '';
  }

  async search(query) {
    const q = (query || '').trim().toLowerCase();
    const apiKey = this.getApiKey();

    // If an official Google YouTube Data API v3 key is provided by user:
    if (apiKey && q) {
      try {
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=8&q=${encodeURIComponent(q)}&key=${apiKey}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const items = (data.items || []).map(item => ({
            id: `yt-${item.id.videoId}`,
            youtubeId: item.id.videoId,
            title: item.snippet.title,
            artist: item.snippet.channelTitle,
            channelTitle: item.snippet.channelTitle,
            cover: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url,
            duration: 210, // Default duration placeholder until loaded in player
            source: 'youtube',
            providerId: 'youtube',
            sourceBadge: 'YouTube',
            sourceColor: '#ff0000',
            playbackAction: 'Play Official YouTube Video',
            playbackType: 'youtube_iframe',
            isAvailable: true,
            watchUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
            attribution: 'Official YouTube Embed (YouTube IFrame API)'
          }));

          return {
            provider: this.name,
            results: items,
            count: items.length,
            notice: 'Live search results from YouTube Data API v3.'
          };
        } else {
          const errData = await res.json();
          console.warn('YouTube API error:', errData);
          // Fall back to curated list on API error
        }
      } catch (err) {
        console.warn('YouTube API fetch failed, falling back to curated catalog:', err);
      }
    }

    // Default: Search authorized curated catalog
    const matches = CURATED_YOUTUBE_CATALOG.filter(v => 
      !q || 
      v.title.toLowerCase().includes(q) ||
      v.artist.toLowerCase().includes(q) ||
      v.channelTitle.toLowerCase().includes(q)
    );

    const results = matches.map(v => ({
      ...v,
      source: 'youtube',
      providerId: 'youtube',
      sourceBadge: 'YouTube',
      sourceColor: '#ff0000',
      playbackAction: 'Play Official YouTube Video',
      playbackType: 'youtube_iframe',
      isAvailable: true,
      watchUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
      attribution: 'Official YouTube Embed (YouTube IFrame API)'
    }));

    return {
      provider: this.name,
      results,
      count: results.length,
      notice: apiKey 
        ? 'Showing curated authorized music videos.'
        : 'Playing official music videos via the YouTube IFrame API. (Enter an optional YouTube Data API key in Settings to search any video).'
    };
  }

  async getTrackDetails(trackId) {
    const video = CURATED_YOUTUBE_CATALOG.find(v => v.id === trackId || v.youtubeId === trackId);
    if (!video) throw new Error('YouTube video not found');
    return {
      ...video,
      source: 'youtube',
      providerId: 'youtube'
    };
  }

  getPlaybackComponent(track) {
    return {
      type: 'youtube_iframe',
      youtubeId: track.youtubeId,
      track
    };
  }

  getAttribution() {
    return {
      text: 'YouTube (Google LLC) • Official IFrame API',
      url: 'https://www.youtube.com'
    };
  }

  getStatus() {
    const hasKey = Boolean(this.getApiKey());
    return {
      isAvailable: true,
      requiresAuth: false,
      statusText: hasKey ? 'API Key Active (Full Search)' : 'Curated Authorized Videos Active',
      setupHelp: 'YouTube IFrame Player API compliant. Video renders visibly with attribution as required by YouTube Terms of Service.'
    };
  }
}
