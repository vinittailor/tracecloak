package com.tracecloak.jetbrains

import java.util.concurrent.CopyOnWriteArraySet
import kotlin.math.log2

data class RedactionMatch(
    val start: Int,
    val end: Int,
    val ruleId: String,
    val ruleName: String,
    val cwe: String,
    val confidence: Confidence,
    val prefix: String? = null
)

data class RedactionResult(
    val text: String,
    val redactedCount: Int
)

object Entropy {
    private val hexRegex = Regex("^[0-9a-fA-F]+$")
    private val base64Regex = Regex("^[0-9a-zA-Z+/=_-]+$")
    private val uuidRegex = Regex("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", RegexOption.IGNORE_CASE)
    private val kebabRegex = Regex("^[a-z0-9]+(?:-[a-z0-9]+)+$")
    private val upperSnakeRegex = Regex("^[A-Z0-9]+(?:_[A-Z0-9]+)+$")
    private val camelCaseRegex = Regex("^[a-z]{2,}(?:[A-Z][a-z]+)+$")
    private val pascalCaseRegex = Regex("^(?:[A-Z]{1,5}[a-z]+){2,}[A-Z]?$")
    private val wordPartRegex = Regex("^(?:[A-Z][a-z]+|[a-z]+|[A-Z]{2,})(?:[A-Z][a-z]+)*$")
    // A passphrase looks like a name, so names are only trusted away from these keys.
    private val secretKeyContext = Regex("""(?:secret|api[_-]?key|token|auth|password|pwd|credential|private[_-]?key)["']?\s*[:=]""", RegexOption.IGNORE_CASE)
    private val validEqualsRegex = Regex("^[^=]+={0,2}$")
    private val sriPrefixRegex = Regex("^(?:sha256|sha384|sha512)-", RegexOption.IGNORE_CASE)
    private val sriContextRegex = Regex("(?:sha256|sha384|sha512)-[A-Za-z0-9+/=_-]*$", RegexOption.IGNORE_CASE)
    private val dataImgRegex = Regex("data:image/[a-zA-Z+]+;base64,$", RegexOption.IGNORE_CASE)
    private val secretKeywordPrefix = Regex("(?:secret|api[_-]?key|token|auth|password|pwd|credential|private[_-]?key)\\s*[:=]", RegexOption.IGNORE_CASE)
    private val tokenRegex = Regex("""\b[A-Za-z0-9_=-]{16,}\b""")

    fun shannon(str: String): Double {
        if (str.isEmpty()) return 0.0
        val counts = HashMap<Char, Int>()
        for (c in str) {
            counts[c] = (counts[c] ?: 0) + 1
        }
        var h = 0.0
        val len = str.length.toDouble()
        for (count in counts.values) {
            val p = count / len
            h -= p * log2(p)
        }
        return h
    }

    /**
     * Checks for names made of words joined by `-` or `_`, such as
     * `TraceCloak-Agent-Build-Brief` or `User_Profile_Card`. A digit in any part
     * makes it a candidate secret again.
     */
    fun isWordJoinedIdentifier(token: String): Boolean {
        val parts = token.split('-', '_')
        return parts.size >= 2 && parts.all { wordPartRegex.matches(it) }
    }

    fun isHighEntropy(token: String, contextPrefix: String = "", minLength: Int = 20): Boolean {
        if (token.length < minLength) return false
        if (token.all { it.isDigit() }) return false
        if (token.all { it.isLetter() } && token.lowercase() == token) return false
        if (camelCaseRegex.matches(token)) return false
        if (pascalCaseRegex.matches(token)) return false
        if (kebabRegex.matches(token)) return false
        if (upperSnakeRegex.matches(token)) return false
        if (isWordJoinedIdentifier(token) && !secretKeyContext.containsMatchIn(contextPrefix)) return false
        if (!validEqualsRegex.matches(token)) return false
        if (contextPrefix.endsWith("--")) return false
        if (uuidRegex.matches(token)) return false

        if (hexRegex.matches(token) && token.length in setOf(32, 40, 64, 128)) {
            if (!secretKeywordPrefix.containsMatchIn(contextPrefix)) {
                return false
            }
        }

        val h = shannon(token)
        return when {
            hexRegex.matches(token) -> token.length >= 32 && h >= 3.5
            base64Regex.matches(token) -> token.length >= 20 && h >= 4.1
            else -> false
        }
    }

