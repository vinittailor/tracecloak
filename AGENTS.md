# Instructions for AI Agents Working on TraceCloak

Welcome. This document contains standing, non-negotiable operational rules for every AI assistant working on this repository.

---

## 1. Start of Every Session
- **Read `docs/HANDOFF.md` first:** The short "where we stopped" note with pending tasks, release procedures that work, and the maintainer's working preferences.
- **Then read `docs/CONTEXT.md`:** Familiarize yourself with the current state of the codebase, recent additions, key architectural decisions, and open questions before making any assumptions or running commands.
- **Review `docs/TraceCloak-Agent-Build-Brief.md`:** Ensure all proposed actions align with the four core principles:
  1. *Zero custody*
  2. *Zero production footprint*
  3. *Local-first*
  4. *Language-agnostic core*

---

## 2. After Every Meaningful Change
- **Update `docs/CONTEXT.md`:** Reflect what now exists, what remains pending, updated research notes, and new open questions.
- **Update `docs/DECISIONS.md`:** Add an append-only entry for any non-trivial design, technical, or tooling choice made during the session. Include the date, status, decision, and concrete rationale. Never delete or edit historical entries.
- **Maintain Package Documentation:** Update the package's local `README.md` and include working examples for new APIs or modules.

---

## 3. Mandatory Research & Grounding
- **Do not invent patterns, APIs, or requirements from memory.**
- Before implementing any rule, engine feature, or IDE adapter, consult the **Research & grounding** section of `docs/TraceCloak-Agent-Build-Brief.md`:
  - Check actual pattern rulesets (Gitleaks, detect-secrets, TruffleHog) and verify their licenses.
  - Map audit findings to formal security standards (CWE-798, CWE-532, OWASP).
  - Verify live platform APIs (VS Code DAP `OutputEvent` / `DebugAdapterTracker`, JetBrains `ConsoleFilterProvider`, Dart VM Service).
- Record verified findings in `docs/CONTEXT.md` under Section 4 so subsequent sessions do not repeat research.

---

## 4. Test-Driven & Verification Discipline
- **No feature is complete without tests.**
- Write unit tests alongside implementation (not as an afterthought).
- Write integration tests wherever IDE APIs or protocol hooks are involved.
- Verify against the **Threat model & v1 security checklist** from the brief:
  - Assert zero character overlap in full-mask mode.
  - Assert zero persistence of raw secrets to disk or logs.
  - Ensure local APIs bind only to `127.0.0.1` and require token authentication.
  - Track false positives against a labeled corpus.

---

## 5. Git Workflow
- **Read `docs/GIT_WORKFLOW.md` before any git action.** Work on a `<type>/<short-name>` branch, never on `main`. Commit messages follow Conventional Commits with the package as scope.
- AI assistants never commit or push unless the maintainer asks in that session, and never merge, tag, publish or use `--no-verify`. No AI attribution (`Co-Authored-By` or similar) in commits, pull requests or files.
