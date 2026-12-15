# Contributing

## Development

Use Node.js 24 from `.nvmrc`:

```sh
nvm install
nvm use
npm ci
npm run check
```

`check` lints, checks the TypeScript consumer fixtures against the hand-maintained
declarations with the current compiler and TypeScript 4.3.5, runs the suite with
coverage, and verifies CommonJS and native ESM loading. There is no build step.
`prepublishOnly` runs the same checks.

Keep coverage at 100% statements/functions/lines and at least 95% branches.

## Installed-package checks

```sh
npm pack --ignore-scripts --pack-destination artifacts
npm run test:packed -- artifacts/posthtml-render-<version>.tgz [--node /path/to/node]
```

This installs the tarball in an isolated consumer and runs the complete suite,
the CJS/ESM consumers and the declaration checks against it. CI does the same on
Node.js 12.0.0, 12, 14, 16, 18, 20, 22, 24 and 26.

The published sources must stay within the syntax Node.js 12 supports. ESLint
parses `src/` as ES2019, and the packed Node.js 12.0.0 check loads them.

## Changes

- Keep commits focused and include exact-output regression tests for rendering changes.
- Commit `package-lock.json` with dependency changes. Keep coverage reports,
  tarballs and temporary consumers out of commits.
- Add user-visible notes to `Unreleased` in `changelog.md`.
- `AGENTS.md` lists the renderer's contracts and the cross-package checks.

## Releases

1. Update the version with `npm version <version> --no-git-tag-version`, turn
   `Unreleased` into a dated entry and start a new `Unreleased` section above it.
2. Run `npm run check` and `test:packed`. From PostHTML core, run
   `npm run test:packed -- <core.tgz> --render <renderer.tgz>`.
3. Open a release pull request, merge it after its checks pass, tag the tested
   commit `v<version>` and publish that checkout.
4. Verify the npm version and a fresh install before updating the dependency
   range in core.

Publishing and pushing release tags require an explicit maintainer request.
