import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.vosia.app',
  appName: 'VOS IA',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#0e1014',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#0e1014',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#0e1014',
    },
  },
}

export default config
