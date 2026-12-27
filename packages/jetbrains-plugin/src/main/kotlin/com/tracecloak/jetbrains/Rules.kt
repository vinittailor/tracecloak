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
    /** Generated from `rules/default-rules.json`. */
    val defaultRules: List<SecretRule> = RulesGenerated.rules

    /**
     * Rules that report a leak in source code. Heuristics and Stripe test keys
     * (often placeholders such as `sk_test_yourkeyhere`) are for log redaction only.
     */
    val auditRules: List<SecretRule> = defaultRules.filter {
        !it.logOnly && it.confidence == Confidence.CONFIRMED && it.id != "stripe-test-key"
    }
}
