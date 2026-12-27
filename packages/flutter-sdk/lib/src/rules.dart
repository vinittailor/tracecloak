/// Canonical secret pattern rules for Dart/Flutter SDK, mirrored from /rules/.
///
/// Provider patterns are adapted from gitleaks `config/gitleaks.toml`
/// (MIT licence, verified 2026-11-21) and widened where redaction should
/// prefer recall over precision. All rules map to CWE-798 (hard-coded
/// credentials) or CWE-532 (sensitive information in log files).
library;

import 'rules.generated.dart';

/// Rule confidence: the pattern identifies a specific credential format.
const String kConfidenceConfirmed = 'confirmed';

/// Rule confidence: the pattern relies on context (keywords, URL syntax).
/// Used for log redaction, but not reported as a confirmed leak by the CLI,
/// because in source code these usually match variable references.
const String kConfidenceHeuristic = 'heuristic';

class DartSecretRule {
  final String id;
  final String name;
  final String category;
  final String cwe;

  /// Pattern to match. If it has a capture group, only group 1 is masked;
  /// otherwise the whole match is masked.
  final RegExp regex;

  /// Provider prefix kept visible in partial mode (e.g. `sk_live_`).
  final String? prefix;

  /// [kConfidenceConfirmed] (default) or [kConfidenceHeuristic].
  final String confidence;

  const DartSecretRule({
    required this.id,
    required this.name,
    required this.category,
    required this.cwe,
    required this.regex,
    this.prefix,
    this.confidence = kConfidenceConfirmed,
  });
}

/// Built-in rules, generated from `rules/default-rules.json`.
final List<DartSecretRule> defaultDartRules = generatedDartRules;
