# Session Handoff

*Last updated: 2026-12-30. Read this after `AGENTS.md`, then `docs/CONTEXT.md` for full detail. Update this file at the end of any session that changes what is pending.*

This file is the short "where we stopped" note. `docs/CONTEXT.md` is the full state, `docs/DECISIONS.md` is the append-only decision log.

## 1. Where things live

| What | Path / URL |
| :--- | :--- |
| This repo (monorepo, public since 2026-12-24) | `C:\Vicky\Projects\TraceCloak` → `github.com/vinittailor/tracecloak` (remote `origin`) |
| Public Flutter SDK mirror | `github.com/vinittailor/tracecloak_flutter` (remote `flutter-public`, pushed with `git subtree push --prefix=packages/flutter-sdk flutter-public main`) |
| GitHub profile README repo | `C:\Vicky\Projects\vinittailor-profile` → `github.com/vinittailor/vinittailor`. **The user commits and pushes this repo personally. Only edit files there; never run git in it.** |
| All future projects | `C:\Vicky\Projects\<ProjectName>` |

Repo layout: `docs/` (CONTEXT, DECISIONS, Build Brief, this file), `packages/` (core-ts, vscode-extension, jetbrains-plugin, flutter-sdk, node-sdk, console), `rules/`, `scripts/` (pre-commit hook, CI scanner), `examples/` (demo files with fake secrets), `brand/`.

