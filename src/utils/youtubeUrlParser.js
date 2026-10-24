// YouTube URL Parser & Safe Video ID Extractor
// Strict validation ensuring only genuine YouTube URLs are processed without arbitrary external sources

/**
 * Validates and extracts the 11-character YouTube video ID
 * @param {string} inputUrl URL or video ID string
 * @returns {{ valid: boolean, videoId?: string, watchUrl?: string, error?: string }}
 */
export function extractYouTubeVideoId(inputUrl) {
  if (!inputUrl || typeof inputUrl !== 'string') {
    return {
      valid: false,
      error: 'Please enter a valid YouTube URL.'
    };
  }

  const trimmed = inputUrl.trim();

  // 1. Direct 11-character Video ID input (e.g., "kPa7bsKwL-8")
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return {
      valid: true,
      videoId: trimmed,
      watchUrl: `https://www.youtube.com/watch?v=${trimmed}`
    };
  }

  // 2. Parse URL safely using URL constructor
  let parsedUrl;
  try {
    // If protocol is omitted (e.g. "youtube.com/watch?v=..."), prepend https://
    const urlWithProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsedUrl = new URL(urlWithProtocol);
  } catch (e) {
    return {
      valid: false,
      error: 'Invalid URL format. Please enter a valid web address.'
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  const pathname = parsedUrl.pathname;
  const searchParams = parsedUrl.searchParams;

  // Security Check: Whitelist only authorized YouTube domains
  const isAllowedHost = 
    hostname === 'www.youtube.com' ||
    hostname === 'youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'music.youtube.com' ||
    hostname === 'youtu.be' ||
    hostname === 'youtube-nocookie.com' ||
    hostname === 'www.youtube-nocookie.com';

  if (!isAllowedHost) {
    return {
      valid: false,
      error: 'Not a recognized YouTube domain. Supported: youtube.com, youtu.be, m.youtube.com, music.youtube.com.'
    };
  }

  let videoId = null;

  // Format A: youtu.be/VIDEO_ID
  if (hostname === 'youtu.be') {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length > 0) {
      videoId = segments[0];
    }
  }

  // Format B: youtube.com/watch?v=VIDEO_ID
  else if (pathname === '/watch') {
    videoId = searchParams.get('v');
  }

  // Format C: youtube.com/shorts/VIDEO_ID
  else if (pathname.startsWith('/shorts/')) {
    const segments = pathname.replace('/shorts/', '').split('/').filter(Boolean);
    if (segments.length > 0) {
      videoId = segments[0];
    }
  }

  // Format D: youtube.com/embed/VIDEO_ID
  else if (pathname.startsWith('/embed/')) {
    const segments = pathname.replace('/embed/', '').split('/').filter(Boolean);
    if (segments.length > 0) {
      videoId = segments[0];
    }
  }

  // Format E: youtube.com/v/VIDEO_ID
  else if (pathname.startsWith('/v/')) {
    const segments = pathname.replace('/v/', '').split('/').filter(Boolean);
    if (segments.length > 0) {
      videoId = segments[0];
    }
  }

  // Validate the extracted ID
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return {
      valid: false,
      error: 'Could not find a valid 11-character YouTube video ID in the provided link.'
    };
  }

  return {
    valid: true,
    videoId,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`
  };
}

/**
 * Fetches metadata (title, author, thumbnail) using official keyless YouTube oEmbed API
 * @param {string} videoId 11-character video ID
 * @returns {Promise<{ title: string, artist: string, cover: string, watchUrl: string }>}
 */
export async function fetchYouTubeMetadata(videoId) {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const defaultThumbnail = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const res = await fetch(oembedUrl);

    if (res.ok) {
      const data = await res.json();
      return {
        title: data.title || 'YouTube Video',
        artist: data.author_name || 'YouTube Creator',
        cover: data.thumbnail_url || defaultThumbnail,
        watchUrl
      };
    }
  } catch (err) {
    console.warn('[YouTubeParser] oEmbed metadata fetch notice:', err);
  }

  // Fallback if oEmbed is unreachable
  return {
    title: `YouTube Video (${videoId})`,
    artist: 'YouTube Music',
    cover: defaultThumbnail,
    watchUrl
  };
}
