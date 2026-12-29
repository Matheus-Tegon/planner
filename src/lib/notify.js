import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { planNotifications } from './plan.js'
import { state } from './store.js'

export const isIos = Capacitor.getPlatform() === 'ios'
// O iPhone só toca se o aviso pedir um som. Este nome não é de um arquivo do app, então vale o som padrão do sistema.
const sound = isIos ? { sound: 'default' } : {}
export const native = () => Capacitor.isNativePlatform()
export const permission = async () => native() ? (await LocalNotifications.checkPermissions()).display : 'unsupported'
export const askPermission = async () => native() ? (await LocalNotifications.requestPermissions()).display : 'unsupported'
export const upcoming = () => planNotifications({ docs: state.docs, events: state.events, prefs: state.prefs, now: new Date() })

let running = Promise.resolve(); let timer
/** Refaz todos os avisos agendados. Chamado ao abrir o app e depois de cada mudança. */
export function reschedule () {
  running = running.then(async () => {
    if (!native()) return
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(n => ({ id: n.id })) })
    if (!state.prefs.on || (await permission()) !== 'granted') return
    const list = upcoming()
    if (list.length) await LocalNotifications.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, ...sound, schedule: { at: n.at, allowWhileIdle: true }, extra: { url: n.url, day: n.day } })) })
  }).catch(e => console.error('Não consegui agendar os avisos', e))
  return running
}
export const rescheduleSoon = () => { clearTimeout(timer); timer = setTimeout(reschedule, 1200) }
export const flushSchedule = () => { clearTimeout(timer); return reschedule() }

export const test = () => LocalNotifications.schedule({ notifications: [{ id: 999, title: 'Planner', body: 'Funcionou! É assim que os avisos vão chegar.', ...sound, schedule: { at: new Date(Date.now() + 10_000) }, extra: { url: '#dia' } }] })
export const onOpen = f => native() && LocalNotifications.addListener('localNotificationActionPerformed', a => f(a.notification.extra || {}))
