# Recon Map: AARUSYNC (Spotify Web Player Replica)

Scope: The core interactive audio experience of https://open.spotify.com/ (Home, Browse/Search, Playlist/Album View, Artist Page, Your Library, Persistent Playback Bar with real-time scrub & audio streaming, Synced Lyrics viewer, Queue manager, Liked Songs).
For: Full-featured clean-room web player replica.
Date: 2026-10-23

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Web Player public site | https://open.spotify.com/ | Layout, hero cards, browse categories, playback dock, responsive states |
| 2 | Spotify Developer Docs | https://developer.spotify.com/documentation/web-api | Data models for Track, Album, Artist, Playlist, Queue, User Profile |
| 3 | Spotify Encore Design System | https://encore.scdn.co/ | Typography, dark surface elevation, pill radius, color roles, contrast |
| 4 | Spotify Support & Help Center | https://support.spotify.com/ | Feature specifications for Lyrics, Queue reorder, Shuffle/Repeat, Library sorting |

## Core Loop

Discovering music, browsing curated playlists and search results, and listening to uninterrupted audio with a persistent, responsive playback engine, synchronized lyrics, and playlist management.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home Feed | `/` or Home icon | Personalized dashboard & discovery | Hero Greeting (Morning/Afternoon/Evening), Quick Access 6-grid cards, Shelf carousels ("Recently played", "Made For You", "Popular Albums") | empty, filled, loading skeletons, responsive |
| S02 | Search & Browse | `/search` or Search icon | Search tracks/artists/albums & browse genres | Search input with clear button, Genre cards grid with vibrant gradients, Search Results view with Top Result, Songs Table, Artist Cards | empty (browse view), typing, matching results, no results |
| S03 | Playlist / Album View | Click any playlist/album | Tracklist presentation & bulk playback | Dynamic dominant-color header gradient, Large cover art, Title, Creator/Followers, Play Button (with animated equalizer), Like toggle, Track Table with `#`, Title, Artist, Album, Duration, hover play triggers | loaded, playing active track, paused, empty playlist |
| S04 | Artist Profile | Click artist name | Artist discography, monthly listeners & top songs | Header banner with verified artist badge, Monthly listeners, Follow button, Popular Songs table with play counts, Discography albums carousel | loaded, playing |
| S05 | Your Library | Left sidebar / mobile tab | Browse user's playlists, liked songs, followed artists | Pinned Liked Songs card, Filter pills (Playlists, Artists, Albums), Search within library, Compact/Detailed list view toggle, Create Playlist action | collapsed (icon only), expanded, empty, sorted |
| S06 | Liked Songs Collection | Click "Liked Songs" in library | Dedicated collection of favorited tracks | Gradient header (violet/indigo gradient), heart badge, track table, instant play | empty state ("Songs you like will appear here"), filled |
| S07 | Persistent Playback Bar | Always visible at bottom | Continuous audio playback control & scrub | Left: Track artwork, title, artist, like button; Center: Shuffle, Prev, Play/Pause, Next, Repeat mode, Time scrub bar; Right: Lyrics button, Queue toggle, Device connect, Volume slider | playing, paused, scrubbing, muted, shuffle active, repeat 1/all |
| S08 | Synced Lyrics View | Click microphone icon | Interactive karaoke lyrics display | Real-time synchronized verse highlighting, auto-scrolling active line, click-to-seek, vibrant animated ambient backdrop | active synced lyrics, instrumental break indicator |
| S09 | Queue Drawer | Click Queue icon | Manage upcoming tracks | "Now Playing" track card, "Next from Playlist" list, remove item, clear queue, auto-advancement | filled queue, empty queue |
| S10 | Connect Device / Sound Settings | Click device icon | Audio output options & audio equalizer settings | Web Audio equalizer presets (Flat, Bass Boost, Vocal, Electronic), output indicator | modal active, preset switched |

## Flows

```
F01 Search, Select and Play
    S01 Home -> S02 Search -> Type query -> Click track row -> S07 Playback starts with audio & scrubber moving
    happy path clicks: 3
    edge: query has no match, special characters, rapid typing

F02 Browse Playlist & Play Album
    S01 Home -> Click playlist card -> S03 Playlist view -> Click large green play button or specific track #3
    happy path clicks: 2
    edge: playlist empty, shuffle enabled changes next track

F03 Synced Karaoke Lyrics Experience
    S07 Click lyrics button -> S08 Lyrics screen opens -> Lines highlight as song progresses -> Click any lyric line to jump playback directly to that timestamp
    happy path clicks: 2
    edge: lyrics unavailable fallback to artist quote

F04 Queue Management
    S03 Right click or click '...' on track -> "Add to Queue" -> S09 Open queue drawer -> Track is staged in "Next Up" -> Can remove or play next
    happy path clicks: 3

F05 Like & Library Persistence
    S07 Click Heart icon on track -> Heart turns green -> S05 Liked Songs count updates -> Track appears in S06 Liked Songs table
    happy path clicks: 1
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary (green), secondary (white outline), ghost, icon-circle | default, hover, active, focus-visible, disabled | S01-S10 |
| PlayButton | large green circle (56px), table hover circle (32px), bar circle (36px) | paused (play icon), playing (pause icon), loading | S01, S03, S04, S07 |
| MediaCard | square (playlist/album), circular (artist) | default, hover (card lifts, green play button floats up with transition) | S01, S02, S04 |
| TrackRow | standard table row, compact list item | default, hover (show play icon instead of #), active/playing (green text, animated equalizer bars), liked | S03, S04, S06, S09 |
| ScrubBar | horizontal slider with time badges | default, hover (bar turns green, thumb appears), dragging/scrubbing | S07 |
| VolumeBar | speaker icon (dynamic mute/low/med/high) + slider | default, hover, muted | S07 |
| FilterPill | rounded pill button | inactive, active (white on grey), hover | S02, S05 |
| DynamicHeader | full-width gradient header extracting dominant color | scroll (opacity fade on top bar sticky transition) | S03, S04, S06 |
| Modal | device selector, audio equalizer, create playlist | enter transition, backdrop blur, exit | S05, S10 |

## Inferred Data Model

```
Track:
  id: string
  title: string
  artist: string
  artistId: string
  album: string
  albumArt: string
  duration: number (seconds)
  audioSrc: string
  lyrics: array of { time: number, text: string }
  liked: boolean

Playlist / Album:
  id: string
  title: string
  description: string
  coverArt: string
  dominantColor: string
  creator: string
  tracks: array of Track

Artist:
  id: string
  name: string
  avatar: string
  banner: string
  monthlyListeners: number
  verified: boolean
  topTracks: array of Track
  albums: array of Playlist
```

## Feature Matrix Summary

See `features.csv`. Must: 18, should: 8, could: 4, skip: 1.

## Out of Scope
- Direct Spotify user account OAuth credentials (clean room compliance; standalone local state & rich audio streaming engine).
