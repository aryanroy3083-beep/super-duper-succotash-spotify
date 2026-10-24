# Component Specifications

Rebuilt from Spotify Web Player design system with original tokens and open icons.

## Button
- **variants**: `primary` (Spotify green pill, black bold text), `secondary` (transparent with white border), `ghost` (text only or icon only), `icon-circle` (40px or 48px round button).
- **sizes**: `sm` (32px), `md` (40px), `lg` (48px), `xl` (56px hero play).
- **states**: default, hover (scale 1.04, brighter green #1ed760), active (scale 0.98), focus-visible (2px white ring), disabled (opacity 0.5, cursor not-allowed).
- **tokens**: bg `var(--color-accent)`, text `var(--color-on-accent)`, radius `var(--radius-full)`, font `var(--type-base)`.
- **a11y**: `<button>` with clear aria-label, visible focus ring.

## MediaCard
- **variants**: `square` (Album/Playlist cards), `circle` (Artist avatar cards).
- **sizes**: responsive grid item (min 160px, max 240px).
- **states**: default (subtle background #181818, rounded art), hover (background #282828, card translateY -4px, floating green play button fades in and translates up from bottom-right of artwork), focus.
- **tokens**: bg `var(--color-surface)`, hover `var(--color-surface-hover)`, radius `var(--radius-md)`.
- **a11y**: clickable card, keyboard navigable.

## TrackRow
- **variants**: table row in playlist view, compact row in search results or queue drawer.
- **columns**: `#` (index / play button / animated equalizer bars), Title & Artist with thumbnail, Album name, Date added, Like heart button, Duration, More options `...`.
- **states**: default, hover (row background #2a2a2a, `#` replaced by Play icon), active/playing (track title in #1db954, animated 4-bar equalizer dancing to audio), liked (heart filled green #1db954).
- **tokens**: font sm, color `var(--color-text)`, artist color `var(--color-text-muted)`.
- **a11y**: role="row", keyboard focusable, aria-selected when active.

## ScrubBar & VolumeSlider
- **components**: audio progress slider and volume control.
- **states**: default (background #4d4d4d, progress white), hover (progress turns Spotify green #1db954, circular thumb appears), dragging (smooth value tracking without stutter).
- **tokens**: height 4px, hover height 4px, thumb 12px circle, green `var(--color-accent)`.
- **a11y**: role="slider", aria-valuenow, aria-valuemin="0", aria-valuemax="100".

## FilterPill
- **variants**: category chips ("Playlists", "Artists", "Albums", "Podcasts").
- **states**: inactive (surface background #242424, white text), active (white background, black text, close 'x' icon), hover (#2e2e2e).
- **tokens**: padding 6px 14px, radius `var(--radius-full)`, font sm weight 600.
- **a11y**: role="button", aria-pressed="true|false".

## DynamicHeader
- **features**: smooth gradient transitioning from playlist's dominant cover color (e.g. violet, crimson, navy, emerald, gold) into dark surface #121212.
- **sticky transition**: As user scrolls down the playlist, top navbar gradually acquires solid dominant color with title appearing in the header.
- **tokens**: background linear-gradient(180deg, dominant-color 0%, rgba(18, 18, 18, 0.8) 85%, #121212 100%).
