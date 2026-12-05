# Publishing `@maks-it.com/webui` to npm

The library is published under the **`@maks-it.com` scope** to [registry.npmjs.org](https://registry.npmjs.org), managed from the [maks-it.com npm org](https://www.npmjs.com/settings/maks-it.com/packages).

Published package:

| Package | npm |
|---------|-----|
| `@maks-it.com/webui` | https://www.npmjs.com/package/@maks-it.com/webui |

> **Note:** `@maks-it.com/webui-contracts`, `@maks-it.com/webui-core`, and `@maks-it.com/webui-components` were merged into `@maks-it.com/webui` starting at **0.4.0**. Migrate host apps to the single package.

## Trusted Publishing (required)

npmjs publish is **only** from GitHub Actions via [Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC). There is no local `NpmPublish` / automation token in RepoUtils.

Homelab operator checklist: `homelab/works/repostories-maintenance/npm-trusted-publishing.md`.

**Shape:**

1. Bump version / CHANGELOG locally (or via dependency-update).
2. Tag `HEAD` with exact semver and push the tag to **github.com** (`v0.4.8`).
3. Workflow `.github/workflows/publish-npm.yml` runs on `v*` -> `npm ci` / build / `npm publish`.
4. Confirm Actions -> **Publish to npm**, then `npm view @maks-it.com/webui version`.

RepoUtils release settings keep pack + GitHub Release assets (`NpmPack`, `GitHub`) without `NpmPublish`.

## After publish - Certs UI / Vault / other WebUIs

In each WebUI app (`MaksIT.WebUI/package.json`):

```json
"@maks-it.com/webui": "^0.4.0"
```

Then refresh the lockfile:

```bash
cd src/MaksIT.WebUI
npm install
```

Docker builds use `npm ci` from the lockfile; no sibling `maksit-webui` clone is required in the image context.
