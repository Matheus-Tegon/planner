# Planner 2027

Um planner de papel dentro do celular: metas por trimestre, semana, dia, tarefas, hábitos e dinheiro. Grátis, sem conta e sem anúncio.

![Três telas do app: o dia, a lista de desejos e o dinheiro guardado para um objetivo](docs/telas.png)

**Seus dados são só seus.** Tudo o que você escreve fica no seu celular. Não existe servidor, e ninguém mais vê o que você anota, nem quem fez o app. Você começa com o planner vazio e dá nome às suas próprias áreas.

O app só usa a internet para ver no GitHub se saiu versão nova e baixar a atualização. Se você tocar em **Adicionar ao Google Agenda**, ele abre a agenda da conta que já está no seu aparelho com aquele lembrete preenchido, e só vai para lá se você salvar. Se o backup do celular (Google ou iCloud) estiver ligado, ele pode guardar uma cópia na sua própria conta.

## Instalar no Android
1. No celular, abra a [versão mais recente](https://github.com/Matheus-Tegon/planner/releases/latest) e baixe o arquivo que termina em `.apk`.
2. Toque no arquivo e permita instalar apps dessa fonte, se o Android pedir.
3. Abra o Planner e permita os avisos.

## Instalar no iPhone
Precisa do iOS 17.5 ou mais novo, de um computador e de uma conta Apple gratuita.

1. No computador, baixe o arquivo `.ipa` da [versão mais recente](https://github.com/Matheus-Tegon/planner/releases/latest).
2. Instale o Sideloadly pelo site oficial, sideloadly.io. Ligue o iPhone no cabo, arraste o `.ipa`, informe sua conta Apple e deixe a renovação automática ligada.
3. No iPhone, ative o **Modo Desenvolvedor** em Ajustes, Privacidade e Segurança. Depois confie na sua conta em Ajustes, Geral, VPN e Gerenciamento de Dispositivo.

A Apple faz o app vencer a cada 7 dias em contas gratuitas. O Sideloadly renova sozinho com o computador ligado na mesma rede. Se vencer, instale de novo por cima, sem apagar o app.

## Tutorial
Na primeira vez, um tutorial mostra onde fica cada coisa. Para ver de novo, abra **Ajustes**, vá em **Ajuda** e toque em **Reiniciar o tutorial**.

## Lembretes
Toque no sino ou nas opções de um item e escolha **Criar lembrete**. Quem avisa é o próprio celular. Se quiser o mesmo lembrete no Google, ligue **Adicionar ao Google Agenda** ao criar, ou abra o lembrete depois e use o botão. É uma cópia: o que você mudar no planner não muda lá, e os dois podem avisar.

## Lista de desejos
Em **Tarefas**, abra a aba **Desejos** e anote o que falta e o que seria bom ter. Cada item fica em um de três grupos:
- **Preciso agora:** o que você tinha quebrou ou acabou.
- **Preciso, mas dá para esperar:** o que você tem ainda serve.
- **Eu quero:** seria bom ter. Ganha 30 dias para você pensar.

Com o preço preenchido, o planner mostra o que cabe no dinheiro que sobra no mês, começando pelo que você precisa agora. Ao marcar como comprado, o gasto entra sozinho em Dinheiro.

## Juntar dinheiro
Em **Dinheiro**, abra a aba **Juntar** e crie um objetivo, como uma viagem. Diga quanto precisa e quanto já tem.
- **Com data:** o planner calcula quanto guardar por mês.
- **Sem data:** diga quanto quer guardar por mês, ou só vá guardando, e ele mostra quando você chega lá.

O que você guarda sai do que está livre no mês. Quando usar o dinheiro, ele não conta de novo como gasto. Um item da lista de desejos também pode virar objetivo.

## Importar gastos do banco
Em **Dinheiro**, toque em **Importar extrato** e escolha o arquivo do banco, da fatura do cartão ou uma planilha sua. Vale CSV, Excel (`.xlsx`) e OFX. O arquivo é lido no próprio aparelho e não é enviado a ninguém.

Você confere tudo antes de entrar. O planner reconhece as colunas, sugere as categorias e deixa de fora o que já estava lá, então dá para importar o mesmo período de novo. Se algo sair errado, abra **Importar extrato** outra vez e toque em **Desfazer importação**.

Para uma planilha sua, use uma linha por gasto, com as colunas Data, Descrição e Valor. Categoria é opcional.

## Atualizações
Quando sai uma versão nova, o app avisa e se atualiza. Seus dados continuam lá.

## Não perca seus dados
Eles ficam só no aparelho: **se apagar o app ou perder o celular, eles somem**. Em **Ajustes > Salvar cópia**, guarde uma cópia de vez em quando. É com ela que você passa para um celular novo. Abrir uma cópia troca tudo o que está no app pelo que está nela.

---
Quer mexer no código ou lançar uma versão? Veja [DESENVOLVER.md](DESENVOLVER.md).

Feito por Tellaz.
