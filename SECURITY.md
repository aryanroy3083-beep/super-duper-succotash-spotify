# Security Policy

## Project status

AARUSYNC is experimental and is not currently presented as a production-ready music service. The development-server middleware in the repository must not be exposed as a production API.

## Reporting a vulnerability

Please do not publish exploitable vulnerability details in a public issue.

Until a private security contact is configured for this repository, contact the repository owner through GitHub's private contact options. Include:

- A concise description of the issue.
- The affected file, route, or component.
- Reproduction steps that do not access another person's data.
- The potential impact.

Do not include real credentials, tokens, or personal information in reports.

## Security expectations

- Never commit secrets or personal data.
- Keep OAuth client secrets on a trusted server; browser applications must not contain confidential secrets.
- Validate OAuth state and redirect URIs.
- Enforce authentication and authorization on server-side routes.
- Restrict CORS to explicitly trusted origins.
- Apply rate limits and input validation to public endpoints.
- Keep dependencies updated and review security advisories.
