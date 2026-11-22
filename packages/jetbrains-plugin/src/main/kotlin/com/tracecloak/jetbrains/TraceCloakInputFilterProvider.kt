package com.tracecloak.jetbrains

import com.intellij.execution.filters.ConsoleInputFilterProvider
import com.intellij.execution.filters.InputFilter
import com.intellij.execution.ui.ConsoleViewContentType
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Pair

class TraceCloakInputFilterProvider : ConsoleInputFilterProvider {
    override fun getDefaultFilters(project: Project): Array<InputFilter> {
        return arrayOf(TraceCloakConsoleInputFilter())
    }
}

class TraceCloakConsoleInputFilter : InputFilter {
    override fun applyFilter(
        consoleText: String,
        contentType: ConsoleViewContentType
    ): List<Pair<String, ConsoleViewContentType>>? {
        var sanitized = consoleText
        var changed = false

        for (rule in Rules.defaultRules) {
            sanitized = rule.regex.replace(sanitized) { match ->
                changed = true
                val raw = match.groups[1]?.value ?: match.value
                Masker.partialMask(raw, rule.prefix)
            }
        }

        return if (changed) {
            listOf(Pair.create(sanitized, contentType))
        } else {
            null
        }
    }
}