    fun scan(text: String, minLength: Int = 20): List<IntRange> {
        val hits = ArrayList<IntRange>()
        for (m in tokenRegex.findAll(text)) {
            val raw = m.value
            val trimmed = raw.trim('_', '=', '-')
            if (trimmed.length < minLength) continue
            val offset = raw.indexOf(trimmed).coerceAtLeast(0)
            val start = m.range.first + offset
            val end = start + trimmed.length
            val contextPrefix = text.substring((start - 100).coerceAtLeast(0), start)
            if (dataImgRegex.containsMatchIn(contextPrefix)) continue
            if (sriPrefixRegex.containsMatchIn(trimmed) || sriContextRegex.containsMatchIn(contextPrefix)) continue
            if (isHighEntropy(trimmed, contextPrefix, minLength)) {
                hits.add(start until end)
            }
        }
        return hits
    }
}

class RedactionEngine(
    @Volatile var mode: MaskMode = MaskMode.PARTIAL
) {
    private val exactMatches = CopyOnWriteArraySet<String>()
    private val sensitiveKeys = CopyOnWriteArraySet<String>()
    @Volatile private var sensitiveKeysRegex: Regex? = null

    fun addExactMatches(secrets: Iterable<String>) {
        for (s in secrets) {
            val t = s.trim()
            if (t.length >= 4) exactMatches.add(t)
        }
    }

    fun clearExactMatches() {
        exactMatches.clear()
    }

    fun addSensitiveKeys(keys: Iterable<String>) {
        var changed = false
        for (k in keys) {
            val n = k.trim().lowercase()
            if (n.isNotEmpty() && sensitiveKeys.add(n)) {
                changed = true
            }
        }
        if (changed) sensitiveKeysRegex = null
    }

    fun setSensitiveKeys(keys: Iterable<String>) {
        sensitiveKeys.clear()
        sensitiveKeysRegex = null
        addSensitiveKeys(keys)
    }

    fun clearSensitiveKeys() {
        sensitiveKeys.clear()
        sensitiveKeysRegex = null
    }

    private fun getKeysRegex(): Regex? {
        if (sensitiveKeys.isEmpty()) return null
        sensitiveKeysRegex?.let { return it }
        val escaped = sensitiveKeys.joinToString("|") { Regex.escape(it) }
        val compiled = Regex(
            """(?:["']?(?:$escaped)["']?\s*[:=]\s*(?:"([^"]*)"|'([^']*)'|([^\s"',;&}\])]+)))""",
            RegexOption.IGNORE_CASE
        )
        sensitiveKeysRegex = compiled
        return compiled
    }

    fun redact(text: String, overrideMode: MaskMode? = null): RedactionResult {
        val activeMode = overrideMode ?: mode
        if (text.isEmpty() || activeMode == MaskMode.OFF) {
            return RedactionResult(text, 0)
        }

        val candidates = ArrayList<RedactionMatch>()

        // 1. Exact matches
        for (secret in exactMatches) {
            var idx = text.indexOf(secret)
            while (idx >= 0) {
                candidates.add(
                    RedactionMatch(
                        start = idx,
                        end = idx + secret.length,
                        ruleId = "exact-match",
                        ruleName = "Exact Environment Secret",
                        cwe = "CWE-798",
                        confidence = Confidence.CONFIRMED
                    )
                )
                idx = text.indexOf(secret, idx + secret.length)
            }
        }

        // 2. Pattern rules
        for (rule in Rules.defaultRules) {
            for (m in rule.regex.findAll(text)) {
                val g1 = if (m.groups.size > 1) m.groups[1] else null
                val start = g1?.range?.first ?: m.range.first
                val end = if (g1 != null) g1.range.last + 1 else m.range.last + 1
                if (end > start) {
                    candidates.add(
                        RedactionMatch(
                            start = start,
                            end = end,
                            ruleId = rule.id,
                            ruleName = rule.name,
                            cwe = rule.cwe,
                            confidence = rule.confidence,
                            prefix = rule.prefix
                        )
                    )
                }
            }
        }

        // 3. Custom sensitiveKeys
        getKeysRegex()?.let { regex ->
            for (m in regex.findAll(text)) {
                val g = (1..3).firstNotNullOfOrNull { i ->
                    val grp = if (m.groups.size > i) m.groups[i] else null
                    if (grp != null && grp.value.isNotEmpty()) grp else null
                } ?: continue
                candidates.add(
                    RedactionMatch(
                        start = g.range.first,
                        end = g.range.last + 1,
                        ruleId = "custom-sensitive-key",
                        ruleName = "Custom Sensitive Key",
                        cwe = "CWE-532",
                        confidence = Confidence.CONFIRMED
                    )
                )
            }
        }

        // 4. Entropy fallback
        for (range in Entropy.scan(text)) {
            candidates.add(
                RedactionMatch(
                    start = range.first,
                    end = range.last + 1,
                    ruleId = "high-entropy-token",
                    ruleName = "High Shannon Entropy Secret",
                    cwe = "CWE-798",
                    confidence = Confidence.ENTROPY
                )
            )
        }

        if (candidates.isEmpty()) return RedactionResult(text, 0)

        // Resolve overlaps: highest confidence, then longest span, then earliest
        candidates.sortWith(
            compareByDescending<RedactionMatch> { it.confidence.weight }
                .thenByDescending { it.end - it.start }
                .thenBy { it.start }
        )

        val chosen = ArrayList<RedactionMatch>()
        for (cand in candidates) {
            val overlaps = chosen.any { maxOf(cand.start, it.start) < minOf(cand.end, it.end) }
            if (!overlaps) chosen.add(cand)
        }
        chosen.sortBy { it.start }

        val out = StringBuilder(text.length)
        var cursor = 0
        for (m in chosen) {
            out.append(text, cursor, m.start)
            val raw = text.substring(m.start, m.end)
            out.append(Masker.mask(raw, activeMode, m.prefix))
            cursor = m.end
        }
        out.append(text, cursor, text.length)
        return RedactionResult(out.toString(), chosen.size)
    }

    companion object {
        private val ignoredNames = setOf(
            ".env", "local.properties", "pnpm-lock.yaml", "package-lock.json",
            "npm-shrinkwrap.json", "composer.lock", "cargo.lock", "poetry.lock", "pipfile.lock"
        )
        private val ignoreCommentRegex = Regex("""(?<!:)(?://|#|/\*)\s*tracecloak-ignore\b""", RegexOption.IGNORE_CASE)
        private val ideMetadataRegex = Regex("""(?:^|[\\/])(?:\.idea|\.vscode|\.vs|\.fleet|xcshareddata|xcuserdata)(?:[\\/]|$)""")
        private val xcodeProjRegex = Regex("""(?:^|[\\/])[^\\/]+\.(?:xcworkspace|xcodeproj)(?:[\\/]|$)""")

        fun isAuditableFile(fileName: String): Boolean {
            val lower = fileName.lowercase()
            if (ideMetadataRegex.containsMatchIn(lower) || xcodeProjRegex.containsMatchIn(lower)) return false
            val base = lower.substringAfterLast('/').substringAfterLast('\\')
            if (base in ignoredNames || base.startsWith(".env.")) return false
            if (lower.endsWith(".lock") || lower.endsWith(".min.js") || lower.endsWith(".min.css") || lower.endsWith(".map")) {
                return false
            }
            return true
        }

        fun scanForConfirmedSecrets(text: String, fileName: String): List<RedactionMatch> {
            if (text.isEmpty() || !isAuditableFile(fileName)) return emptyList()
            val findings = ArrayList<RedactionMatch>()
            var offset = 0
            for (line in text.split('\n')) {
                if (!ignoreCommentRegex.containsMatchIn(line)) {
                    for (rule in Rules.auditRules) {
                        for (m in rule.regex.findAll(line)) {
                            val g1 = if (m.groups.size > 1) m.groups[1] else null
                            val start = offset + (g1?.range?.first ?: m.range.first)
                            val end = offset + (if (g1 != null) g1.range.last + 1 else m.range.last + 1)
                            if (end > start) {
                                findings.add(
                                    RedactionMatch(
                                        start = start,
                                        end = end,
                                        ruleId = rule.id,
                                        ruleName = rule.name,
                                        cwe = rule.cwe,
                                        confidence = rule.confidence,
                                        prefix = rule.prefix
                                    )
                                )
                            }
                        }
                    }
                }
                offset += line.length + 1
            }
            return findings
        }
    }
}
