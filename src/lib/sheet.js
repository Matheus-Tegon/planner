// Folhas que sobem de baixo: fechar arrastando a barra do topo e não ficar atrás do teclado.
export function swipeToClose (dialog, { handle = '.shh', locked = () => false } = {}) {
  let y0 = null; let dy = 0
  dialog.addEventListener('touchstart', e => {
    if (e.touches.length > 1 || !e.target.closest(handle) || e.target.closest('button') || locked()) return
    y0 = e.touches[0].clientY; dy = 0; dialog.style.transition = 'none'
  }, { passive: true })
  dialog.addEventListener('touchmove', e => {
    if (y0 === null) return
    dy = Math.max(0, e.touches[0].clientY - y0)
    dialog.style.transform = `translateY(${dy}px)`
  }, { passive: true })
  const end = () => {
    if (y0 === null) return
    y0 = null; dialog.style.transition = ''; dialog.style.transform = ''
    if (dy > 90) dialog.close()
  }
  dialog.addEventListener('touchend', end); dialog.addEventListener('touchcancel', end)
  // Tocar fora também fecha
  dialog.addEventListener('click', e => {
    if (e.target !== dialog || locked()) return
    if (e.clientY < dialog.getBoundingClientRect().top) dialog.close()
  })
}

export function watchKeyboard () {
  const root = document.documentElement; const vv = window.visualViewport
  const field = e => e?.matches?.('input:not([type=checkbox]):not([type=file]),textarea,select')
  document.addEventListener('focusin', e => { if (field(e.target)) root.classList.add('typing') })
  document.addEventListener('focusout', () => setTimeout(() => root.classList.toggle('typing', !!field(document.activeElement)), 250)) // espera: se a barra voltasse na hora, roubaria o toque
  // Tocar em uma área vazia fecha o teclado, como nos apps do sistema
  document.addEventListener('click', e => { if (field(document.activeElement) && !e.target.closest('input,textarea,select,label,button,a,summary')) document.activeElement.blur() })
  if (!vv) return
  const fit = () => root.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px')
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit)
}
