# Contributing to AARUSYNC

Thanks for considering a contribution.

## Before opening a change

1. Check existing issues and pull requests to avoid duplicated work.
2. For substantial changes, open an issue first to discuss the approach.
3. Keep changes focused and explain the reason for them.
4. Do not add commercial music, lyrics, artwork, video, fonts, or other assets unless redistribution and modification rights are clear. Include required attribution and license details.
5. Never commit API keys, OAuth client secrets, access tokens, personal file paths, or private user data.

## Development

```bash
npm ci
npm run dev
npm run build
```

Run `npm test` when the local test prerequisites are available. The current playback test suite may require local services and authorized audio fixtures.

## Pull requests

A pull request should include:

- A clear summary of the change and its motivation.
- Screenshots or a short recording for visible UI changes.
- Test commands run and their results.
- Any configuration or migration notes.
- Attribution and license details for any new assets.

Do not describe a change as production-ready unless its security, deployment, and integration requirements have been verified.

## Code of conduct

Participation is subject to the [Code of Conduct](CODE_OF_CONDUCT.md).
