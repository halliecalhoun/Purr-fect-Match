/**
 * iOS identity. `appId` is the suggested bundle id. Change it in Xcode
 * and here together if the Apple Developer account uses a different id.
 * `npx cap sync` does not rewrite an existing Xcode bundle id.
 * See APP_STORE.md.
 */
const config = {
  appId: "com.halliecalhoun.purrfectmatch",
  appName: "Purr-fect Match",
  webDir: "www",
  backgroundColor: "#0f6e6a",
  ios: {
    backgroundColor: "#0f6e6a",
    contentInset: "never",
    preferredContentMode: "mobile",
    appendUserAgent: "PurrfectMatch"
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      launchAutoHide: true,
      backgroundColor: "#0f6e6a",
      showSpinner: false
    },
    StatusBar: {
      overlaysWebView: true,
      style: "DARK",
      backgroundColor: "#0f6e6a"
    }
  }
};

module.exports = config;
