package com.tracecloak.jetbrains

import com.intellij.codeInspection.InspectionManager
import com.intellij.codeInspection.LocalInspectionTool
import com.intellij.codeInspection.ProblemDescriptor
import com.intellij.codeInspection.ProblemHighlightType
import com.intellij.openapi.util.TextRange
import com.intellij.psi.PsiFile

class TraceCloakInspection : LocalInspectionTool() {
    override fun checkFile(
        file: PsiFile,
        manager: InspectionManager,
        isOnTheFly: Boolean
    ): Array<ProblemDescriptor>? {
        val pathOrName = file.virtualFile?.path ?: file.name
        if (!RedactionEngine.isAuditableFile(pathOrName)) return null

        val findings = RedactionEngine.scanForConfirmedSecrets(file.text, pathOrName)
        if (findings.isEmpty()) return null

        return findings.map { f ->
            val preview = Masker.partialMask(file.text.substring(f.start, f.end), f.prefix)
            manager.createProblemDescriptor(
                file,
                TextRange(f.start, f.end),
                "TraceCloak [${f.cwe}]: ${f.ruleName} ($preview)",
                ProblemHighlightType.GENERIC_ERROR,
                isOnTheFly
            )
        }.toTypedArray()
    }
}
