package com.tracecloak.jetbrains

enum class MaskMode {
    OFF,
    PARTIAL,
    FULL;

    fun next(): MaskMode = when (this) {
        OFF -> PARTIAL
        PARTIAL -> FULL
        FULL -> OFF
    }

    fun displayName(): String = when (this) {
        OFF -> "Off"
        PARTIAL -> "Partial"
        FULL -> "Full"
    }
}

object Masker {
    private val knownPrefixes = Regex("^(sk_live_|rk_live_|pk_live_|sk-ant-|ghp_|gho_|github_pat_|xoxb-|xoxp-|AKIA|ASIA|AIza|eyJ)")

    fun partialMask(secret: String, prefix: String? = null): String {
        if (secret.isEmpty()) return ""
        if (secret.length <= 6) return "****"

        var p = prefix
        if (p == null) {
            val match = knownPrefixes.find(secret)
            if (match != null) {
                p = match.value
            }
        }

        if (p != null && secret.startsWith(p)) {
            val remaining = secret.substring(p.length)
            if (remaining.length <= 6) {
                return "$p****"
            }
            val suffix = remaining.takeLast(4)
            return "$p****$suffix"
        }

        if (secret.length <= 10) {
            return "${secret.take(2)}****${secret.takeLast(2)}"
        }

        return "${secret.take(4)}****${secret.takeLast(4)}"
    }

    /**
     * Full shape-preserving mask guaranteeing 0% character-level overlap for all alphanumeric characters.
     * Example: sk_live_51Hc29KJ8f3ks9fQ2 -> aa_aaaa_00aa00aa0a0aa0aa0
     */
    fun fullMask(secret: String): String {
        if (secret.isEmpty()) return ""

        val sb = StringBuilder(secret.length)
        for (ch in secret) {
            when {
                ch in 'a'..'z' || ch in 'A'..'Z' -> sb.append(if (ch == 'a' || ch == 'A') 'b' else 'a')
                ch in '0'..'9' -> sb.append(if (ch == '0') '1' else '0')
                ch in "_-.:/=+@ " -> sb.append(ch)
                else -> sb.append('*')
            }
        }
        return sb.toString()
    }

    fun mask(secret: String, mode: MaskMode, prefix: String? = null): String = when (mode) {
        MaskMode.OFF -> secret
        MaskMode.PARTIAL -> partialMask(secret, prefix)
        MaskMode.FULL -> fullMask(secret)
    }

    fun verifyZeroCharacterOverlap(raw: String, masked: String): Boolean {
        if (raw.length != masked.length) return false
        for (i in raw.indices) {
            val r = raw[i]
            val m = masked[i]
            if (r.isLetterOrDigit() && r.lowercaseChar() == m.lowercaseChar()) {
                return false
            }
        }
        return true
    }
}
