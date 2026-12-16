# Sync com o vivo v13 — pixvalidator-pro-api

Registro do que está em produção e do que este PR sincroniza. Sem merge e sem
deploy neste lote: produção segue intocada.

## Vivo conferido (somente leitura, via API Cloudflare)

- Worker `pixvalidator-pro-api`, versão v13
  `317e87bd-3721-4245-9499-af1e8e5f8674`, deployment
  `c7db4404-92ac-499d-824e-a725d5bfa241` a 100%.
- `redact_query_string=true` nas script-settings (só no vivo, ver abaixo).
- Bindings da v13, só nomes/tipos: `API_VERSION`, `DOCS_URL`, `ENVIRONMENT`,
  `GITHUB_REPO` e `SERVICE_NAME`, todos `plain_text`. Nenhum binding
  `secret_text` no vivo: sem secret configurado, a elevação de limite não
  acontece e vale o teto público.
- O vivo é um bundle único `worker.js` (273.370 bytes, módulo único). Este PR
  **não** grava o bundle: reaplica o comportamento antiabuso do vivo na fonte
  `worker.js` do repo, que continua importando `pixvalidator-pro.js` e
  `site-assets.js`.

## O que a fonte sincronizada passa a refletir do vivo

- Sem chave obrigatória: uso público 60 req/min e lote de até 5 itens.
  Elevação (300 req/min, lote até 50) só com chave exatamente igual a um
  secret `API_KEY`/`PRO_KEY` do ambiente, comparada em tempo constante e com
  pelo menos 16 caracteres. Prefixo de chave não eleva mais nada.
- Rate limit antes de ler o corpo e sem isenção de rota (`/`, `/health` e
  `/demo` também consomem). IP só de `CF-Connecting-IP` (sem `x-real-ip`).
  `OPTIONS` (204) e método não permitido (405) respondem antes do rate
  limit, como no vivo.
- Corpo POST lido em stream com teto de 65.536 bytes (413 acima disso).
- Query string acima de 4.096 caracteres: 414.
- Tetos por rota (413): item de lote e código Pix acima de 2.048 caracteres,
  chave acima de 256, texto de extração acima de 8.192.
- `/health` sem campo `autenticado` (sem oráculo de chave válida).
- Headers padrão com `Cache-Control: no-store` e
  `X-Content-Type-Options: nosniff` (rotas estáticas seguem sobrescrevendo o
  cache, como no vivo).

## Escopo Pix

A API valida chave Pix e código copia e cola (EMVCo/CRC16) e gera string
EMVCo estática. Ela **não cria cobrança**, não registra nada em banco/PSP,
não paga e não confirma pagamento.

## Divergências fora deste lote (não sincronizadas)

- **Assets**: `site-assets.js`, `index.html`, `ponte-icons.js`,
  `ponte-suite.css`, `styles.css`, `generate-index.js`, `brand/` e `fonts/`
  não foram sincronizados. Nos assets do repo ainda há uma chave de exemplo
  com aparência funcional (9 ocorrências em `site-assets.js` e 9 em
  `index.html`) que o vivo já trocou por placeholder, e resíduo Ponte
  (inclusive a rota `/ponte-suite.css`, que o vivo ainda serve e a fonte
  mantém para não divergir). Publicar a partir do repo traria a chave de
  exemplo e o resíduo de volta.
- **SDK**: `pixvalidator-pro.js` não foi diffado linha a linha contra o
  trecho embutido no bundle vivo; só o `worker.js` foi reaplicado.
- **`wrangler.toml`**: não alterado neste lote. Ele declara
  `[observability] enabled = true`, mas não declara
  `redact_query_string = true` nem o detalhe de logs/traces que só existe
  nas script-settings do vivo. As `[vars]` têm os mesmos nomes dos bindings
  `plain_text` do vivo e a `compatibility_date` é a mesma (2026-10-01).
  Secret de elevação não está declarado no vivo nem no wrangler.
- **Licença**: MIT consistente entre `LICENSE`, `package.json` e o cabeçalho
  do `worker.js`. Nada inventado neste lote.

## Não publicar a partir do repo sem antes

1. Tratar os assets (chave de exemplo e resíduo Ponte).
2. Declarar `redact_query_string` no `wrangler.toml`.
3. Confirmar se Workers Builds está ligado a este repo (merge poderia
   disparar deploy) e, se a elevação for desejada, configurar o secret.

## Rollback

Fechar o PR e apagar a branch `sync/vivo-v13`. Produção não muda neste lote;
o rollback de produção conhecido segue sendo a v12.
