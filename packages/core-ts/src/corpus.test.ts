import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RedactionEngine } from './engine.js';

interface CorpusItem {
  text: string;
  isSecret: boolean;
  description: string;
}

export const LABELED_CORPUS: CorpusItem[] = [
  // --- True Positives (Known Secrets) ---
  { text: 'sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890', isSecret: true, description: 'Stripe Secret Key' },
  { text: 'rk_live_EXAMPLEkey1239fQ2ABCDEF1234567890', isSecret: true, description: 'Stripe Restricted Key' },
  { text: 'pk_live_EXAMPLEkey1239fQ2ABCDEF1234567890', isSecret: true, description: 'Stripe Publishable Key' },
  { text: 'AKIAIOSFODNN7EXAMPLE', isSecret: true, description: 'AWS Access Key ID' },
  { text: 'ASIAIOSFODNN7EXAMPLE', isSecret: true, description: 'AWS STS Temp Key' },
  { text: 'aws_secret_access_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"', isSecret: true, description: 'AWS Secret Key' },
  { text: 'ghp_EXAMPLEtokenNotReal0123456789abc8B4a', isSecret: true, description: 'GitHub PAT' },
  { text: 'gho_EXAMPLEtokenNotReal0123456789abc8B4a', isSecret: true, description: 'GitHub OAuth Token' },
  { text: 'github_pat_EXAMPLE110123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_abcdefg', isSecret: true, description: 'GitHub Fine-Grained PAT' },
  { text: 'xoxb-123456789012-123456789012-EXAMPLEhijklmnopqrstuvwx', isSecret: true, description: 'Slack Bot Token' },
  { text: 'xoxp-123456789012-123456789012-EXAMPLEhijklmnopqrstuvwx', isSecret: true, description: 'Slack User Token' },
  { text: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.EXAMPLEJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c', isSecret: true, description: 'JWT Token' },
  { text: 'postgres://admin:superSecretPass123@localhost:5432/production_db', isSecret: true, description: 'Postgres Connection URI' },
  { text: 'mongodb+srv://root:clusterAdminPass99@cluster0.mongodb.net/app', isSecret: true, description: 'MongoDB Connection URI' },
  { text: 'redis://default:redissecret1234@redis-cache.internal:6379', isSecret: true, description: 'Redis Connection URI' },
  { text: 'apiKey = "a8f9c0e2d4b6a8f9c0e2d4b6a8f9"', isSecret: true, description: 'Generic API Key Assignment' },
  { text: 'secret_key: "k9F#mP2$xL8vR4tY7bN1cQ5jW3hG0sD6"', isSecret: true, description: 'Generic Secret Assignment' },
  { text: '-----BEGIN RSA PRIVATE KEY-----\nEXAMPLEkeyNotReal4m29fk3j92k3fkj2039fk0239fk2039fk0293fk0293fk0293fk\n-----END RSA PRIVATE KEY-----', isSecret: true, description: 'PEM Private Key' },
  { text: 'qK9zW1xL8mP3vR6tY4bN7cQ2jF5hG0sD', isSecret: true, description: 'High Entropy 32-char Random Token' },
  { text: 'Bearer sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890', isSecret: true, description: 'Bearer Stripe Token' },

  // --- True Negatives (Known Non-Secrets) ---
  { text: '123e4567-e89b-12d3-a456-426614174000', isSecret: false, description: 'UUID v4' },
  { text: 'c73bcd81-66f1-4bb2-bc3d-24e6c8028ff7', isSecret: false, description: 'UUID Lowercase' },
  { text: 'https://api.github.com/users/octocat/repos', isSecret: false, description: 'Standard Public URL' },
  { text: 'http://localhost:3000/dashboard?view=grid', isSecret: false, description: 'Local URL' },
  { text: '4f9a12c8b1234567890abcdef1234567890abcde', isSecret: false, description: 'Git Commit SHA-1' },
  { text: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', isSecret: false, description: 'Empty String SHA-256' },
  { text: 'const authenticationController = new AuthenticationController();', isSecret: false, description: 'Standard Code Identifier' },
  { text: 'function handleUserAuthenticationTokenRefresh() {}', isSecret: false, description: 'Function Identifier' },
  { text: 'User successfully logged in with username: alice_smith', isSecret: false, description: 'Log Line' },
  { text: 'Total items processed: 1048576, duration: 423ms', isSecret: false, description: 'Metrics Log' },
  { text: 'package.json dependencies updated to version 2.4.1', isSecret: false, description: 'Package Log' },
  { text: '00000000000000000000000000000000', isSecret: false, description: 'Hex Zero Padding' },
  { text: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', isSecret: false, description: 'Repeated Low Entropy String' },
  { text: 'The quick brown fox jumps over the lazy dog', isSecret: false, description: 'Natural English Text' },
  { text: 'SELECT id, name, email FROM users WHERE active = true;', isSecret: false, description: 'SQL Query' },
  { text: 'git push origin main --force-with-lease', isSecret: false, description: 'Git Command' },
  { text: 'docker run -d -p 8080:80 nginx:alpine', isSecret: false, description: 'Docker Command' },
  { text: 'rgba(255, 255, 255, 0.85)', isSecret: false, description: 'CSS RGBA String' },
  { text: 'Content-Type: application/json; charset=utf-8', isSecret: false, description: 'HTTP Header' },
  { text: '2026-11-08T12:00:00.000Z', isSecret: false, description: 'ISO 8601 Timestamp' },
];

describe('Labeled Corpus Precision & Recall Benchmark', () => {
  const engine = new RedactionEngine({ defaultMode: 'partial' });

  test('benchmarks detection metrics against labeled corpus', () => {
    let truePositives = 0;
    let falsePositives = 0;
    let trueNegatives = 0;
    let falseNegatives = 0;

    for (const item of LABELED_CORPUS) {
      const result = engine.redact(item.text);
      const detected = result.redactedCount > 0;

      if (item.isSecret) {
        if (detected) {
          truePositives++;
        } else {
          falseNegatives++;
          console.error(`[Recall Miss / FN] Expected secret: "${item.description}" -> "${item.text}"`);
        }
      } else {
        if (detected) {
          falsePositives++;
          console.error(`[Precision Miss / FP] Unexpected secret flag: "${item.description}" -> "${item.text}"`);
        } else {
          trueNegatives++;
        }
      }
    }

    const precision = truePositives / (truePositives + falsePositives);
    const recall = truePositives / (truePositives + falseNegatives);
    const falsePositiveRate = falsePositives / (falsePositives + trueNegatives);

    console.log('\n--- Labeled Corpus Benchmark Results ---');
    console.log(`Corpus Size:          ${LABELED_CORPUS.length}`);
    console.log(`True Positives (TP):  ${truePositives}`);
    console.log(`True Negatives (TN):  ${trueNegatives}`);
    console.log(`False Positives (FP): ${falsePositives}`);
    console.log(`False Negatives (FN): ${falseNegatives}`);
    console.log(`Precision:            ${(precision * 100).toFixed(1)}%`);
    console.log(`Recall:               ${(recall * 100).toFixed(1)}%`);
    console.log(`False Positive Rate:  ${(falsePositiveRate * 100).toFixed(1)}%\n`);

    // Threat model quality bar:
    // Recall >= 95% (catches almost all real secrets)
    // Precision >= 95% (does not annoy developers with false alarms)
    // False Positive Rate <= 5%
    assert.ok(recall >= 0.95, `Recall ${(recall * 100).toFixed(1)}% must be >= 95%`);
    assert.ok(precision >= 0.95, `Precision ${(precision * 100).toFixed(1)}% must be >= 95%`);
    assert.ok(falsePositiveRate <= 0.05, `False Positive Rate ${(falsePositiveRate * 100).toFixed(1)}% must be <= 5%`);
  });
});

