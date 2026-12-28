<div align="center">
  <img src=".github/assets/jensen-mark.png" alt="Jensen logo" width="200" height="200">
  <h1>Jensen</h1>
  <p><strong>The AI IDE for large, complex codebases.</strong></p>
  <p>Jensen is built for agents first. They get a map of your code, and you follow along.</p>
  <p>
    <a href="#download-and-install">Download</a> ·
    <a href="https://jensen-ide.com/">Website</a> ·
    <a href="https://github.com/jensen-org/releases/issues">Report a bug</a>
  </p>
  <p>
    <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-Jensen%20EULA%201.1-blue" alt="License: Jensen End User License Agreement 1.1"></a>
    <img src="https://img.shields.io/badge/beta-0.4.0-orange" alt="Beta 0.4.0">
  </p>
</div>

<!-- screenshot: the workspace -->

## The problem

Agents write code way faster than you can read it. Left alone, they grep around and hope for the best.

| What goes wrong | What Jensen does about it |
| --- | --- |
| An agent edits a file with no clue what else uses it. | They can ask what a change reaches before they touch it. |
| They start coding before anyone agreed on the plan. | They're told to write a plan and wait for your yes. |
| Two sessions step on each other in one checkout. | Every plan gets its own branch and worktree. |
| A key ends up in a commit, or a force push eats history. | The git guard blocks both. |
| You lose track of what a session did and what it cost. | Every session shows its tool calls, changed files, time and estimated cost. |
| CI logs, Terraform and clusters live somewhere else. | They have panes right next to the code. |

## What it does

**It maps your imports.** Jensen shows which file imports which, so you and your agents can see what a change reaches. The map comes from your files, not from calls between services. A language without a grammar, or a file that doesn't parse, leaves a gap, and Jensen says so instead of guessing.

<!-- screenshot: the graph -->

**It puts a plan before the code.** Agents write a spec or a plan, you read it, then you approve it or send it back. Waiting for you is an instruction, not a technical lock, so an agent can still mark a plan approved.

<!-- screenshot: a plan waiting for approval -->

**It lets you follow along.** Ask questions about the code, read the diff and the docs, and open any session to see what happened.

<!-- screenshot: a session with its trace and cost -->

**It works with your agent.** Claude Code, Codex, Gemini CLI, OpenCode, Hermes and Antigravity. No coding model ships with Jensen, so they keep their own model and account.

## The software factory

The idea is one loop, from a ticket to production and back. Each tool you already use stays in charge of its own data. Jensen links them, so nobody has to carry the context from tab to tab.

```mermaid
flowchart LR
    T["Ticket"] --> S["Spec and plan"] --> A["Session and branch"]
    A --> R["Pull request"] --> P["Pipeline"] --> D["Production"]
    D --> M["Signal"] --> T
```

It isn't all there yet. Here's where each stage stands:

| Stage | Today | Still to come |
| --- | --- | --- |
| Ticket | Issue links, a board and a work panel | Parent and sub items |
| Plan | Specs, plans and chains of plans | |
| Build | Sessions and worktrees | |
| Review | Pull requests panel and posted reviews | |
| Deliver | CI runs, a production deploy gate and release tags | Jenkins |
| Run | Kubernetes pods and Terraform | |
| Watch | Pod logs | Alerts and error groups that start a fix |

Your branch rules live in one file in the project, `.jensen/config/sdlc.json`. It says which branch is production, and every agent is told to stay off it.

<!-- screenshot: pipelines or infrastructure -->

## Download and install

Builds are on the [releases page](https://github.com/jensen-org/releases/releases). Betas are marked as prereleases, so GitHub's `latest` link won't show them.

| Platform | File |
| --- | --- |
| macOS, Apple Silicon | `.dmg`, signed and notarized |
| Debian and Ubuntu, x86_64 | `.deb` |
| Fedora, RHEL and openSUSE, x86_64 | `.rpm` |

On macOS, open the disk image and drag Jensen into Applications. On Linux:

```bash
sudo apt install ./Jensen_*_amd64.deb     # Debian, Ubuntu
sudo dnf install ./Jensen-*.x86_64.rpm    # Fedora, RHEL, openSUSE
```

Linux needs glibc 2.39 or newer, for example Ubuntu 24.04, Debian 13 or Fedora 40. Ubuntu 22.04 and Debian 12 are too old. You'll also need a Secret Service keyring such as gnome-keyring or KeePassXC, and `wl-clipboard` or `xclip`. There's no Windows, Intel Mac or Linux arm64 build yet.

## Verify a download

Every release has a checksum file per platform, its signature and the public key `JENSEN_RELEASE_PUBKEY.asc`. Check the key's fingerprint first, because a key downloaded next to a file proves little by itself. It should be:

```text
0AE67B115C8AB7F797581511DAA3181E0CC56B9D
```

Then, in your download folder:

```bash
gpg --show-keys --fingerprint JENSEN_RELEASE_PUBKEY.asc
gpg --import JENSEN_RELEASE_PUBKEY.asc

# macOS
gpg --verify SHA256SUMS-macos-aarch64.asc SHA256SUMS-macos-aarch64
shasum -a 256 --check SHA256SUMS-macos-aarch64

# Linux
gpg --verify SHA256SUMS-linux-x86_64.asc SHA256SUMS-linux-x86_64
sha256sum --check SHA256SUMS-linux-x86_64
```

## First run

The app walks you through setup when you first open it. From a terminal, run this inside your project:

```bash
jensen setup
jensen setup --status    # shows what's set up, changes nothing
jensen .                 # opens the project in the app
```

Setup puts `jensen` on your `PATH`, installs the git guard in the project's hooks, connects the assistants it finds and indexes the code. You can run it again safely. Restart your shell afterwards so it finds the new command.

Jensen runs Claude Code, Codex, Gemini CLI, OpenCode, Hermes and Antigravity. Some need an extra adapter, and Jensen shows you the command to install it. Pick your default in Settings or with `jensen assistant set`.

## The git guard

```console
$ git commit -m "wip"
jensen: commit blocked, staged changes contain secrets or junk:
  env-file in .env (.env)
```

`git commit --no-verify` and `git push --no-verify` skip the guard. To remove it from a project:

```bash
jensen setup --only git-shim --only git-hooks --uninstall
```

## Privacy

Jensen has no account, no telemetry and no crash reporting, and we don't run a server. On its own it checks GitHub for updates, refreshes its registry and tool catalog, installs default integrations and downloads a small search model. Setup shows you these hosts and what each request sends. Your assistant has its own network traffic, under your agreement with its provider.

## License

Jensen is proprietary software under the [Jensen End User License Agreement 1.1](LICENSE.md). It's free to download and free for business and professional work, including at a company and on client work. The licence doesn't cover use as a consumer, see section 3.

You can't sell, sublicense, redistribute or repackage Jensen, or offer it as a hosted service. The source isn't published. For those rights, open a [licensing issue](https://github.com/jensen-org/releases/issues/new?template=licensing.yml). Third party components are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## This repository

It publishes every Jensen build and holds the source of [jensen-ide.com](https://jensen-ide.com/) in [`site/`](site), a Vue site served by Cloudflare.

```bash
cd site
bun install
bun run release:data
bun run dev
```

Only the code owner can push to `develop`, where every push is checked. Everyone else opens a pull request, which needs passing checks and the code owner’s review. A pull request from `develop` into `main` is the only way into `main`, and only `main` deploys to jensen-ide.com, after approval. No branch accepts a forced push.
