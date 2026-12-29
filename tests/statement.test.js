import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { complete, decode, detect, guessCategory, interpret, learn, money, parseCsv, review, tidy, toDate, toDocs } from '../src/lib/statement.js'
import { openStatement, prepare } from '../src/lib/importer.js'

const today = new Date(2026, 11, 29)
const bytes = s => new TextEncoder().encode(s)
const read = async (text, docs = {}, o = {}) => { const f = await openStatement(typeof text === 'string' ? bytes(text) : text); assert.ok(f.ok, 'colunas não reconhecidas: ' + JSON.stringify(f.map)); return prepare(f, docs, { today, pay: 'Débito', ...o }) }
const brief = r => r.items.map(x => [x.k, x.v, x.dt, x.n])

test('valores nos formatos dos bancos', () => {
  for (const [a, b] of [['1.234,56', 1234.56], ['1,234.56', 1234.56], ['R$ 10', 10], ['- 29,90', -29.9], ['-R$ 5,00', -5], ['(45,90)', -45.9], ['45,90 D', -45.9], ['45,90 C', 45.9], ['1.234', 1234], ['-89.90', -89.9], ['−7,5', -7.5], [12.3, 12.3], ['', null], ['Saldo', null]]) assert.equal(money(a), b, a)
})
test('datas nos formatos dos bancos', () => {
  for (const [a, b] of [['01/12/2026', '2026-12-01'], ['1/2/27', '2027-02-01'], ['2026-12-01T10:00:00', '2026-12-01'], ['20261201120000', '2026-12-01'], ['12 dez', '2026-12-12'], ['3 de janeiro de 2027', '2027-01-03'], ['15 DEZ 2026', '2026-12-15'], ['28/12', '2026-12-28'], ['20/03', '2026-03-20'], ['31/02/2026', null], ['10.50', null], [46357, '2026-12-01']]) assert.equal(toDate(a, { today }), b, String(a))
  assert.equal(toDate('01/05', { today: new Date(2027, 0, 3) }), '2026-05-01')
})
test('nome sem prefixo do banco nem dados da conta', () => {
  assert.equal(tidy('Transferência enviada pelo Pix - FULANO DE TAL - •••.123.456-•• - BANCO X Agência: 1 Conta: 2'), 'Fulano de Tal')
  assert.equal(tidy('Compra no débito - PADARIA EXEMPLO'), 'Padaria Exemplo')
  assert.equal(tidy('Netflix.com'), 'Netflix.com')
  assert.equal(tidy('Loja - Parcela 2/5'), 'Loja - Parcela 2/5')
})

