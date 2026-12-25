package com.tracecloak.jetbrains

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import kotlin.io.path.createTempDirectory

class TraceCloakPluginTest {

    @Test
    fun `partialMask and fullMask preserve zero character overlap`() {
        val secret = "sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890" // tracecloak-ignore
        val partial = Masker.partialMask(secret, "sk_live_")
        assertEquals("sk_live_****7890", partial)

        val full = Masker.fullMask(secret)
        assertTrue(Masker.verifyZeroCharacterOverlap(secret, full))
        assertTrue(Masker.verifyZeroCharacterOverlap("aA0_a0A", Masker.fullMask("aA0_a0A")))
    }

    @Test
    fun `RedactionEngine masks provider keys, pass, otp, and custom sensitiveKeys`() {
        val engine = RedactionEngine(MaskMode.PARTIAL)
        engine.addSensitiveKeys(listOf("xyz_key", "mpin"))

        val input = """
            stripe=sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890 // tracecloak-ignore
            pass=mySecretPass99 otp=482910
            {"xyz_key": "keyss here", "mpin": "4321"}
        """.trimIndent()

        val res = engine.redact(input)
        assertTrue(res.text.contains("sk_live_****7890"))
        assertFalse(res.text.contains("mySecretPass99"))
        assertFalse(res.text.contains("482910"))
        assertFalse(res.text.contains("keyss here"))
        assertFalse(res.text.contains("4321"))
    }

    @Test
    fun `Entropy ignores CLI flags, kebab-case, UPPER_SNAKE_CASE, PascalCase, camelCase, and sha512 SRI hashes`() {
        val engine = RedactionEngine(MaskMode.PARTIAL)
        val safe = """
            flutter run --dart-define=TRACECLOAK_MODE=full
            resolution: {integrity: 'sha512-fNAJwnA/nZ2jz31kxR/AqRaUT8e1U2ydyIukDnYdstOw9pfOOUQlBj2QygG2F76ZpMP2eMztiJvAiFMu7'}
            AbstractAllInDirectoryConfigurationProducer
            JUnitTestDiscoveryConfigurationProducer
            OnSubmitProfileUpdate
            CFBundleShortVersionString
            CADisableMinimumFrameDurationOnPhone
            onSubmitProfileUpdateHandler
        """.trimIndent()

        val res = engine.redact(safe)
        assertEquals(0, res.redactedCount)
    }

    @Test
    fun `scanForConfirmedSecrets skips lockfiles, env files, IDE metadata, and tracecloak-ignore comments`() {
        assertTrue(
            RedactionEngine.scanForConfirmedSecrets("sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890", "pnpm-lock.yaml") // tracecloak-ignore
                .isEmpty()
        )
        assertTrue(
            RedactionEngine.scanForConfirmedSecrets("STRIPE=sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890", ".env.local") // tracecloak-ignore
                .isEmpty()
        )
        assertTrue(
            RedactionEngine.scanForConfirmedSecrets("sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890", "mobile/.idea/workspace.xml") // tracecloak-ignore
                .isEmpty()
        )
        assertTrue(
            RedactionEngine.scanForConfirmedSecrets("sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890", "admin/ios/Runner.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist") // tracecloak-ignore
                .isEmpty()
        )

        val code = """
            const a = "sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890"; // tracecloak-ignore
            const b = "ghp_" + "EXAMPLEtokenNotReal0123456789abc8B4a";
        """.trimIndent()
        val findings = RedactionEngine.scanForConfirmedSecrets(code.replace("\" + \"", ""), "app.ts")
        assertEquals(1, findings.size)
        assertEquals("github-pat", findings.single().ruleId)
    }

    @Test
    fun `AiShield syncs ignore files and merges claude settings without Bash blocking`() {
        val dir = createTempDirectory("tc-jb-aishield-").toFile()
        try {
            val claudeDir = File(dir, ".claude").apply { mkdirs() }
            File(claudeDir, "settings.json").writeText(
                """{"permissions": {"allow": ["Read(src/**)"], "deny": ["Read(.env)"]}}"""
            )

            val updated = AiShield.syncProject(dir)
            assertTrue(updated.contains(".aiignore"))
            assertTrue(updated.contains(".cursorignore"))
            assertTrue(updated.contains(".claude/settings.json"))

            val settingsText = File(claudeDir, "settings.json").readText()
            assertTrue(settingsText.contains("Read(src/**)"))
            assertTrue(settingsText.contains("Read(**/key.properties)"))
            assertFalse(settingsText.contains("Bash("))

            // Idempotent
            assertTrue(AiShield.syncProject(dir).isEmpty())
        } finally {
            dir.deleteRecursively()
        }
    }
}
