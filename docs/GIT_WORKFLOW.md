# Git workflow

How changes get into TraceCloak and how releases are cut. One maintainer, a public monorepo (`origin`) and a public mirror of the Flutter package (`flutter-public`). The rules are taken from how large projects work (Flutter, VS Code, Kubernetes) and cut down to what one person needs.

## The rules

1. **`main` always works.** Every commit on `main` builds and passes all tests. Nobody works directly on `main`, and nobody force-pushes it.
2. **Every change gets a short-lived branch** named `<type>/<short-name>` in lowercase kebab case. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`. Examples: `fix/rule-alignment`, `feat/ai-agent-guard`. Merge it within days, not weeks.
3. **Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):** `type(scope): what changed`. Scopes are the packages: `core`, `node-sdk`, `console`, `vscode`, `jetbrains`, `flutter`, `rules`. Examples: `fix(core): stop flagging word-joined names`, `docs: add git workflow rules`. A breaking change adds `!` (`feat(core)!: ...`) and a `BREAKING CHANGE:` line.
4. **A branch merges into `main` through a pull request on GitHub**, merged by the maintainer, only when the `Tests` workflow is green and the maintainer has tried the change.
5. **Releases get a release branch.** When `main` holds everything for a release, cut `release/<version>` from it (for example `release/0.1.5`). Only fixes go on that branch. Publish from it, then merge it back into `main` and delete it. Tag each published package on that branch (`vscode-v0.1.5`, `flutter-v0.1.3`, ...), starting with the 0.1.5 release; each package's changelog records what earlier versions contained.
6. **A fix for a released version lands on `main` first**, then is cherry-picked onto the release branch (the Flutter and Kubernetes rule). Features are never added to a release branch.
7. **The public `tracecloak_flutter` mirror is pushed only from a release branch whose tests pass**, right before `dart pub publish`, so the mirror always matches what pub.dev has:
   `git subtree push --prefix=packages/flutter-sdk flutter-public main`
8. **AI assistants** may create branches and edit files. They never commit or push unless the maintainer asks in that session, never merge, tag or publish, never use `--no-verify`, and never add AI attribution (`Co-Authored-By` lines or similar) to commits, pull requests or files.

## A release, start to finish

```
git switch main && git pull
git switch -c fix/rule-alignment        # work, commit, push
# open a pull request, wait for green Tests, merge on GitHub
git switch main && git pull
git switch -c release/0.1.5             # bump versions, changelogs
# build, try it, publish each package (docs/HANDOFF.md section 4)
git push -u origin release/0.1.5
# pull request release/0.1.5 -> main, merge, delete the branch
```

## Sources

- Flutter: [release process](https://github.com/flutter/flutter/wiki/Release-process) and [cherry-pick process](https://github.com/flutter/flutter/wiki/Flutter-Cherrypick-Process)
- VS Code: [release process](https://github.com/microsoft/vscode/wiki/Release-Process)
- Kubernetes: [patch releases](https://kubernetes.io/releases/patch-releases/)
- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
