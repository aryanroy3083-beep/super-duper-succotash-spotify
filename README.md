# AARUSYNC

AARUSYNC is an independent, browser-based music-player project. The repository currently contains an early-stage Vite application and experimental integrations for local audio, Spotify, and YouTube.

> **Project status: experimental / not production-ready.** This repository is being prepared for public development. Do not treat the current build as a secure hosted music service.

## Important media notice

AARUSYNC is not a music distributor and does not grant rights to commercial recordings, lyrics, album artwork, artist names, or music videos. Before this project is considered ready for public release:

- Remove recordings and other media unless redistribution rights are documented.
- Remove unlicensed lyrics, artwork, and copied catalog data.
- Use original, public-domain, or appropriately licensed demo assets, and keep their license/attribution information.
- Review the repository's Git history as well as the current files; removing a file from the latest version does not remove it from earlier commits.

The MIT license in this repository applies to eligible project source code, not third-party media or services.

## Technology

- JavaScript with ES modules
- Vite development server and production build
- Lucide icons
- Optional integrations with Spotify Web API / Web Playback SDK and YouTube IFrame API

Third-party integrations are subject to their providers' terms, eligibility requirements, branding rules, and API policies. AARUSYNC is independent and is not affiliated with, endorsed by, or sponsored by Spotify or YouTube.

## Requirements

- Node.js 22 or a compatible supported version
- npm

## Local development

```bash
npm ci
npm run dev
```

Vite prints the local development URL in the terminal.

## Build

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`.

## Tests

The repository includes a playback test script:

```bash
npm test
```

The existing test suite may depend on local services and authorized sample audio. It is not yet a self-contained CI test. Do not interpret a build passing as proof that playback, authentication, or provider integrations are production-ready.

## Configuration and security

The current codebase contains development-specific server middleware and machine-specific path assumptions. These are under review. Do not expose the Vite development server as a production backend, and do not put private credentials or client secrets in browser code.

Before deploying a public instance, implement a separately hosted backend where required, validate OAuth flows and redirect URIs, protect user data, restrict CORS to trusted origins, and add rate limits and authorization checks.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution workflow and [SECURITY.md](SECURITY.md) for reporting security issues.

## License

The original project source code is licensed under the MIT License. See [LICENSE](LICENSE). Third-party assets, dependencies, APIs, and services remain subject to their own licenses and terms.
