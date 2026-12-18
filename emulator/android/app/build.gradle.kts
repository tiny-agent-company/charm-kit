plugins { id("com.android.application") }

android {
    namespace = "sh.charmkit.emulator"
    compileSdk = 36
    // One key for every build, on any computer and in CI, so a device takes a newer app over an older one. The key signs
    // a tool for the emulator alone and guards nothing, so it lives in the repository with its password.
    signingConfigs {
        create("charmkit") {
            storeFile = file("charm-kit-emulator.keystore")
            storePassword = "android"
            keyAlias = "charmkit"
            keyPassword = "android"
        }
    }
    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("charmkit") }
    }
    defaultConfig {
        applicationId = "sh.charmkit.emulator"
        minSdk = 29
        targetSdk = 36
        versionCode = 2
        versionName = "0.2.0"
    }
}
