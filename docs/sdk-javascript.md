# SDK JavaScript (cliente HTTP) — PixValidator Pro

Cliente em `sdk/pixvalidator-pro-client.js` (ES modules, zero
dependências) para a API pública já publicada no Cloudflare. É só
cliente: nenhum deploy, nenhuma rota nova e nenhum segredo envolvidos.

## Uso

```javascript
import { PixValidatorProClient } from '../sdk/pixvalidator-pro-client.js';

const client = new PixValidatorProClient();
// Host padrão: https://pixvalidator-pro-api.pixvalidator.workers.dev
// Outro host (ex.: deploy próprio): new PixValidatorProClient({ baseUrl: 'https://seu-host' })

const saude = await client.health();
const decodificado = await client.decodificar('<codigo-pix-copia-e-cola>');
const resumo = await client.validar('<codigo-pix-copia-e-cola>');
const chave = await client.validarChave('<chave-pix>');
const lote = await client.validarLoteChaves(['<chave-pix-1>', '<chave-pix-2>']);
const extraidos = await client.extrair('<texto com um codigo pix>');

const gerado = await client.gerar({
  chave: '<chave-pix>',
  nome: 'MINHA EMPRESA LTDA',
  cidade: 'SAO PAULO',
  valor: 120.0,
  txid: 'PEDIDO9912',
});
```

## Regras do cliente

- **Sem chave de API:** nenhuma chave é exigida nem enviada (nem em
  header, nem em query string). Não há promessa de plano, cota maior ou
  elevação de limite; valem os limites públicos decididos pelo servidor
  (hoje: rate limit público e lote de até 5 itens, HTTP 413 acima disso,
  HTTP 429 com `Retry-After` ao exceder o rate limit).
- **Nada sensível em query string:** código, chave Pix e texto vão no
  corpo JSON (POST). Inclusive `validarChave`, que usa o lote de 1 item
  em vez da rota GET com `?chave=`.
- **Não cria cobrança:** `gerar` produz apenas a string EMVCo estática.
  Não registra cobrança em banco/PSP, não cria cobrança dinâmica, não
  paga e não confirma pagamento. Para cobrar e conciliar, é preciso um
  PSP/banco.
- **Erros:** resposta não-2xx lança `PixValidatorApiError` com
  `status`, `body` (corpo da API) e `retryAfter` quando presente.
  Código inválido em `decodificar` é HTTP 422 com o detalhe em
  `error.body`. `timeoutMs` padrão é 10000 (0 desliga).
- O SDK local em `pixvalidator-pro.js` (validação em memória, sem rede)
  continua existindo; este cliente é a alternativa via API.

## Rotas usadas (já documentadas no README/Worker)

| Método do cliente | Rota |
| --- | --- |
| `health()` | `GET /health` |
| `decodificar(codigo)` | `POST /api/pix/decodificar` |
| `validar(codigo)` | `POST /api/pix/validar` |
| `gerar(params)` | `POST /api/pix/gerar` |
| `validarChave(chave)` | `POST /api/pix/validar-lote` (1 item) |
| `validarLoteChaves(chaves)` | `POST /api/pix/validar-lote` |
| `validarLoteCodigos(codigos)` | `POST /api/pix/validar-lote` |
| `extrair(texto)` | `POST /api/pix/extrair` |
