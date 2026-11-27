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
  },
  {
    id: 'google-api-key',
    name: 'Google API Key',
    description: 'Google Cloud / Firebase / Maps API key',
    category: 'cloud',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(AIza[0-9A-Za-z_-]{35})\\b',
    prefix: 'AIza',
  },
  {
    id: 'anthropic-api-key',
    name: 'Anthropic API Key',
    description: 'Anthropic Claude API key',
    category: 'ai',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(sk-ant-(?:api|admin)[0-9]{2}-[A-Za-z0-9_-]{20,})\\b',
    prefix: 'sk-ant-',
  },
  {
    id: 'openai-api-key',
    name: 'OpenAI API Key',
    description: 'OpenAI API key',
    category: 'ai',
    severity: 'high',
    confidence: 'confirmed',
    cwe: 'CWE-798',
    regex: '\\b(sk-(?!ant-)(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,})\\b',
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
  },
  {
    id: 'auth-header-value',
    name: 'Authorization Header Credential',
    description: 'Bearer, Basic, or Digest credential in logs',
    category: 'auth',
    severity: 'medium',
    confidence: 'heuristic',
    cwe: 'CWE-532',
    logOnly: true,
    regex: '\\b(?:Bearer|Basic|Digest)\\s+([A-Za-z0-9\\-._~+/]{4,}=*)',
    flags: 'i',
  },
  {
    id: 'sensitive-query-param',
    name: 'Sensitive URL Query Parameter',
    description: 'Credential or OTP in URL query string',
    category: 'auth',
    severity: 'medium',
    confidence: 'heuristic',
    cwe: 'CWE-532',
    logOnly: true,
    regex: '[?&;](?:access_token|refresh_token|id_token|api_?key|key|token|auth|password|pass|otp|pin|cvv|secret|client_secret|signature|sig|session_?id)=([^&\\s#"\'()<>\\[\\]{},]+)',
    flags: 'i',
  },
  {
    id: 'keyword-assignment',
    name: 'Secret Keyword Assignment',
    description: 'Password, OTP, PIN, CVV, token, or secret assignment in logs',
    category: 'generic',
    severity: 'medium',
    confidence: 'heuristic',
    cwe: 'CWE-532',
    logOnly: true,
    regex: '(?:pass(?:word|wd|phrase|code)?|pwd|otp|pin|cvv|cvc|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credentials?|session[_-]?id|cookie|authorization)(?:[_-]?(?:key|token|value|code))?["\']?\\s*[:=]\\s*["\']?(?:(?:Bearer|Basic|Digest)\\s+)?(?!(?:true|false|null|nil|none|undefined|string|boolean|bool|int|number|dynamic|object|void)(?![A-Za-z0-9_]))([^\\s"\',;&}\\])]{3,})',
    flags: 'i',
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

