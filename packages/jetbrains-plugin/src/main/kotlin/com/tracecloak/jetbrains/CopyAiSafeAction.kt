package com.tracecloak.jetbrains

import com.intellij.notification.NotificationGroupManager
import com.intellij.notification.NotificationType
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.CommonDataKeys
import com.intellij.openapi.ide.CopyPasteManager
import java.awt.datatransfer.StringSelection

class CopyAiSafeAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val editor = e.getData(CommonDataKeys.EDITOR) ?: return
        val selection = editor.selectionModel.selectedText
        val raw = if (!selection.isNullOrEmpty()) selection else editor.document.text
        if (raw.isEmpty()) return

        val res = TraceCloakRuntime.engine.redact(raw)
        CopyPasteManager.getInstance().setContents(StringSelection(res.text))

        val msg = if (res.redactedCount > 0) {
            "Copied AI-safe text (${res.redactedCount} secret(s) masked in ${TraceCloakRuntime.engine.mode.displayName()} mode)."
        } else {
            "Copied AI-safe text (no secrets detected)."
        }
        NotificationGroupManager.getInstance()
            .getNotificationGroup("TraceCloak Notifications")
            .createNotification("TraceCloak", msg, NotificationType.INFORMATION)
            .notify(e.project)
    }
}
