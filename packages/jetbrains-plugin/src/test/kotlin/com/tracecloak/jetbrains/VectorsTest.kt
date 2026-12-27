package com.tracecloak.jetbrains

import org.junit.Assert.assertEquals
import org.junit.Test

/** Runs the labelled examples shared with the TypeScript and Dart packages. */
class VectorsTest {

    private data class Vector(val text: String, val isSecret: Boolean, val description: String)

    // The file is generated with one flat object per line, so no JSON library is needed.
    private val vectors: List<Vector> = run {
        val line = Regex("""\{"text":"((?:[^"\\]|\\.)*)","isSecret":(true|false),"description":"([^"]*)"}""")
        val json = javaClass.getResource("/test-vectors.json")!!.readText()
        val parsed = line.findAll(json).map { m ->
            val text = m.groupValues[1].replace("\\n", "\n").replace("\\\"", "\"").replace("\\\\", "\\")
            Vector(text, m.groupValues[2] == "true", m.groupValues[3])
        }.toList()
        assertEquals("every vector is parsed", Regex("\"isSecret\"").findAll(json).count(), parsed.size)
        parsed
    }

    private val engine = RedactionEngine(MaskMode.PARTIAL)
    private fun detected(v: Vector) = engine.redact(v.text).redactedCount > 0

    @Test
    fun `every secret is masked`() {
        assertEquals(emptyList<String>(), vectors.filter { it.isSecret && !detected(it) }.map { it.description })
    }

    @Test
    fun `nothing else is masked`() {
        assertEquals(emptyList<String>(), vectors.filter { !it.isSecret && detected(it) }.map { it.description })
    }

    @Test
    fun `a password made of words is still a candidate secret`() {
        val token = "Jumping-Wolves-Quickly-Vex-Bright-Fog"
        assertEquals(false, Entropy.isHighEntropy(token, "see "))
        assertEquals(true, Entropy.isHighEntropy(token, "dbPassword = \""))
        assertEquals(true, Entropy.isHighEntropy(token, "\"signingSecret\": \""))
    }

    @Test
    fun `source scan does not report Stripe test keys`() {
        val line = "STRIPE_KEY=sk_test_yourkeyhere"
        assertEquals(emptyList<String>(), RedactionEngine.scanForConfirmedSecrets(line, "a.kt").map { it.ruleId })
    }

    @Test
    fun `source scan reports confirmed rules only`() {
        val line = "apiKey = \"a8f9c0e2d4b6a8f9c0e2d4b6a8f9\" // https://admin:hunter2@example.com"
        assertEquals(emptyList<String>(), RedactionEngine.scanForConfirmedSecrets(line, "a.kt").map { it.ruleId })
    }
}
