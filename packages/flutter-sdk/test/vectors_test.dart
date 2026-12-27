import 'dart:convert';
import 'dart:io';

import 'package:test/test.dart';
import 'package:tracecloak/tracecloak.dart';

/// Runs the labelled examples shared with the TypeScript and Kotlin packages.
void main() {
  final vectors =
      (jsonDecode(File('test/fixtures/test-vectors.json').readAsStringSync())
              as List)
          .cast<Map<String, dynamic>>();
  bool detected(Map<String, dynamic> v) =>
      TraceCloak.redact(v['text'] as String) != v['text'];
  List<Object?> descriptions(Iterable<Map<String, dynamic>> items) =>
      [for (final v in items) v['description']];

  test('every secret is masked', () {
    expect(
        descriptions(
            vectors.where((v) => v['isSecret'] == true && !detected(v))),
        isEmpty);
  });

  test('nothing else is masked', () {
    expect(
        descriptions(
            vectors.where((v) => v['isSecret'] == false && detected(v))),
        isEmpty);
  });

  test('a password made of words is still a candidate secret', () {
    const token = 'Jumping-Wolves-Quickly-Vex-Bright-Fog';
    expect(isHighEntropyToken(token, contextPrefix: 'see '), isFalse);
    for (final context in ['dbPassword = "', '"signingSecret": "']) {
      expect(isHighEntropyToken(token, contextPrefix: context), isTrue,
          reason: context);
    }
  });

  test('"basic" and "digest" in ordinary text are not auth headers', () {
    expect(TraceCloak.redact('see the basic usage and digest mismatch notes'),
        'see the basic usage and digest mismatch notes');
  });
}