Marketing is **outside every git repo** at `C:\Vicky\Projects\marketing\`: `.skills\` (shared third-party writing/SEO skills: humanizer, marketingskills/ai-seo, geo-optimizer-skill, and more), and `projects\<project>\` per project (TraceCloak: `projects\tracecloak\blog\`, `projects\tracecloak\video\` Remotion project). Keep all marketing material there so it never reaches a public repo.

## 2. What is live (verified 2026-12-30)

| Channel | Version | Link |
| :--- | :--- | :--- |
| pub.dev `tracecloak` | 0.1.3 | https://pub.dev/packages/tracecloak |
| VS Code Marketplace `tracecloak.tracecloak` | 0.1.5 | https://marketplace.visualstudio.com/items?itemName=tracecloak.tracecloak |
| Open VSX | 0.1.5 | https://open-vsx.org/extension/tracecloak/tracecloak |
| JetBrains Marketplace (plugin 36549) | 0.1.5 | https://plugins.jetbrains.com/plugin/36549-tracecloak--secret-redaction |
| npm `@tracecloak/core`, `node-sdk`, `console` | 0.1.2 | https://www.npmjs.com/package/@tracecloak/core |
| Dev.to blog #1 | published 2026-12-03 | https://dev.to/vinittailor/how-to-stop-ai-coding-assistants-from-leaking-your-api-keys-4-layer-defense-guide-j3l |
| Hashnode blog #1 (canonical → Dev.to) | published 2026-12-13 | https://vinittailor.hashnode.dev/how-to-stop-ai-coding-assistants-from-leaking-your-api-keys-4-layer-defense-guide |
| Medium blog #1 (canonical → Dev.to) | published 2026-12-13 | https://medium.com/@vinittailor/how-to-stop-ai-coding-assistants-from-leaking-your-api-keys-9645fe0a48c6 |

Identity: everything is tied to **Vinit Tailor / `vinittailor`** (GitHub, npm, Dev.to, LinkedIn `linkedin.com/in/vinittailor`). npm org `tracecloak`, owner `vinittailor`.

## 3. Pending, in priority order

**0.1.5 release: published 2026-12-30** on every channel (section 2), from `release/0.1.5`. Remaining: push the version tags, merge `release/0.1.5` into `main` by pull request, delete the branch. Next feature: the opt-in AI agent guard (0.2.0), which needs its own plan first.

1. ~~Folder move~~ **Done 2026-12-03.** `Move-Item` stopped partway on pnpm `node_modules` links, and the rest was finished by hand. Old `C:\Vicky\VibeShield` is gone, `git status` is clean, and installs work. Lesson: delete `packages\*\node_modules` (with `cmd /c rmdir /s /q`, which doesn't follow links) before moving a pnpm repo. The video project is its own pnpm project and needs its own `pnpm-workspace.yaml` with `allowBuilds: esbuild: true` (added). On 2026-12-04 all marketing moved out of the repo (see section 1).
2. ~~npm 0.1.1 release~~ **Done 2026-12-25.** All three packages are live and match the tarballs in `C:\Vicky\npm-release\`. Run `npm publish` from that folder: from any other folder npm can't find the file.
3. **Search submission:** submit to https://search.brave.com/submit-url: the Dev.to post, pub.dev, both GitHub repos, ECOSYSTEM.md, VS Code Marketplace, Open VSX, JetBrains, npm core, and `https://github.com/vinittailor`. Bing and Google need a verified owned domain, so they rely on crawling for now.
4. **Profiles:** set the same one-line bio on GitHub, Dev.to and LinkedIn: "Flutter developer and mobile engineer (~4 yrs). I build developer tools for safer AI-assisted coding. Creator of TraceCloak." Add descriptions and topics to repos `task_loom`, `ink_mind`, `callwave`, `open_fashion`.
5. **Cross-posting the blog:** Hashnode around 2026-12-05/06 ("Originally published at" → Dev.to URL, 5 tags: AI, security, Flutter, VS Code, developer tools), Medium around 2026-12-08/10 via "Import a story". LinkedIn post Tue/Wed 9–11 AM IST. **Hashnode and Medium done 2026-12-13** (URLs in section 2). Medium username is now `@vinittailor` (released by Medium support from an old account on a former work email, 2026-12-13; the account was briefly `@vinittailor9901`). **LinkedIn post still to do** (Tue 15 / Wed 16 Dec, 9–11 AM IST, text in `linkedin-week1.md`). Drafts in `marketing\projects\tracecloak\blog\`: `hashnode-week1.md`, `medium-week1.md` (tables rewritten as lists, because Medium can't show tables), `linkedin-week1.md` (post text, links to Dev.to). Record the live URLs here once they're posted.
6. **Later:** buy a personal domain (e.g. `vinittailor.dev`) as the hub for all projects, then Search Console + Bing Webmaster verification, sitemap, IndexNow, `llms.txt`, and a pub.dev verified publisher. The user deferred this; don't push it.
7. **Later (owner's call, 2026-12-15): make this repo public, then add Dependabot and CI.** The owner is considering making the monorepo public for trust. Before flipping it: scan the full git history for secrets (not just the current files), check `docs/` for anything private, and decide what happens to the `tracecloak_flutter` mirror. After that, copy JankProof's setup: `.github/dependabot.yml` covering pub (`/packages/flutter-sdk`), npm, gradle and github-actions, grouped to about one PR per ecosystem per week, with `test`, `test_api`, `test_core` and `matcher` ignored for pub (pinned by the Flutter SDK; see JankProof DECISIONS 2026-12-15). Also add a CI workflow that tests every PR. Don't put Dependabot on the `tracecloak_flutter` mirror: merging there breaks `git subtree push`.
8. **New brand shipped with 0.1.5 (2026-12-30).** Still to do: set `brand/tracecloak-social-preview.png` as the GitHub social preview on both repos (Settings, Social preview).
9. **Optional:** `pip install geo-optimizer-skill` and run `geo audit --url <Dev.to post>`.

## 4. Release procedures that work

- **npm (account 2FA is a security key only, no TOTP):** `pnpm publish` fails with `ERR_PNPM_OTP_SECOND_CHALLENGE`. Instead, per package: `pnpm run build`, then `pnpm pack --pack-destination C:\Vicky\npm-release` (rewrites `workspace:*`), then the user runs `npm publish <file>.tgz --access public --auth-type=web` with npm ≥ 10 and approves in the browser. Publish `core` first. New versions can take a few minutes to stop returning 404. A 404 from `npm publish` itself means npm is logged out: run `npm login --auth-type=web`.
- **JetBrains:** in `packages/jetbrains-plugin`, `gradle test buildPlugin` (Gradle 8.x, JDK 17 or newer) writes `build/distributions/tracecloak-jetbrains-<version>.zip`. Release notes are in `plugin.xml` (`change-notes`).
- **VS Code / Open VSX:** `pnpm --filter tracecloak run package` writes `packages/vscode-extension/tracecloak-<version>.vsix`. Upload the same file to both. Release notes are in the extension's `CHANGELOG.md`.
- **pub.dev:** on the release branch (`docs/GIT_WORKFLOW.md`): bump `packages/flutter-sdk/pubspec.yaml` + `CHANGELOG.md`, `dart test`, `dart analyze`, `dart pub publish --dry-run`, commit, push the branch, subtree push to `flutter-public`, then the user runs `dart pub publish`, then the release branch is merged into `main`.
- **GitHub push protection** also blocks the fake test keys on `flutter-public`, once per key type. Check that each one contains `EXAMPLE`, open its link, choose "It's used in tests", then push again.
- **Commits:** the repo's own pre-commit hook scans staged files; `examples/` is skipped on purpose (fake demo keys). Never use `--no-verify`.

## 5. Known issues and open questions

- Stripe live rules need 24+ characters after `sk_live_`, so short demo keys are not masked by the rule.
- Some ordinary log text is masked, for example `session: started` and `?code=404` (listed in the 0.1.5 release notes).
- The OpenAI rule also matches `sk-...` right after an underscore. The JWT rule is slow (7 to 8 s) on a 200,000-character input built to be slow. Both are minor and not fixed.
- Move to 1.0.0 only after real-user feedback (all tools are 0.x on purpose).

## 6. How the user likes to work

- **Branches and releases follow `docs/GIT_WORKFLOW.md`** (since 2026-12-24): short-lived `<type>/<name>` branches, pull requests into `main`, `release/<version>` branches; release tags start with 0.1.5.
- Explain what each step does in plain terms; the user is learning publishing and SEO as we go.
- Ask before outward-facing actions (publishing, pushing to a new remote). The user runs publish commands that need their 2FA.
- **The user commits and pushes.** Make the changes, then hand over the exact git commands. Workspace-wide rules: `C:\Vicky\Projects\CONTEXT.md`.
- Public content: only public URLs (never the private `vinittailor/tracecloak` repo), only verified numbers with named sources, and apply the humanizer skill (no em dashes, no staged contrasts). Don't name employers or put contact details in public profiles unless asked.
- Windows: VS Code locks open folders, so folder renames and moves of open directories must be done by the user with VS Code closed. The LF/CRLF git warning is harmless.
