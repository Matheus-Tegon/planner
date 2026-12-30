// Passos do tutorial. sel: o que destacar no celular; desk: no computador; sem nenhum dos dois, o cartão fica no meio.
// v e z: página e aba que precisam estar abertas. all: destaca todos os elementos juntos.
export const STEPS = [
  { t: 'Bem-vindo ao seu planner', d: 'Em um minuto você vê onde fica cada coisa. Para ver de novo depois, abra Ajustes e vá em Ajuda.' },
  { v: 'dia', sel: '#bar', desk: '#tabs', t: 'As partes do planner', d: 'Agenda, Tarefas, Metas, Hábitos e Dinheiro. Toque em uma para abrir.', dd: 'Cada aba é uma página. Clique para abrir.' },
  { v: 'dia', sel: '#seg', only: 'mob', t: 'Abas de cada parte', d: 'Cada parte tem suas abas. Na Agenda, você alterna entre dia, semana e mês.' },
  { v: 'dia', sel: '#main .top', all: true, t: 'As 3 do dia', d: 'Escreva as três coisas mais importantes de hoje. Se só elas acontecerem, o dia valeu.' },
  { v: 'dia', sel: '#main .ag, #main .mo', t: 'Lembretes', d: 'Toque no sino, ou nos três pontos de um item, para o celular avisar você na hora certa.', dd: 'Clique no sino de um item para criar um lembrete.' },
  { v: 'tarefas', sel: '#main .chips', desk: '#main .kb', t: 'Quadro de tarefas', d: 'Leve cada tarefa de A fazer para Fazendo e Feito. É melhor terminar uma antes de começar outra.' },
  { v: 'desejos', sel: '#main [data-act=wish]', t: 'Lista de desejos', d: 'Anote o que você precisa agora, o que dá para esperar e o que só quer. O planner mostra o que cabe no mês.' },
  { v: 'trimestre', sel: '#main [data-act=kr]', t: 'Metas do trimestre', d: 'Escreva onde quer estar daqui a três meses e adicione metas com número, como ler 6 livros.' },
  { v: 'habitos', z: 'marcar', sel: '#main .hb, #main [data-act=hab]', desk: '#main .hg, #main [data-act=hab]', t: 'Hábitos', d: 'Crie seus hábitos e marque os dias em que cumpriu. São eles que levam às metas do trimestre.' },
  { v: 'financas', z: 'gastos', sel: '#main [data-act=lancar]', desk: '#main #txf', t: 'Dinheiro', d: 'Lance um gasto, uma entrada ou o que você guardou. No alto aparece quanto ainda está livre no mês.' },
  { v: 'financas', z: 'gastos', sel: '#main [data-importar]', t: 'Importar extrato', d: 'Traga os gastos do banco em CSV, Excel ou OFX. Você confere tudo antes, e o que já está lá não entra de novo.' },
  { v: 'financas', z: 'juntar', sel: '#main [data-act=jar]', t: 'Juntar dinheiro', d: 'Crie um objetivo, como uma viagem. Com data, o planner diz quanto guardar por mês. Sem data, mostra quando você chega lá.' },
  { v: 'dia', sel: '#cfg', t: 'Ajustes', d: 'Aqui ficam os avisos, a cópia dos seus dados e, em Ajuda, este tutorial.' }
]

/** Onde pôr o cartão: embaixo do destaque, em cima, ou encostado no lado com mais espaço. */
export function placeCard (hole, card, area, gap = 14) {
  const most = area.bottom - card
  if (!hole) return Math.max(area.top, (area.top + most) / 2)
  if (hole.bottom + gap + card <= area.bottom) return hole.bottom + gap
  if (hole.top - gap - card >= area.top) return hole.top - gap - card
  return area.bottom - hole.bottom >= hole.top - area.top ? Math.max(area.top, most) : area.top
}
