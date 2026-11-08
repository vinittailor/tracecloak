package com.vibeshield.jetbrains

data class SecretRule(
    val id: String,
    val name: String,
    val category: String,
    val cwe: String,
    val regex: Regex,
    val prefix: String? = null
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
            id = "aws-access-key-id",
            name = "AWS Access Key ID",
            category = "cloud",
            cwe = "CWE-798",
            regex = Regex("""\b((?:AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16})\b""")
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
            id = "slack-bot-token",
            name = "Slack Bot Token",
            category = "auth",
            cwe = "CWE-798",
            regex = Regex("""\b(xoxb-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24})\b"""),
            prefix = "xoxb-"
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
            id = "database-connection-url",
            name = "Database Connection URL",
            category = "database",
            cwe = "CWE-798",
            regex = Regex("""\b((?:postgres|postgresql|mysql|mongodb|mongodb\+srv|redis|rediss|amqp|amqps)://[^:\s"']+:[^@\s"']+@[^/\s"']+(?:/[^\s"']*)?)\b""")
        )
    )
}

