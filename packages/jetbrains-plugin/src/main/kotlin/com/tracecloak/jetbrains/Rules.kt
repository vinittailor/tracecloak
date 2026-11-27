package com.tracecloak.jetbrains

enum class Confidence(val weight: Int) {
    CONFIRMED(3),
    HEURISTIC(2),
    ENTROPY(1)
}

data class SecretRule(
    val id: String,
    val name: String,
    val category: String,
    val cwe: String,
    val regex: Regex,
    val prefix: String? = null,
    val confidence: Confidence = Confidence.CONFIRMED,
    val logOnly: Boolean = false
)

object Rules {
    val defaultRules = listOf(
        SecretRule(
            id = "stripe-secret-key",
            name = "Stripe Live Secret Key",
            category = "payment",
            cwe = "CWE-798",
            regex = Regex("""\b(sk_live_[0-9a-zA-Z]{24,})\b"""),
            prefix = "sk_live_"
        ),
        SecretRule(
            id = "stripe-restricted-key",
            name = "Stripe Live Restricted Key",
            category = "payment",
            cwe = "CWE-798",
            regex = Regex("""\b(rk_live_[0-9a-zA-Z]{24,})\b"""),
            prefix = "rk_live_"
        ),
        SecretRule(
            id = "stripe-publishable-key",
            name = "Stripe Live Publishable Key",
            category = "payment",
            cwe = "CWE-798",
            regex = Regex("""\b(pk_live_[0-9a-zA-Z]{24,})\b"""),
            prefix = "pk_live_"
        ),
        SecretRule(
            id = "aws-access-key-id",
            name = "AWS Access Key ID",
            category = "cloud",
            cwe = "CWE-798",
            regex = Regex("""\b((?:A3T[A-Z0-9]|AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16})\b""")
        ),
        SecretRule(
            id = "aws-secret-access-key",
            name = "AWS Secret Access Key",
            category = "cloud",
            cwe = "CWE-798",
            regex = Regex("""(?:aws_secret_access_key|aws_secret_key|secret_access_key)["']?\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})(?![A-Za-z0-9/+=])""", RegexOption.IGNORE_CASE)
        ),
        SecretRule(
            id = "google-api-key",
            name = "Google API Key",
            category = "cloud",
            cwe = "CWE-798",
            regex = Regex("""\b(AIza[0-9A-Za-z_-]{35})\b"""),
            prefix = "AIza"
        ),
        SecretRule(
            id = "anthropic-api-key",
            name = "Anthropic API Key",
            category = "ai",
            cwe = "CWE-798",
            regex = Regex("""\b(sk-ant-(?:api|admin)[0-9]{2}-[A-Za-z0-9_-]{20,})\b"""),
            prefix = "sk-ant-"
        ),
        SecretRule(
            id = "openai-api-key",
            name = "OpenAI API Key",
            category = "ai",
            cwe = "CWE-798",
            regex = Regex("""\b(sk-(?!ant-)(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,})\b""")
        ),
        SecretRule(
            id = "github-pat",
            name = "GitHub Personal Access Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b(ghp_[0-9a-zA-Z]{36})\b"""),
            prefix = "ghp_"
        ),
        SecretRule(
            id = "github-oauth-token",
            name = "GitHub OAuth Access Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b((?:gho|ghu|ghs|ghr)_[0-9a-zA-Z]{36})\b""")
        ),
        SecretRule(
            id = "github-fine-grained-pat",
            name = "GitHub Fine-Grained Personal Access Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b(github_pat_[0-9a-zA-Z_]{82})\b"""),
            prefix = "github_pat_"
        ),
        SecretRule(
            id = "slack-bot-token",
            name = "Slack Bot Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b(xoxb-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24})\b"""),
            prefix = "xoxb-"
        ),
        SecretRule(
            id = "slack-user-token",
            name = "Slack User Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b(xox[aprseo]-[0-9A-Za-z-]{10,})\b""")
        ),
        SecretRule(
            id = "jwt-token",
            name = "JSON Web Token (JWT)",
            category = "auth",
            cwe = "CWE-532",
            regex = Regex("""\b(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b"""),
            prefix = "eyJ"
        ),
        SecretRule(
            id = "private-key-block",
            name = "Private Key Block",
            category = "crypto",
            cwe = "CWE-798",
            regex = Regex("""-----BEGIN[ A-Z0-9_-]{0,100}PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END[ A-Z0-9_-]{0,100}PRIVATE KEY(?: BLOCK)?-----|$)""")
        ),
        SecretRule(
            id = "database-connection-url",
            name = "Database Connection URL",
            category = "database",
            cwe = "CWE-798",
            regex = Regex("""\b((?:postgres|postgresql|mysql|mongodb|mongodb\+srv|redis|rediss|amqp|amqps)://[^:\s"']+:[^@\s"']+@[^/\s"']+(?:/[^\s"']*)?)\b""")
        ),
        // ---- Log-only heuristics ---------------------------------------------
        SecretRule(
            id = "auth-header-value",
            name = "Authorization Header Credential",
            category = "auth",
            cwe = "CWE-532",
            regex = Regex("""\b(?:Bearer|Basic|Digest)\s+([A-Za-z0-9\-._~+/]{4,}=*)""", RegexOption.IGNORE_CASE),
            confidence = Confidence.HEURISTIC,
            logOnly = true
        ),
        SecretRule(
            id = "sensitive-query-param",
            name = "Sensitive URL Query Parameter",
            category = "auth",
            cwe = "CWE-532",
            regex = Regex("""[?&;](?:access_token|refresh_token|id_token|api_?key|key|token|auth|password|pass|otp|pin|cvv|secret|client_secret|signature|sig|session_?id)=([^&\s#"'()<>\[\]{},]+)""", RegexOption.IGNORE_CASE),
            confidence = Confidence.HEURISTIC,
            logOnly = true
        ),
        SecretRule(
            id = "keyword-assignment",
            name = "Secret Keyword Assignment",
            category = "generic",
            cwe = "CWE-532",
            regex = Regex(
                """(?:pass(?:word|wd|phrase|code)?|pwd|otp|pin|cvv|cvc|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credentials?|session[_-]?id|cookie|authorization)(?:[_-]?(?:key|token|value|code))?["']?\s*[:=]\s*["']?(?:(?:Bearer|Basic|Digest)\s+)?(?!(?:true|false|null|nil|none|undefined|string|boolean|bool|int|number|dynamic|object|void)(?![A-Za-z0-9_]))([^\s"',;&}\])]{3,})""",
                RegexOption.IGNORE_CASE
            ),
            confidence = Confidence.HEURISTIC,
            logOnly = true
        )
    )

    val auditRules: List<SecretRule> = defaultRules.filter { !it.logOnly }
}
