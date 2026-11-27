package com.tracecloak.jetbrains

import com.intellij.notification.NotificationGroupManager
import com.intellij.notification.NotificationType
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import java.io.File

class SyncAiGuardrailsAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val basePath = e.project?.basePath ?: return
        TraceCloakRuntime.loadWorkspaceEnvSecrets(basePath)
        val updated = AiShield.syncProject(File(basePath))

        val msg = if (updated.isNotEmpty()) {
            "Synced AI guardrails: ${updated.joinToString(", ")}"
        } else {
            "AI guardrails (.aiignore, .cursorignore, .claude/settings.json, etc.) are already up to date."
        }
        NotificationGroupManager.getInstance()
            .getNotificationGroup("TraceCloak Notifications")
            .createNotification("TraceCloak", msg, NotificationType.INFORMATION)
            .notify(e.project)
    }
}
