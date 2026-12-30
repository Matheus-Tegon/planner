// Passeio automático com dados inventados, para fotografar e medir as telas no simulador de iPhone.
// Não entra no app publicado: só existe quando a compilação usa DEMO=1.
import { state } from './lib/store.js'
import { iso, monday } from './lib/dates.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
export function seed () {
  addEventListener('error', e => console.log('MEDIDA erro ' + (e.message || e.target?.src || e.target?.href) + ' ' + (e.filename || '') + ':' + e.lineno), true)
  addEventListener('unhandledrejection', e => console.log('MEDIDA erro promessa ' + (e.reason?.message || e.reason) + ' ' + String(e.reason?.stack || '').slice(0, 300)))
  const t = iso(new Date()); const w = monday(t)
  localStorage.setItem('started', '1')
  Object.assign(state.prefs, { on: true, tutorial: true })
  state.events = [{ id: 'a', t: 'Dentista', day: t, time: '23:30', dur: 30, av: [30] }, { id: 'b', t: 'Academia', day: w, time: '12:00', dur: 60, days: [0, 1, 2, 3, 4], av: [10] }]
  state.docs = {
    cfg: { habits: { a: { n: 'Ler 20 minutos', g: 'en', f: 5, q: 'Antes de dormir', o: 1 }, b: { n: 'Beber 2 litros de água', g: 'co', f: 7, o: 2 }, c: { n: 'Caminhar', g: 'ma', f: 3, o: 3 } }, fixas: { a: { n: 'Internet', v: 99.9, dia: 10, c: 'contas' } }, renda: 3000 },
    ['w-' + w]: { g: { en: { a: { t: 'Terminar o módulo 2 do curso', o: 1 } }, co: { a: { t: 'Planejar as refeições', o: 1 } } } },
    ['d-' + t]: { p3: { 1: { t: 'Entregar o relatório' } }, t: { a: { t: 'Pagar a conta de luz', o: 1 }, b: { t: 'Uma tarefa de nome bem comprido para ver como o texto quebra na linha', o: 2 } }, hb: { a: 1 } },
    'c-desejos': { w: { a: { n: 'Mouse', lv: 'a', v: 120, why: 'O meu quebrou', c: 'compras', o: 1 }, b: { n: 'Roupas novas', lv: 'b', v: 350, why: 'As que tenho ainda servem', by: '2027-02-28', c: 'compras', o: 2 }, c: { n: 'Fone sem fio', lv: 'c', v: 400, by: '2027-01-29', c: 'lazer', o: 3 } } },
    'c-juntar': { w: { a: { n: 'Viagem de férias', v: 3000, ini: 600, by: '2027-07-10', o: 1 }, b: { n: 'Celular', v: 2500, pm: 250, o: 2 } } },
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
  await shot('abertura'); await wait(20000)
  const go = '.tour .go2 .b.k'
  await shot('tutorial-a'); for (const n of ['b', 'c', 'd', 'e', 'f', 'g']) { tap(go); if (n === 'b' || n === 'd' || n === 'g') await shot('tutorial-' + n); else await wait(900) }
  tap('.tour .bar1 button'); await wait(900)
  await shot('dia'); tap('#seg [data-seg=semana]'); await shot('semana'); tap('#seg [data-seg=mes]'); await shot('mes')
  tap('#bar [data-tab=tarefas]'); await shot('tarefas'); tap('.tk .mo'); await shot('opcoes'); tap('#mnD [data-x=fim]'); await wait(500)
  tap('#seg [data-seg=desejos]'); await shot('desejos'); tap('[data-act=wish]'); await shot('desejo-novo'); tap('#mnD [data-x=fim]'); await wait(600); tap('[data-wb=a]'); await shot('comprei'); document.querySelector('#txf .b.k').click(); await shot('comprado')
  tap('#bar [data-tab=metas]'); await shot('metas'); tap('.kt'); await shot('meta'); tap('#mnD [data-x=fim]'); await wait(500)
  tap('#bar [data-tab=habitos]'); await shot('habitos'); tap('#bar [data-tab=financas]'); await shot('dinheiro')
  tap('#seg [data-z=juntar]'); await shot('juntar'); tap('[data-act=jar]'); await shot('objetivo'); tap('#mnD [data-x=fim]'); await wait(600); tap('[data-jd]'); await shot('guardar'); tap('#jf .b.k'); await shot('guardado'); tap('#seg [data-z=gastos]'); await wait(500)
  tap('[data-act=lancar]'); await shot('lancar'); tap('#mnD [data-x=fim]'); await wait(500)
  const give = (name, data) => { const d = new DataTransfer(); d.items.add(new File([data], name)); const i = document.querySelector('.imp input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change')) }
  const read = async name => { await wait(1500); const b = document.querySelector('.imp .shb'); b.scrollLeft = 60; console.log(`IMPORTAR ${name} ` + JSON.stringify({ soma: document.querySelector('.imp .sum')?.innerText, botao: document.querySelector('.imp .shf')?.innerText, erro: document.querySelector('.imp .strong')?.innerText, andou: b.scrollLeft })) }
  tap('[data-importar]'); await shot('importar')
  give('conta.csv', Uint8Array.from('Data Lançamento;Histórico;Descrição;Valor;Saldo\r\n01/12/2026;Compra no débito;Farmácia Exemplo;-1.234,56;10,00\r\n02/11/2026;Pix enviado;Fulano de Tal;-80,00;10,00\r\n', c => c.charCodeAt(0))); await read('csv'); await shot('conferir')
  tap([...document.querySelectorAll('.imp .rw')].find(e => /outro arquivo/.test(e.textContent))); await wait(300)
  give('planilha.xlsx', await (await fetch((await import('../tests/arquivos/planilha.xlsx?url')).default)).arrayBuffer()); await read('excel')
  tap('.imp .shf .b'); await shot('importado'); tap('.imp .shf .b'); await shot('gastos'); await wait(300)
  tap('#cfg'); await shot('ajustes')
  const s = document.querySelector('.settings .shb'); s.scrollLeft = 60
  console.log('MEDIDA ajustes ' + JSON.stringify({ andou: s.scrollLeft, caixa: s.clientWidth, conteudo: s.scrollWidth, hora: [...s.querySelectorAll('input[type=time]')].map(e => e.offsetWidth) }))
  s.scrollTop = 9999; await shot('ajustes-fim')
  tap('.settings [aria-label=Fechar]'); await wait(600); tap('#bar [data-tab=agenda]'); await wait(400); tap('#bar [data-tab=agenda]'); await wait(400); tap('#main .li .mo'); await wait(600); tap('#mnD [data-mi="0"]'); await shot('lembrete')
  // Abre o Google Agenda depois de gravar, sem toque de verdade: se funcionar aqui, funciona com o dedo
  document.querySelector('#ag-h').value = '18:00'; document.querySelector('#ag-g').checked = true
  tap('#agD [data-x=ok]'); await wait(3500); console.log('TELA google ' + measure()); await wait(1500)
  console.log('TELA FIM')
}