test('Nubank, conta', async () => {
  const r = await read('Data,Valor,Identificador,Descrição\n01/12/2026,-45.90,aa-1,Compra no débito - PADARIA EXEMPLO\n02/12/2026,3000.00,aa-2,Transferência Recebida - EMPRESA - 00.000.000/0001-00\n03/12/2026,-500.00,aa-3,Pagamento de fatura\n04/12/2026,-200.00,aa-4,Aplicação RDB\n05/12/2026,50.00,aa-5,Resgate RDB\n')
  assert.deepEqual(brief(r), [['d', 45.9, '2026-12-01', 'Padaria Exemplo'], ['e', 3000, '2026-12-02', 'Empresa'], ['d', 500, '2026-12-03', 'Pagamento de fatura'], ['g', 200, '2026-12-04', 'Aplicação RDB'], ['e', 50, '2026-12-05', 'Resgate RDB']])
  assert.deepEqual(r.items.map(x => x.why), ['', 'entrada', 'fatura', '', 'resgate'])
  assert.equal(r.items[0].c, 'mercado')
})
test('Nubank, fatura: compra é positiva e o valor vem entre aspas', async () => {
  const r = await read('date,title,amount\n2026-12-01,Ifood *Restaurante,"1.456,20"\n2026-12-02,Pagamento recebido,"- 29,90"\n2026-12-03,Loja - Parcela 2/5,"10,00"\n')
  assert.deepEqual(brief(r), [['d', 1456.2, '2026-12-01', 'Ifood *Restaurante'], ['e', 29.9, '2026-12-02', 'Pagamento recebido'], ['d', 10, '2026-12-03', 'Loja - Parcela 2/5']])
  assert.equal(r.items[1].why, 'fatura'); assert.equal(r.items[0].c, 'fora'); assert.ok(r.card)
})
test('Inter, conta: linhas de título antes do cabeçalho e Windows-1252', async () => {
  const text = 'Extrato Conta Corrente\r\nConta ;123\r\nPeríodo ;01/12/2026 a 28/12/2026\r\nSaldo ;1.000,00\r\n\r\nData Lançamento;Histórico;Descrição;Valor;Saldo\r\n01/12/2026;Pix enviado ;Fulano;-1.234,56;10,00\r\n02/12/2026;Compra no debito;Posto Exemplo;-80,00;10,00\r\n'
  const r = await read(Uint8Array.from(text, c => c.charCodeAt(0)))
  assert.deepEqual(brief(r), [['d', 1234.56, '2026-12-01', 'Fulano'], ['d', 80, '2026-12-02', 'Posto Exemplo']])
  assert.equal(r.items[1].c, 'transporte')
})
test('Bradesco: crédito e débito em colunas separadas', async () => {
  const r = await read('Data;Histórico;Docto.;Crédito (R$);Débito (R$);Saldo (R$)\n30/11/2026;SALDO ANTERIOR;;;;100,00\n01/12/2026;COMPRA CARTAO;1;;45,00;55,00\n02/12/2026;DEPOSITO;2;500,00;;555,00\n')
  assert.deepEqual(brief(r), [['d', 45, '2026-12-01', 'Compra Cartao'], ['e', 500, '2026-12-02', 'Deposito']])
})
test('Itaú: sem cabeçalho', async () => {
  const r = await read('01/12/2026;PIX TRANSF FULANO01/12;-50,00\n02/12/2026;FARMACIA EXEMPLO;-10,12\n03/12/2026;SALARIO;2000,00\n')
  assert.deepEqual(brief(r).map(x => x.slice(0, 3)), [['d', 50, '2026-12-01'], ['d', 10.12, '2026-12-02'], ['e', 2000, '2026-12-03']])
  assert.equal(r.items[0].p, 'Pix')
})
test('Banco do Brasil: junta lançamento e detalhes', async () => {
  const r = await read('"Data","Lançamento","Detalhes","N° documento","Valor","Tipo Lançamento"\n"30/11/2026","Saldo Anterior","","","100,00",""\n"01/12/2026","Pix - Enviado","01/12 10:00 Fulano","1","-20,00","Saída"\n"02/12/2026","Pix - Recebido","Beltrano","2","30,00","Entrada"\n"31/12/2026","S A L D O","","","10,00",""\n')
  assert.deepEqual(brief(r).map(x => x.slice(0, 3)), [['d', 20, '2026-12-01'], ['e', 30, '2026-12-02']])
  assert.match(r.items[0].n, /Fulano/)
})
test('C6, fatura: valor em reais e parcela no mês dela', async () => {
  const f = m => `Data de Compra;Nome no Cartão;Final do Cartão;Categoria;Descrição;Parcela;Valor (em US$);Cotação (em R$);Valor (em R$)\n15/10/2026;EU;1234;Vestuário;LOJA EXEMPLO;${m}/10;0;0;99.90\n20/11/2026;EU;1234;-;MERCADO EXEMPLO;Única;0;0;10.00\n`
  const a = await read(f(2)); const b = await read(f(3))
  assert.deepEqual(brief(a), [['d', 99.9, '2026-11-15', 'Loja Exemplo (2/10)'], ['d', 10, '2026-11-20', 'Mercado Exemplo']])
  assert.equal(a.items[0].c, 'compras')
  assert.notEqual(a.items[0].id, b.items[0].id); assert.equal(a.items[1].id, b.items[1].id); assert.equal(b.items[0].dt, '2026-12-15')
})
test('Mercado Pago', async () => {
  const r = await read('INITIAL_BALANCE;CREDITS;DEBITS;FINAL_BALANCE\n10,00;5,00;-3,00;12,00\n\nRELEASE_DATE;TRANSACTION_TYPE;REFERENCE_ID;TRANSACTION_NET_AMOUNT;PARTIAL_BALANCE\n01-12-2026;Pagamento Loja;111;-3,00;7,00\n02-12-2026;Rendimentos;112;5,00;12,00\n')
  assert.deepEqual(brief(r), [['d', 3, '2026-12-01', 'Pagamento Loja'], ['e', 5, '2026-12-02', 'Rendimentos']])
})
test('OFX com e sem fechar as marcas', async () => {
  const r = await read('OFXHEADER:100\nCHARSET:1252\n\n<OFX><BANKTRANLIST>\n<STMTTRN>\n<TRNTYPE>CREDIT\n<DTPOSTED>20261201100000[-3:BRT]\n<TRNAMT>1500.00\n<FITID>x1\n<MEMO>Salário & bônus\n</STMTTRN>\n<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261202</DTPOSTED><TRNAMT>-12.34</TRNAMT><FITID>x2</FITID><MEMO>Uber *Trip</MEMO></STMTTRN></OFX>')
  assert.deepEqual(brief(r), [['e', 1500, '2026-12-01', 'Salário & bônus'], ['d', 12.34, '2026-12-02', 'Uber *Trip']])
  const only = await read('<OFX><STMTTRN><DTPOSTED>20261201<TRNAMT>1500.00<FITID>x1<MEMO>Salário</STMTTRN></OFX>')
  assert.equal(only.items[0].k, 'e')
})
test('app financeiro: tudo positivo, com coluna Tipo', async () => {
  const r = await read('Data;Descrição;Categoria;Tipo;Valor\n01/12/2026;Almoço;Restaurantes;Despesa;R$ 30,00\n02/12/2026;Salário;Renda;Receita;R$ 3.000,00\n')
  assert.deepEqual(brief(r), [['d', 30, '2026-12-01', 'Almoço'], ['e', 3000, '2026-12-02', 'Salário']])
  assert.equal(r.items[0].c, 'fora')
})
test('planilha própria só com gastos positivos', async () => {
  const r = await read('Data,Descrição,Valor\n01/12/2026,Feira,50\n02/12/2026,Luz,120.5\n')
  assert.deepEqual(r.items.map(x => [x.k, x.v, x.c]), [['d', 50, 'outros'], ['d', 120.5, 'contas']])
  const flip = await read('Data,Descrição,Valor\n01/12/2026,Feira,50\n', {}, { outIs: 'neg' })
  assert.equal(flip.items[0].k, 'e')
})
test('Excel: junta as abas dos meses e ignora o resumo', async () => {
  const r = await read(new Uint8Array(readFileSync(new URL('./arquivos/planilha.xlsx', import.meta.url))))
  assert.deepEqual(brief(r).sort((a, b) => a[2].localeCompare(b[2]) || a[1] - b[1]), [['d', 120.5, '2026-11-03', 'Supermercado Exemplo'], ['e', 3000, '2026-11-05', 'Salário'], ['d', 40, '2026-12-02', 'Cinema Exemplo'], ['d', 1234.56, '2026-12-02', 'Loja 45']])
  assert.equal(r.from, '2026-11-03')
})
test('arquivos que não dão explicam o motivo', async () => {
  await assert.rejects(openStatement(bytes('%PDF-1.7')), /PDF/)
  await assert.rejects(openStatement(Uint8Array.of(0xD0, 0xCF, 0x11, 0xE0, 1)), /\.xls/)
  await assert.rejects(openStatement(Uint8Array.of(0x50, 0x4B, 3, 4, 0, 0)), /Não consegui abrir/)
  await assert.rejects(openStatement(bytes('{"app":"planner-2027"}')), /Ajustes/)
  await assert.rejects(openStatement(bytes('')), /vazio/)
  assert.equal((await openStatement(bytes('a;b\nx;y\n'))).ok, false)
})

