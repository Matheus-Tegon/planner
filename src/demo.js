// Passeio automático com dados inventados, para fotografar e medir as telas no simulador de iPhone.
// Não entra no app publicado: só existe quando a compilação usa DEMO=1.
import { state } from './lib/store.js'
import { iso, monday } from './lib/dates.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
export function seed () {
  const t = iso(new Date()); const w = monday(t)
  localStorage.setItem('started', '1')
  Object.assign(state.prefs, { on: true })
  state.events = [{ id: 'a', t: 'Dentista', day: t, time: '23:30', dur: 30, av: [30] }, { id: 'b', t: 'Academia', day: w, time: '12:00', dur: 60, days: [0, 1, 2, 3, 4], av: [10] }]
  state.docs = {
    cfg: { habits: { a: { n: 'Ler 20 minutos', g: 'en', f: 5, q: 'Antes de dormir', o: 1 }, b: { n: 'Beber 2 litros de água', g: 'co', f: 7, o: 2 }, c: { n: 'Caminhar', g: 'ma', f: 3, o: 3 } }, fixas: { a: { n: 'Internet', v: 99.9, dia: 10, c: 'contas' } }, renda: 3000 },
    ['w-' + w]: { g: { en: { a: { t: 'Terminar o módulo 2 do curso', o: 1 } }, co: { a: { t: 'Planejar as refeições', o: 1 } } } },
    ['d-' + t]: { p3: { 1: { t: 'Entregar o relatório' } }, t: { a: { t: 'Pagar a conta de luz', o: 1 }, b: { t: 'Uma tarefa de nome bem comprido para ver como o texto quebra na linha', o: 2 } }, hb: { a: 1 } },
    q1: { frase: 'Construir a base', g: { en: { res: 'Terminar o curso', kr: { a: { n: 'Livros lidos', a: 2, m: 6, u: 'livros', o: 1 } } } } },
    ['f-' + t.slice(0, 7)]: { tx: { a: { k: 'd', v: 45.9, n: 'Farmácia', c: 'saude', p: 'Pix', dt: t, o: 1 } } }
  }
}
let frames = 0
const count = () => { frames++; requestAnimationFrame(count) }
count()
const measure = () => {
  const W = innerWidth; const root = document.querySelector('dialog[open]') || document.body; const bad = []
  root.querySelectorAll('*').forEach(e => {
    const r = e.getBoundingClientRect()
    if (!r.width || e.closest('svg')) return
    if (r.right > W + 1 || r.left < -1) bad.push(`${e.tagName}.${e.className} ${Math.round(r.left)}..${Math.round(r.right)}`)
    if (e.tagName !== 'TEXTAREA' && e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('ROLA ' + e.tagName + '.' + e.className)
  })
  const hit = document.elementFromPoint(200, 140)
  return JSON.stringify({ s: Math.round(performance.now() / 1000), quadros: frames, em: hit && (hit.id || hit.className || hit.tagName), titulo: document.querySelector('#ttl')?.textContent, W, H: innerHeight, page: document.documentElement.scrollWidth, bad: bad.slice(0, 5) })
}
const shot = async name => { await wait(900); console.log(`TELA ${name} ${measure()}`); await wait(5000) }
export async function tour () {
  await wait(3000)
  const tap = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) console.log('FALTA ' + s); e?.click() }
  // Os Ajustes como eram na 1.1.0, para achar a causa do balanço para os lados
  const css = 'border:0;border-bottom:1.5px solid;background:transparent;padding:7px 2px;border-radius:0;min-height:40px;font-size:16px;'
  const old = document.createElement('dialog'); old.style.cssText = 'transition:none;translate:none;inset:0;margin:auto;padding:22px;width:370px;max-height:500px;overflow:auto;display:grid;gap:12px;height:auto'
  old.innerHTML = `<label style="display:flex;justify-content:space-between;min-height:44px"><span>Avisos</span><input type="checkbox" style="${css}width:28px;height:28px"></label>
    <label style="display:flex;justify-content:space-between;gap:16px"><span>Resumo</span><input type="time" value="07:00" style="-webkit-appearance:auto;min-height:44px;border:1.5px solid;border-radius:8px;padding:0 10px;width:120px;box-sizing:border-box"></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button>Salvar cópia</button><label style="text-align:center">Abrir arquivo<input type="file" style="${css}position:absolute;opacity:0;width:1px;height:1px"></label></div><div style="height:700px"></div>`
  document.body.append(old); old.showModal(); await wait(400)
  const full = old.scrollWidth; old.scrollLeft = 60
  console.log('MEDIDA antigo ' + JSON.stringify({ caixa: old.clientWidth, conteudo: full, andou: old.scrollLeft, largura: [...old.querySelectorAll('input')].map(e => e.type + ' ' + e.offsetWidth + ' ate ' + Math.round(e.getBoundingClientRect().right - old.getBoundingClientRect().left)) }))
  old.close(); old.remove()
  await shot('abertura'); await wait(20000)
  await shot('dia'); tap('#seg [data-seg=semana]'); await shot('semana'); tap('#seg [data-seg=mes]'); await shot('mes')
  tap('#bar [data-tab=tarefas]'); await shot('tarefas'); tap('.tk .mo'); await shot('opcoes'); tap('#mnD [data-x=fim]'); await wait(500)
  tap('#bar [data-tab=metas]'); await shot('metas'); tap('.kt'); await shot('meta'); tap('#mnD [data-x=fim]'); await wait(500)
  tap('#bar [data-tab=habitos]'); await shot('habitos'); tap('#bar [data-tab=financas]'); await shot('dinheiro')
  tap('[data-act=lancar]'); await shot('lancar'); tap('#mnD [data-x=fim]'); await wait(500)
  tap('#cfg'); await shot('ajustes')
  const s = document.querySelector('.settings .shb'); s.scrollLeft = 60
  console.log('MEDIDA ajustes ' + JSON.stringify({ andou: s.scrollLeft, caixa: s.clientWidth, conteudo: s.scrollWidth, hora: [...s.querySelectorAll('input[type=time]')].map(e => e.offsetWidth) }))
  s.scrollTop = 9999; await shot('ajustes-fim')
  tap('.settings [aria-label=Fechar]'); await wait(600); tap('#bar [data-tab=agenda]'); await wait(400); tap('#bar [data-tab=agenda]'); await wait(400); tap('#main .li .mo'); await wait(600); tap('#mnD [data-mi="0"]'); await shot('lembrete')
  console.log('TELA FIM')
}
