# Planner 2027 para Android e iPhone

Vue 3 + Capacitor. Dados no aparelho, avisos do próprio sistema, sem servidor. A cada release no GitHub, o app oferece a atualização. No iPhone, precisa do iOS 17.5 ou mais novo.

## Primeira vez
O repositório precisa ser **público**: o app lê as releases sem login. O código não tem dados pessoais. Crie o repositório vazio no GitHub e rode nesta pasta:

    npm install
    npm run chave
    git init -b main
    git add .
    git commit -m "Planner"
    git remote add origin https://github.com/SEU-USUARIO/planner.git
    git push -u origin main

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

## Instalar
**Android:** abra o `.apk` da release no celular e permita instalar dessa fonte.

**iPhone (Windows, Apple ID gratuito):**
1. Instale o Sideloadly pelo site oficial, sideloadly.io, e o iTunes na versão que ele pedir.
2. Ligue o iPhone no cabo, arraste o `.ipa`, informe o Apple ID e deixe a renovação automática ligada.
3. No iPhone, ative o **Modo Desenvolvedor** em Ajustes, Privacidade e Segurança. Depois confie no seu Apple ID em Ajustes, Geral, VPN e Gerenciamento de Dispositivo.

A assinatura gratuita vence em 7 dias e o Sideloadly renova com o PC ligado na mesma rede. Atualizar por dentro não renova a assinatura. Se vencer, reinstale por cima. **Não apague o app**: apagar remove os dados.

## Desenvolver
- `npm run dev`: abre no navegador. `npm test`: testa avisos e atualização.
- `src/planner.js`: telas. `src/lib/plan.js`: quando avisar. `src/lib/release.js`: que atualização oferecer. `src/lib/store.js`: dados.
- Em **Actions > Gerar arquivos da release > Run workflow** dá para compilar sem publicar.
