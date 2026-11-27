package com.tracecloak.jetbrains

import com.intellij.execution.filters.ConsoleInputFilterProvider
import com.intellij.execution.filters.InputFilter
import com.intellij.execution.ui.ConsoleViewContentType
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Pair

class TraceCloakInputFilterProvider : ConsoleInputFilterProvider {
    override fun getDefaultFilters(project: Project): Array<InputFilter> {
        TraceCloakRuntime.loadWorkspaceEnvSecrets(project.basePath)
        return arrayOf(TraceCloakConsoleInputFilter())
    }
}

class TraceCloakConsoleInputFilter : InputFilter {
    override fun applyFilter(
        consoleText: String,
        contentType: ConsoleViewContentType
    ): List<Pair<String, ConsoleViewContentType>>? {
        val result = TraceCloakRuntime.engine.redact(consoleText)
        return if (result.redactedCount > 0) {
            listOf(Pair.create(result.text, contentType))
        } else {
            null
        }
    }
}
