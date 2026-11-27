package com.tracecloak.jetbrains

import java.io.File

/**
 * Shared in-memory TraceCloak engine & configuration for the JetBrains plugin.
 * Raw `.env` secrets live strictly transiently in memory (zero custody).
 */
object TraceCloakRuntime {
    val engine = RedactionEngine(MaskMode.PARTIAL)

    private val envFileNames = listOf(".env", ".env.local", ".env.development", "local.properties")

    fun loadWorkspaceEnvSecrets(basePath: String?) {
        if (basePath.isNullOrBlank()) return
        val dir = File(basePath)
        if (!dir.exists() || !dir.isDirectory) return

        val secrets = ArrayList<String>()
        for (name in envFileNames) {
            val file = File(dir, name)
            if (!file.exists() || !file.isFile) continue
            runCatching {
                for (line in file.readLines(Charsets.UTF_8)) {
                    val trimmed = line.trim()
                    if (trimmed.isEmpty() || trimmed.startsWith("#")) continue
                    val eq = trimmed.indexOf('=')
                    if (eq <= 0) continue
                    var value = trimmed.substring(eq + 1).trim()
                    if ((value.startsWith("\"") && value.endsWith("\"")) ||
                        (value.startsWith("'") && value.endsWith("'"))
                    ) {
                        value = value.substring(1, value.length - 1)
                    }
                    if (value.length >= 4) secrets.add(value)
                }
            }
        }
        engine.addExactMatches(secrets)
    }
}
