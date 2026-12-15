# wrangler.toml equivalente ao vivo v13

Registro de leitura do Worker vivo em 2026-12-15, sem deploy e sem
alterar producao. Objetivo: o repo declarar a mesma configuracao que
ja roda, para um publish futuro nao derrubar o que o vivo tem.

## Vivo conferido

- Script: `pixvalidator-pro-api`, versao 13
  (`317e87bd-3721-4245-9499-af1e8e5f8674`), deployment
  `c7db4404-92ac-499d-824e-a725d5bfa241` a 100%.
- `compatibility_date = "2026-10-01"`, `compatibility_flags = []`,
  `usage_model = "standard"`, `logpush = false`, sem placement,
  sem tail consumers e sem tags.
- Observability: `enabled = true`, `head_sampling_rate = 1`,
  `redact_query_string = true`; logs ligados com persistencia e
  invocation logs; traces desligados (`enabled = false`,
  `persist = true`, `head_sampling_rate = 1`).
- Bindings: somente 5 vars `plain_text` (`API_VERSION`, `DOCS_URL`,
  `ENVIRONMENT`, `GITHUB_REPO`, `SERVICE_NAME`). Nenhum secret e
  nenhum binding KV/R2/D1/DO/queue/service — sem chave obrigatoria
  e sem elevacao por chave falsa/prefixo no vivo.
- `workers.dev` ligado e previews ligados; nenhum custom domain e
  nenhuma zona/rota na conta. Nenhuma rota ou dominio foi inventado.

## Divergencias vivo x repo (antes deste lote)

O `wrangler.toml` da `main` ja batia em nome, `main = "worker.js"`,
compatibility_date, `workers_dev = true`, observability ligada e as
5 vars. Faltava declarar, e este lote declara:

- `redact_query_string = true` (so existia no vivo; publicar do repo
  sem isso derrubaria a redacao da query string nos logs);
- `head_sampling_rate` e os blocos `observability.logs` /
  `observability.traces` completos;
- `preview_urls = true`, `logpush = false` e
  `compatibility_flags = []` explicitos.

Nao declarado de proposito: `usage_model = "standard"`, placement,
tail consumers e tags vazios sao o padrao/ausencia no vivo; confirmar
com `wrangler deploy --dry-run` (ou equivalente) antes de qualquer
publish, sem assumir equivalencia so por este arquivo.

## Pendencias fora deste lote

- Assets do repo ainda tem chave de exemplo e residuo ponte; um
  rebuild a partir do repo traria isso de volta. Nao mexido aqui.
- Workers Builds/CI da conta desconhecido: se houver build ligado
  ao repo, merge pode publicar sozinho.
- Codigo: sync do `worker.js` com o vivo esta no PR draft #2;
  README no PR draft #1. Este lote nao toca nos dois.

## Ordem e checklist pre-merge

1. Merge do PR #2 (sync do codigo com o vivo v13).
2. Confirmar Workers Builds/CI: o que dispara publish e em qual
   branch, antes de qualquer merge novo.
3. Limpar os assets (chave de exemplo e residuo ponte) e confirmar
   equivalencia completa vivo x repo, incluindo dry-run do wrangler
   sem diff de configuracao.
4. So entao merge deste PR. Publicar do repo antes disso pode
   quebrar o vivo ou derrubar o `redact_query_string`.
5. Nenhum deploy foi feito por este lote; deploy e decisao separada,
   com reteste depois.

## Rollback

- Deste lote: fechar o PR e apagar a branch `fix/wrangler-vivo-v13`.
  Producao nao foi tocada.
- De producao (so emergencia, reexpoe a falha corrigida na v13):
  versao 12 `5a5123d0-4b44-4aaf-9d16-e411b3d1cd3f`.
