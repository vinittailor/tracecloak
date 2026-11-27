package com.tracecloak.jetbrains

import com.intellij.openapi.project.Project
import com.intellij.openapi.startup.ProjectActivity
import java.io.File

class TraceCloakStartupActivity : ProjectActivity {
    override suspend fun execute(project: Project) {
        val basePath = project.basePath ?: return
        TraceCloakRuntime.loadWorkspaceEnvSecrets(basePath)
        runCatching { AiShield.syncProject(File(basePath)) }
    }
}
