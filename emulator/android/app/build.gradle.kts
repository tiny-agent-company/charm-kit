plugins { id("com.android.application") }

android {
    namespace = "sh.charmkit.emulator"
    compileSdk = 36
    defaultConfig {
        applicationId = "sh.charmkit.emulator"
        minSdk = 29
        targetSdk = 36
        versionCode = 2
        versionName = "0.2.0"
    }
}
