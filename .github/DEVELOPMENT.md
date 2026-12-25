# Development

After [forking the repo from GitHub](https://help.github.com/articles/fork-a-repo) and [installing pnpm](https://pnpm.io/installation):

```shell
git clone https://github.com/(your-name-here)/all-contributors-auto-action
cd all-contributors-auto-action
pnpm install
```

> This repository includes a list of suggested VS Code extensions.
> It's a good idea to use [VS Code](https://code.visualstudio.com) and accept its suggestion to install them, as they'll help with development.

## Building

Run [TypeScript](https://typescriptlang.org) locally to type check and build source files from `src/` into output files in `lib/`:

```shell
pnpm build
```

Add `--watch` to run the builder in a watch mode that rebuilds changed files into `lib/` as you save them:

```shell
pnpm build --watch
```

### Building for Release

Run [`@vercel/ncc`](https://github.com/vercel/ncc) to clear and recreate an output `dist/` to be used in production.

```shell
pnpm build:release
```

CI fails if the committed `dist/` doesn't match what `pnpm build:release` produces, not counting `.d.ts` files.
If that happens, run `pnpm build:release` and commit the changed files under `dist/`.
Renovate PRs that update bundled dependencies need the same: rebuild and commit `dist/` on their branch before they can merge.

## Formatting

[Prettier](https://prettier.io) is used to format code.
It should be applied automatically when you save files in VS Code or make a Git commit.

To manually reformat all files, you can run:

```shell
pnpm format --write
```

## Linting

This package includes several forms of linting to enforce consistent code quality and styling.
Each should be shown in VS Code, and can be run manually on the command-line:

- `pnpm lint` ([ESLint](https://eslint.org) with [typescript-eslint](https://typescript-eslint.io)): Lints source files, including JavaScript, Markdown, and TypeScript
- `pnpm lint:knip` ([knip](https://github.com/webpro/knip)): Detects unused files, dependencies, and code exports
- `pnpm lint:knip:strict` ([knip](https://knip.dev/features/production-mode#strict-mode)): Detects unused files, dependencies, and code exports in production code, not counting usage from tests, and dependencies listed in the wrong `package.json` field
- `pnpm lint:spelling` ([cspell](https://cspell.org)): Spell checks across all source files

Read the individual documentation for each linter to understand how it can be configured and used best.

For example, ESLint can be run with `--fix` to auto-fix some lint rule complaints:

```shell
pnpm run lint --fix
```

## Testing

[Vitest](https://vitest.dev) is used for tests.
You can run it locally on the command-line:

```shell
pnpm run test
```

Add the `--coverage` flag to compute test coverage and place reports in the `coverage/` directory:

```shell
pnpm run test --coverage
```

Note that [console-fail-test](https://github.com/JoshuaKGoldberg/console-fail-test) is enabled for all test runs.
Calls to `console.log`, `console.warn`, and other console methods will cause a test to fail.

### Debugging Tests

This repository includes a [VS Code launch configuration](https://code.visualstudio.com/docs/editor/debugging) for debugging unit tests.
To launch it, open a test file, then run _Debug Current Test File_ from the VS Code Debug panel (or press F5).

## Type Checking

You should be able to see suggestions from [TypeScript](https://typescriptlang.org) in your editor for all open files.

However, it can be useful to run the TypeScript command-line (`tsc`) to type check all files in `src/`:

```shell
pnpm tsc
```

Add `--watch` to keep the type checker running in a watch mode that updates the display as you save files:

```shell
pnpm tsc --watch
```

## Running Locally

You can run this locally by running `lib/index.js`.
Be sure to `pnpm build` before running.

In one (background/secondary) terminal:

```shell
pnpm build -w
```

In your primary terminal, run `lib/index.js` with the following environment variables:

- `GITHUB_REPOSITORY`: Locator for the repository to run against, in a format like `Owner/repository`.
- `GITHUB_TOKEN`: Your GitHub auth token, to avoid API throttling
- `LOCAL_TESTING`: Indicates to log comments that _would_ be creating to the console, instead of actually POSTing them to GitHub

For example:

```shell
GITHUB_REPOSITORY=YourUsername/your-repository-name GITHUB_TOKEN=$(gh auth token) LOCAL_TESTING=true node lib/index.js
```
