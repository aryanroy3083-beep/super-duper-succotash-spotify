# Architecture: AARUSYNC (a rebuild of Spotify Web Player's core features)

A clean-room implementation of the Web Player core features and user experience under the AARUSYNC brand.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Vite + Vanilla HTML5/CSS3/ES Modules | Zero runtime framework lag, native DOM efficiency, direct access to Web Audio API, instant HMR |
| styling | Vanilla CSS with Design Tokens (`tokens.css`) | Pixel-accurate layout, CSS grid & flexbox, GPU-accelerated transforms, zero CSS framework bloat |
| audio engine | HTML5 Audio + Web Audio API AnalyserNode | Real playable preview tracks, synthesize fallback polyphonic stems, real-time audio visualization, biquad filter equalizers |
| state | Reactive Event Bus & LocalStorage | Instant client-side persistence for Liked Songs, custom Playlists, Volume, and Listening History |
| icons | Lucide Icons (MIT) | Crisp vector icons with zero brand trademark infringement |
| fonts | Circular / Plus Jakarta Sans / Inter | Clean modern typography matching Spotify's geometric sans aesthetic |

## Inferred Schema

```sql
-- Client / API Schema Representation
CREATE TABLE artists (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  banner_url TEXT,
  monthly_listeners INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT TRUE
);

CREATE TABLE albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id TEXT REFERENCES artists(id) ON DELETE CASCADE,
  cover_url TEXT NOT NULL,
  release_year INTEGER,
  dominant_color TEXT NOT NULL DEFAULT '#1db954'
);

CREATE TABLE tracks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id TEXT REFERENCES artists(id) ON DELETE CASCADE,
  album_id TEXT REFERENCES albums(id) ON DELETE CASCADE,
  duration_seconds INTEGER NOT NULL,
  audio_url TEXT NOT NULL,
  play_count INTEGER DEFAULT 0,
  lyrics JSONB DEFAULT '[]'
);

CREATE TABLE playlists (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  dominant_color TEXT NOT NULL DEFAULT '#535353',
  creator_name TEXT NOT NULL DEFAULT 'AARUSYNC',
  is_custom BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE playlist_tracks (
  playlist_id TEXT REFERENCES playlists(id) ON DELETE CASCADE,
  track_id TEXT REFERENCES tracks(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (playlist_id, track_id)
);

CREATE TABLE user_likes (
  track_id TEXT REFERENCES tracks(id) ON DELETE CASCADE,
  liked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (track_id)
);
```

## Audio Architecture & Flow

```
[Audio Source / Synth Engine] -> [Audio Element / AudioContext]
                                          |
                                          v
                                 [BiquadFilter (EQ)]
                                          |
                                          v
                                [AnalyserNode (Visualizer)]
                                          |
                                          v
                                   [Master Gain]
                                          |
                                          v
                                 [Destination Output]
```

1. **Playback Engine**: Dual playback support:
   - High quality streaming audio sources (public domain / royalty free studio mastered instrumental & vocal tracks)
   - Procedural Web Audio Synth fallback ensuring 100% reliable uninterrupted audio playback regardless of network drops.
2. **Synchronized Lyrics**:
   - Time-indexed lyric entries with timestamps.
   - RequestAnimationFrame loop compares `audio.currentTime` with timestamp markers and smooth-scrolls the active verse into view.
3. **Queue Manager**:
   - Manages FIFO sequence of upcoming songs, supports shuffling (Fisher-Yates) and repeat modes (None, All, Single Track).
4. **Reactive UI updates**:
   - Progress bar, timestamps, play/pause states, animated wave indicators across table rows, library lists, and player bar.

## Build Order

1. **Step 1 - App Shell & Design System**:
   - Grid layout: Left Sidebar (Library), Top Navigation bar, Main View Area with dynamic scrollable content, Bottom Persistent Player Bar.
   - Connect CSS tokens and typography.
2. **Step 2 - Interactive Audio Player Core**:
   - Audio controller with real sound playback, seeking, volume, shuffle, repeat, animated waveform visualizer.
3. **Step 3 - Home Feed & Dynamic Views**:
   - Time-based greeting, quick-access cards, carousels for Made For You, Recent, Top Hits.
   - Dynamic dominant-color header transitions.
4. **Step 4 - Playlist & Album Detail Views**:
   - Full tracklist table with hover play, durations, like toggles, and active track equalizer animation.
5. **Step 5 - Instant Search & Browse Categories**:
   - Angled gradient category cards (Pop, Rock, Hip-Hop, etc.) and real-time live search filter.
6. **Step 6 - Synced Lyrics View & Queue Panel**:
   - Karaoke synchronized lyrics mode and right-side queue drawer.
7. **Step 7 - Library Management & Custom Playlist Creation**:
   - Creating playlists, saving liked songs, filtering by category.
8. **Step 8 - Polish & Micro-interactions**:
   - Smooth glassmorphism, toast messages, keyboard shortcuts, responsive layout down to mobile width.
