plugins {
    id("java")
    id("org.jetbrains.kotlin.jvm") version "1.9.22"
    id("org.jetbrains.intellij") version "1.17.2"
}

group = "com.tracecloak"
version = "0.1.5"

repositories {
    mavenCentral()
}

dependencies {
    testImplementation(kotlin("test"))
    testImplementation("junit:junit:4.13.2")
}

intellij {
    version.set("2023.3.4")
    type.set("IC") // IntelliJ IDEA Community Edition
    updateSinceUntilBuild.set(false)
}

tasks {
    // Match the Kotlin target, so the build also works on a JDK newer than 17
    withType<JavaCompile> {
        sourceCompatibility = "17"
        targetCompatibility = "17"
    }
    withType<org.jetbrains.kotlin.gradle.tasks.KotlinCompile> {
        kotlinOptions.jvmTarget = "17"
    }
    patchPluginXml {
        sinceBuild.set("233")
    }
}

