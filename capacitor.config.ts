/// <reference types="@capacitor/local-notifications" />
/// <reference types="@capgo/capacitor-updater" />
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'br.tegon.planner2027',
  appName: 'Planner',
  webDir: 'dist',
  backgroundColor: '#1d4b48',
  ios: { contentInset: 'never' },
  plugins: {
    LocalNotifications: { presentationOptions: ['sound', 'banner', 'list'], smallIcon: 'ic_stat_planner', iconColor: '#17706B' },
    SystemBars: { initialViewportFitValueHint: 'cover', style: 'DARK' },
    // Só o app decide quando atualizar, a partir das releases do GitHub. Nada vai para servidores de terceiros.
    CapacitorUpdater: { autoUpdate: false, updateUrl: '', statsUrl: '', channelUrl: '', resetWhenUpdate: true, appReadyTimeout: 15000 }
  }
}
export default config
