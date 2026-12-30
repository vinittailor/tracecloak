# Changelog

## 0.1.5 (2026-12-30)

### Now masked in debug console output and AI-safe copies
- Passwords inside URLs, such as `https://user:password@host`
- OAuth codes in URLs (`?code=...`)
- Values after `session` and `auth`, such as `session=abc123`
- Short Stripe test keys (`sk_test_...`)
- Private keys that are cut off before their END line

Some ordinary log text is masked too, for example `session: started` or `?code=404`.

### Added
- A switch for file checking. Turn it off with the eye button in the TraceCloak sidebar, from the Quick Fix menu on a warning, or with the `tracecloak.scanFiles` setting. It is on by default, and Debug Console masking keeps working when it is off.

### Fixed
- File and class names such as `TraceCloak-Agent-Build-Brief` are no longer flagged as secrets.

### Changed
- New icon.
- The detection rules now come from one list shared with the JetBrains, Flutter and npm packages.

Earlier versions have no changelog.
