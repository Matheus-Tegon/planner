# Desenvolver e lançar versões

Vue 3 + Capacitor. Dados no aparelho, avisos do próprio sistema, sem servidor. A cada release no GitHub, o app oferece a atualização. No iPhone, precisa do iOS 17.5 ou mais novo.

## Primeira vez
O repositório precisa ser **público**: o app lê as releases sem login. Falta só cadastrar a chave do Android. Nesta pasta:

    npm install
    npm run chave

`npm run chave` cria a pasta `chave/`, que nunca vai para o GitHub. Em **Settings > Secrets and variables > Actions**, crie dois segredos com o conteúdo dos arquivos:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`

**Guarde uma cópia da pasta `chave/` fora do computador.** Sem ela, quem já instalou no Android não consegue atualizar.

## Lançar uma versão
No GitHub: **Releases > Draft a new release**, crie a tag `v1.0.0`, escreva as novidades (é o texto que aparece no app) e publique. A Action gera e anexa:

| Arquivo | Para quê |
| --- | --- |
| `Planner-1.0.0.apk` | Primeira instalação no Android |
| `Planner-1.0.0.ipa` | Primeira instalação no iPhone |
| `planner-web-1.0.0-min1.0.0.zip` | O que o app baixa para se atualizar |

O app procura versão nova ao abrir, no máximo uma vez por hora. Também dá para procurar em **Ajustes**. Rascunho e pré-release não são oferecidos.

## Como a atualização chega
- **Mudou só tela ou regra (`src/`)**: o app se atualiza por dentro, no Android e no iPhone. Se a versão nova não abrir, ele volta sozinho para a anterior.
- **Mudou plugin, ícone, permissão, `ios/` ou `android/`**: precisa reinstalar uma vez. O Android baixa o APK e abre o instalador. No iPhone, instale o novo `.ipa` pelo computador, por cima do atual.

Quando a parte nativa muda, registre antes de lançar: `npm run nativo -- 1.2.0` (o número da próxima release) e faça commit. Se esquecer, a Action para e avisa.

## Desenvolver
- `npm run dev`: abre no navegador. `npm test`: testa avisos, atualização e importação.
- `src/planner.js`: telas. `src/lib/plan.js`: quando avisar. `src/lib/release.js`: que atualização oferecer. `src/lib/store.js`: dados. `src/lib/areas.js`: nomes padrão das áreas.
- Em **Actions > Gerar arquivos da release > Run workflow** dá para compilar sem publicar.
- Tutorial: passos em `src/lib/tour.js`, tela em `src/components/Tour.vue`. A preferência `tutorial` vira `false` quando a pessoa termina ou pula. Ao mudar um botão que o tutorial destaca, confira o seletor do passo.
- Juntar dinheiro: a conta está em `src/lib/jars.js`. Os objetivos ficam em `c-juntar` e cada depósito é um lançamento `g` com `j` apontando para o objetivo. O que não tem objetivo vai para a reserva.
- Lista de desejos: `src/lib/wishes.js` decide a ordem, os prazos e o que cabe no mês. Os itens ficam em `c-desejos`, no campo `w`.
- Google Agenda: `src/lib/gcal.js` só monta um link. Não há login, chave nem API.
- Importar extrato: `src/lib/statement.js` lê, reconhece as colunas e compara com o que já existe; `src/lib/importer.js` abre o arquivo; `src/components/Import.vue` é a tela. Banco com formato diferente: acrescente um exemplo fictício em `tests/statement.test.js` e ajuste `NAMES`.
- Arquivo de atualização (junta sem duplicar): formato em `src/lib/combine.js`. Use sempre o mesmo id para o mesmo lançamento.
