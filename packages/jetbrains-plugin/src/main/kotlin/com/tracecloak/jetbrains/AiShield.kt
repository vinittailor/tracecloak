package com.tracecloak.jetbrains

import java.io.File

object AiShield {
    val managedIgnoreFiles = listOf(
        ".aiignore",
        ".aiexclude",
        ".cursorignore",
        ".codeiumignore",
        ".copilotignore",
        ".claudeignore"
    )

    const val CLAUDE_SETTINGS_FILE = ".claude/settings.json"

    val defaultPatterns = listOf(
        ".env",
        ".env.*",
        "*.env",
        "local.properties",
        "key.properties",
        "google-services.json",
        "GoogleService-Info.plist",
        "*credentials*.json",
        "*secret*.json",
        "*.pem",
        "*.key",
        "*.p12",
        "*.keystore",
        "*.jks"
    )

    val claudeDenyRules = listOf(
        "Read(.env)",
        "Read(.env.*)",
        "Read(**/*.env)",
        "Read(**/key.properties)",
        "Read(**/local.properties)",
        "Read(**/google-services.json)",
        "Read(**/GoogleService-Info.plist)",
        "Read(**/*.keystore)",
        "Read(**/*.jks)",
        "Read(**/*.p12)",
        "Read(**/*.pem)",
        "Read(**/*.key)",
        "Edit(.env)",
        "Edit(.env.*)",
        "Write(.env)",
        "Write(.env.*)"
    )

    private const val HEADER = "# --- TraceCloak Managed AI-Ignore Rules (Auto-Generated) ---"
    private const val FOOTER = "# --- End TraceCloak Managed AI-Ignore Rules ---"

    fun updateIgnoreContent(existing: String, patterns: List<String> = defaultPatterns): String {
        val lines = existing.split(Regex("\\r?\\n"))
        val preserved = ArrayList<String>()
        var inBlock = false
        for (line in lines) {
            when (line.trim()) {
                HEADER -> inBlock = true
                FOOTER -> inBlock = false
                else -> if (!inBlock) preserved.add(line)
            }
        }
        val existingSet = preserved.map { it.trim() }.filter { it.isNotEmpty() && !it.startsWith("#") }.toSet()
        val missing = patterns.filter { it !in existingSet }
        val block = (listOf(
            HEADER,
            "# Keeps secret-bearing files out of AI coding assistant context",
        ) + missing + FOOTER).joinToString("\n")

        val base = preserved.joinToString("\n").trim()
        return if (base.isNotEmpty()) "$base\n\n$block\n" else "$block\n"
    }

    fun mergeClaudeSettings(existing: String?): String? {
        val trimmed = existing?.trim().orEmpty()
        if (trimmed.isEmpty()) {
            val rulesJson = claudeDenyRules.joinToString(",\n      ") { "\"$it\"" }
            return "{\n  \"permissions\": {\n    \"deny\": [\n      $rulesJson\n    ]\n  }\n}\n"
        }

        // Lightweight, zero-dependency JSON merge preserving existing keys/allow rules
        val missing = claudeDenyRules.filter { !trimmed.contains("\"$it\"") }
        if (missing.isEmpty()) return null

        val denyIdx = trimmed.indexOf("\"deny\"")
        if (denyIdx >= 0) {
            val arrStart = trimmed.indexOf('[', denyIdx)
            val arrEnd = if (arrStart >= 0) trimmed.indexOf(']', arrStart) else -1
            if (arrStart >= 0 && arrEnd > arrStart) {
                val inner = trimmed.substring(arrStart + 1, arrEnd).trim()
                val added = missing.joinToString(", ") { "\"$it\"" }
                val replacement = if (inner.isEmpty()) added else "$inner, $added"
                return trimmed.substring(0, arrStart + 1) + replacement + trimmed.substring(arrEnd) + "\n"
            }
        }
        // If no deny array exists, don't risk corrupting custom JSON structure
        return null
    }

    fun syncProject(rootDir: File): List<String> {
        if (!rootDir.exists() || !rootDir.isDirectory) return emptyList()
        val updated = ArrayList<String>()

        for (name in managedIgnoreFiles) {
            val file = File(rootDir, name)
            val existing = if (file.exists()) file.readText(Charsets.UTF_8) else ""
            val next = updateIgnoreContent(existing)
            if (next != existing) {
                file.writeText(next, Charsets.UTF_8)
                updated.add(name)
            }
        }

        val settingsFile = File(rootDir, CLAUDE_SETTINGS_FILE)
        val existingSettings = if (settingsFile.exists()) settingsFile.readText(Charsets.UTF_8) else null
        val nextSettings = mergeClaudeSettings(existingSettings)
        if (nextSettings != null) {
            settingsFile.parentFile?.mkdirs()
            settingsFile.writeText(nextSettings, Charsets.UTF_8)
            updated.add(CLAUDE_SETTINGS_FILE)
        }

        return updated
    }
}
