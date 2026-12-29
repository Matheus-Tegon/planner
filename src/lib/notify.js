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

const TEST_ID = 999
const toNotice = n => ({ id: n.id, title: n.title, body: n.body, ...sound, schedule: { at: n.at, allowWhileIdle: true }, extra: { url: n.url, day: n.day } })

let running = Promise.resolve(); let timer = null
/**
 * Refaz todos os avisos agendados. Chamado ao abrir o app e depois de cada mudança.
 * Primeiro agenda (o mesmo id substitui o antigo) e só depois apaga as sobras: se o
 * celular pausar o app no meio, nenhum aviso se perde.
 */
export function reschedule () {
  clearTimeout(timer); timer = null
  running = running.then(async () => {
    if (!native()) return
    const list = state.prefs.on && (await permission()) === 'granted' ? upcoming() : []
    if (list.length) await LocalNotifications.schedule({ notifications: list.map(toNotice) })
    const keep = new Set([TEST_ID, ...list.map(n => n.id)])
    const { notifications } = await LocalNotifications.getPending()
    const extra = notifications.filter(n => !keep.has(n.id)).map(n => ({ id: n.id }))
    if (extra.length) await LocalNotifications.cancel({ notifications: extra })
  }).catch(e => console.error('Não consegui agendar os avisos', e))
  return running
}
export const rescheduleSoon = () => { clearTimeout(timer); timer = setTimeout(reschedule, 1200) }
/** Ao sair do app: só refaz se ficou alguma mudança esperando. */
export const flushSchedule = () => timer === null ? running : reschedule()

export const test = () => LocalNotifications.schedule({ notifications: [toNotice({ id: TEST_ID, title: 'Planner', body: 'Funcionou! É assim que os avisos vão chegar.', at: new Date(Date.now() + 10_000), url: '#dia' })] })
export const onOpen = f => native() && LocalNotifications.addListener('localNotificationActionPerformed', a => f(a.notification.extra || {}))
