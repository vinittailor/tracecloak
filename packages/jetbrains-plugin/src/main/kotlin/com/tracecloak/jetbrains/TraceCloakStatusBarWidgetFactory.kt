package com.tracecloak.jetbrains

import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.StatusBar
import com.intellij.openapi.wm.StatusBarWidget
import com.intellij.openapi.wm.StatusBarWidgetFactory
import com.intellij.util.Consumer
import java.awt.Component
import java.awt.event.MouseEvent

class TraceCloakStatusBarWidgetFactory : StatusBarWidgetFactory {
    override fun getId(): String = "TraceCloakStatusBarWidget"
    override fun getDisplayName(): String = "TraceCloak Masking Mode"
    override fun isAvailable(project: Project): Boolean = true
    override fun createWidget(project: Project): StatusBarWidget = TraceCloakStatusBarWidget()
}

class TraceCloakStatusBarWidget : StatusBarWidget, StatusBarWidget.TextPresentation {
    private var statusBar: StatusBar? = null

    override fun ID(): String = "TraceCloakStatusBarWidget"

    override fun install(statusBar: StatusBar) {
        this.statusBar = statusBar
    }

    override fun getPresentation(): StatusBarWidget.WidgetPresentation = this

    override fun getText(): String = "TraceCloak: ${TraceCloakRuntime.engine.mode.displayName()}"

    override fun getTooltipText(): String =
        "Click to cycle TraceCloak masking mode (Off / Partial / Full)"

    override fun getAlignment(): Float = Component.CENTER_ALIGNMENT

    override fun getClickConsumer(): Consumer<MouseEvent> = Consumer {
        TraceCloakRuntime.engine.mode = TraceCloakRuntime.engine.mode.next()
        statusBar?.updateWidget(ID())
    }
}
