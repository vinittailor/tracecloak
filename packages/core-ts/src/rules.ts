import { SecretRule } from './types.js';

export const DEFAULT_RULES: SecretRule[] = [
  {
    id: 'stripe-secret-key',
    name: 'Stripe Live Secret Key',
    description: 'Standard live secret key for Stripe payment processing',
    category: 'payment',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(sk_live_[0-9a-zA-Z]{24,})\\b',
    prefix: 'sk_live_',
    examples: {
      match: ['sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'],
      noMatch: ['sk_test_51Hc29KJ8f3ks9fQ2', 'my_stripe_var'],
    },
  },
  {
    id: 'stripe-restricted-key',
    name: 'Stripe Live Restricted Key',
    description: 'Restricted live secret key for Stripe API permissions',
    category: 'payment',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(rk_live_[0-9a-zA-Z]{24,})\\b',
    prefix: 'rk_live_',
    examples: {
      match: ['rk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'],
      noMatch: ['rk_test_51Hc29KJ8f3ks9fQ2'],
    },
  },
  {
    id: 'stripe-publishable-key',
    name: 'Stripe Live Publishable Key',
    description: 'Live publishable key for Stripe API',
    category: 'payment',
    severity: 'medium',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(pk_live_[0-9a-zA-Z]{24,})\\b',
    prefix: 'pk_live_',
    examples: {
      match: ['pk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'],
      noMatch: ['pk_test_51Hc29KJ8f3ks9fQ2'],
    },
  },
  {
    id: 'aws-access-key-id',
    name: 'AWS Access Key ID',
    description: 'Identifier for AWS IAM user or STS temporary credentials',
    category: 'cloud',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b((?:AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16})\\b',
    examples: {
      match: ['AKIAIOSFODNN7EXAMPLE', 'ASIAIOSFODNN7EXAMPLE'],
      noMatch: ['AKIA123', 'BKIAIOSFODNN7EXAMPLE'],
    },
  },
  {
    id: 'aws-secret-access-key',
    name: 'AWS Secret Access Key',
    description: 'Secret key associated with an AWS Access Key ID',
    category: 'cloud',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '(?i)\\b(?:aws_secret_access_key|aws_secret_key|secret_access_key)\\s*[:=]\\s*[\'"]?([A-Za-z0-9/+=]{40})[\'"]?\\b',
    flags: 'i',
    examples: {
      match: ["aws_secret_access_key = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'"],
      noMatch: ["aws_secret_access_key = 'short'"],
    },
  },
  {
    id: 'github-pat',
    name: 'GitHub Personal Access Token',
    description: 'Classic personal access token for GitHub',
    category: 'auth',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(ghp_[0-9a-zA-Z]{36})\\b',
    prefix: 'ghp_',
    examples: {
      match: ['ghp_16C7e42F292c6912E7710c838347Ae178B4a'],
      noMatch: ['ghp_short'],
    },
  },
  {
    id: 'github-oauth-token',
    name: 'GitHub OAuth Access Token',
    description: 'OAuth token for GitHub applications',
    category: 'auth',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(gho_[0-9a-zA-Z]{36})\\b',
    prefix: 'gho_',
    examples: {
      match: ['gho_16C7e42F292c6912E7710c838347Ae178B4a'],
      noMatch: ['gho_invalid'],
    },
  },
  {
    id: 'github-fine-grained-pat',
    name: 'GitHub Fine-Grained Personal Access Token',
    description: 'Fine-grained token for scoped GitHub resource access',
    category: 'auth',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(github_pat_[0-9a-zA-Z_]{82})\\b',
    prefix: 'github_pat_',
    examples: {
      match: ['github_pat_11AAAAAAA0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_abcdefg'],
      noMatch: ['github_pat_short'],
    },
  },
  {
    id: 'slack-bot-token',
    name: 'Slack Bot Token',
    description: 'Bot authentication token for Slack API',
    category: 'auth',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(xoxb-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24})\\b',
    prefix: 'xoxb-',
    examples: {
      match: ['xoxb-123456789012-123456789012-abcdefghijklmnopqrstuvwx'],
      noMatch: ['xoxb-short'],
    },
  },
  {
    id: 'slack-user-token',
    name: 'Slack User Token',
    description: 'User authentication token for Slack workspace',
    category: 'auth',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(xoxp-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24,32})\\b',
    prefix: 'xoxp-',
    examples: {
      match: ['xoxp-123456789012-123456789012-abcdefghijklmnopqrstuvwx'],
      noMatch: ['xoxp-invalid'],
    },
  },
  {
    id: 'jwt-token',
    name: 'JSON Web Token (JWT)',
    description: 'Standard signed/encrypted JSON Web Token',
    category: 'auth',
    severity: 'medium',
    confidence: 'confirmed',
    cwe: 'CWE-532',
    regex: '\\b(eyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,})\\b',
    prefix: 'eyJ',
    examples: {
      match: ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'],
      noMatch: ['eyJshort.not.jwt'],
    },
  },
  {
    id: 'private-key-block',
    name: 'Private Key Block',
    description: 'PEM formatted RSA, EC, DSA, OpenSSH, or PGP private key',
    category: 'crypto',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----[\\s\\S]*?-----END (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----',
    examples: {
      match: ['-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA04m...\n-----END RSA PRIVATE KEY-----'],
      noMatch: ['-----BEGIN CERTIFICATE-----\nMII...\n-----END CERTIFICATE-----'],
    },
  },
  {
    id: 'database-connection-url',
    name: 'Database Connection URL with Credentials',
    description: 'Database URI containing embedded username and password',
    category: 'database',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b((?:postgres|postgresql|mysql|mongodb|mongodb\\+srv|redis|rediss|amqp|amqps):\\/\\/[^:\\s"\']+:[^@\\s"\']+@[^/\\s"\']+(?:\\/[^\\s"\']*)?)\\b',
    examples: {
      match: ['postgres://admin:secret123@localhost:5432/mydb', 'mongodb+srv://root:supersecret@cluster.mongodb.net/app'],
      noMatch: ['postgres://localhost:5432/mydb', 'https://example.com/api'],
    },
  },
  {
    id: 'generic-api-key-assignment',
    name: 'Generic Secret/Key Assignment',
    description: 'Variable assignment heuristically identified as an API key, token, or secret',
    category: 'generic',
    severity: 'medium',
    confidence: 'heuristic',
    cwe: 'CWE-798',
    regex: '(?i)\\b(?:api[_-]?key|auth[_-]?token|access[_-]?token|secret[_-]?key|client[_-]?secret)\\s*[:=]\\s*[\'"]([A-Za-z0-9_\\-.~+=]{16,})[\'"]',
    flags: 'i',
    examples: {
      match: ['apiKey = "a8f9c0e2d4b6a8f9c0e2d4b6a8f9"', "secret_key: 'super_secret_value_12345'"],
      noMatch: ['apiKey = "short"', 'key = 12345'],
    },
  },
];

export interface CompiledRule {
  rule: SecretRule;
  regex: RegExp;
}

export function compileRule(rule: SecretRule): CompiledRule {
  // Strip inline (?i) flag if present for JS RegExp compatibility
  let pattern = rule.regex;
  let flags = rule.flags || '';

  if (pattern.startsWith('(?i)')) {
    pattern = pattern.substring(4);
    if (!flags.includes('i')) {
      flags += 'i';
    }
  }

  // Ensure global flag for multi-match scanning
  if (!flags.includes('g')) {
    flags += 'g';
  }

  return {
    rule,
    regex: new RegExp(pattern, flags),
  };
}

