<div align="center">

# grok-commit

**Conventional Commit messages from your staged changes, written by Grok.**

[![CI](https://github.com/myn4ki/grok-commit/actions/workflows/ci.yml/badge.svg)](https://github.com/myn4ki/grok-commit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-fe5196.svg)](https://www.conventionalcommits.org)
[![Dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)](package.json)
[![Powered by Grok](https://img.shields.io/badge/powered%20by-Grok-000000.svg)](https://x.ai/api)

[Features](#features) ·
[Install](#install) ·
[Usage](#usage) ·
[How it works](#how-it-works) ·
[Contributing](#contributing)

</div>

---

Stop writing `fix stuff`. **grok-commit** reads your staged diff and has **Grok** (xAI)
write a clean [Conventional Commits](https://www.conventionalcommits.org) message.

```console
$ git add src/auth
$ grok-commit
✨ Asking Grok for a commit message...
feat(auth): add refresh token rotation

- Issue a new refresh token on every /token/refresh call
- Revoke the previous token family on reuse detection
- Add tests for expiry and reuse paths
```

## Features

- **Conventional Commits** with type, optional scope, imperative subject of 72 characters or fewer, and a bullet body.
- **Matches your history.** The last 5 commit subjects are sent as style hints.
- **Ignores noise.** Lock files, minified bundles and source maps are dropped from the prompt.
- **Any language.** `--lang Vietnamese` writes the subject and body in Vietnamese while keeping types in English.
- **Zero dependencies.** Node.js 20+ and git are all you need.

## Install

```bash
npm install -g github:myn4ki/grok-commit
export XAI_API_KEY="xai-..."     # from https://console.x.ai
```

On Windows PowerShell, set the key with `$env:XAI_API_KEY = "xai-..."`.

## Usage

```bash
grok-commit                 # print a suggested message
grok-commit --commit        # commit with it directly
grok-commit --short         # subject line only
grok-commit -t fix          # force the commit type
grok-commit --lang Vietnamese
git commit -m "$(grok-commit --short)"
```

| Option | Description |
|---|---|
| `-c, --commit` | Create the commit with the generated message |
| `-s, --short` | Subject line only |
| `-l, --lang <name>` | Message language (default `English`) |
| `-t, --type <type>` | Force `feat`, `fix`, `docs`, `refactor`, ... |
| `-m, --model <id>` | Grok model (default `$GROK_MODEL` or `grok-4.7`) |
| `--max-chars <n>` | Diff size cap (default `30000`) |

### Use as a git alias

```bash
git config --global alias.ai '!grok-commit --commit'
git add . && git ai
```

## How it works

1. `git diff --staged` collects the change, then noise is filtered out and the size is capped.
2. The diff, `--stat` summary and recent subjects are sent to the xAI **Responses API**.
3. The reply is cleaned up and checked against the Conventional Commits format, then printed or committed.

Only your staged diff and recent commit subjects leave your machine.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our
[Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

```bash
git clone https://github.com/myn4ki/grok-commit.git
cd grok-commit
npm test
```

## License

Released under the [MIT License](LICENSE).