test('importar de novo não duplica, nem com período maior', async () => {
  const head = 'Data,Descrição,Valor\n'; const a = '01/12/2026,Café,-5\n01/12/2026,Café,-5\n'; const docs = toDocs((await read(head + a)).items)
  assert.equal(Object.keys(docs['f-2026-12'].tx).length, 2)
  const again = await read(head + '30/11/2026,Pão,-3\n' + a + '02/12/2026,Café,-5\n', docs)
  assert.deepEqual(again.items.map(x => x.st), ['new', 'have', 'have', 'new'])
})
test('apagado no app não volta', async () => {
  const text = 'Data,Descrição,Valor\n01/12/2026,Café,-5\n02/12/2026,Pão,-3\n'; const docs = toDocs((await read(text)).items); const id = Object.keys(docs['f-2026-12'].tx)[0]
  docs['f-2026-12'].tx[id] = null
  assert.deepEqual((await read(text, docs)).items.map(x => x.st), ['have', 'have'])
})
test('lançado à mão: igual fica de fora, parecido a pessoa decide', async () => {
  const docs = { 'f-2026-12': { tx: { m1: { k: 'd', v: 30, n: 'Almoço', c: 'fora', dt: '2026-12-01' }, m2: { k: 'd', v: 80, n: 'Gasolina', c: 'transporte', dt: '2026-12-03' }, 'fx-1': { k: 'd', v: 150, n: 'Energia', c: 'contas', dt: '2026-12-10' } } } }
  const r = await read('Data,Descrição,Valor\n01/12/2026,REST X,-30\n01/12/2026,REST X,-30\n05/12/2026,POSTO,-80\n17/12/2026,CONTA ENERGIA,-163.20\n20/12/2026,OUTRO,-80\n', docs)
  assert.deepEqual(r.items.map(x => x.st), ['same', 'new', 'near', 'near', 'new'])
  assert.equal(r.items[2].like.n, 'Gasolina')
})
test('mesma compra por CSV e por OFX conta uma vez', async () => {
  const docs = toDocs((await read('Data,Descrição,Valor,Saldo\n02/12/2026,Uber,-12.34,1\n')).items)
  const r = await read('<OFX><STMTTRN><DTPOSTED>20261202<TRNAMT>-12.34<FITID>x2<MEMO>Uber *Trip</STMTTRN></OFX>', docs)
  assert.equal(r.items[0].st, 'same')
})
test('aprende a categoria escolhida antes', () => {
  const known = learn({ 'f-2026-11': { tx: { a: { k: 'd', n: 'Loja do Zé 12', c: 'presente', o: 1 }, b: null } }, cfg: {} })
  assert.equal(guessCategory('LOJA DO ZE 99', '', known), 'presente')
  assert.equal(guessCategory('Imposto', ''), 'outros'); assert.equal(guessCategory('Mercado Livre', ''), 'compras'); assert.equal(guessCategory('Qualquer', 'Alimentação'), 'mercado')
})
test('separador e aspas do CSV', () => {
  assert.deepEqual(parseCsv('a;b\n"x;1";"diz ""oi"""\n'), [['a', 'b'], ['x;1', 'diz "oi"']])
  assert.equal(decode(Uint8Array.of(0xE7)), 'ç')
  const m = detect([['x', 'y'], ['1', '2']]); assert.equal(complete(m.cols), false)
  assert.equal(interpret([['Data', 'Descrição', 'Valor'], ['lixo', 'x', '1']], detect([['Data', 'Descrição', 'Valor']])).skipped, 1)
  assert.equal(review([], {}).length, 0)
})
