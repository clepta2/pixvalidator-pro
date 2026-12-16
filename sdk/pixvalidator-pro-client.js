/**
 * Cliente HTTP (SDK JavaScript) da API PixValidator Pro.
 *
 * Somente cliente: chama a API pública já publicada no Cloudflare.
 * Não exige chave de API, não envia chave em query string e não promete
 * plano, cota maior ou elevação de limite. Os limites públicos da API
 * (rate limit e tamanho de lote) continuam valendo e são decididos pelo
 * servidor.
 *
 * Escopo Pix: valida chave Pix e código copia e cola (EMVCo/CRC16),
 * extrai códigos de texto e gera a string EMVCo estática. Não cria
 * cobrança, não registra cobrança em banco/PSP, não paga e não confirma
 * pagamento.
 *
 * @license MIT
 */

export const DEFAULT_BASE_URL =
  'https://pixvalidator-pro-api.pixvalidator.workers.dev';

export class PixValidatorApiError extends Error {
  /**
   * @param {string} message
   * @param {{status?: number|null, body?: unknown, retryAfter?: string|null}} [details]
   */
  constructor(message, details = {}) {
    super(message);
    this.name = 'PixValidatorApiError';
    this.status = details.status ?? null;
    this.body = details.body ?? null;
    this.retryAfter = details.retryAfter ?? null;
  }
}

function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || DEFAULT_BASE_URL).trim();
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new TypeError(`baseUrl inválida: ${raw}`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new TypeError('baseUrl deve usar http:// ou https://');
  }
  if (url.username || url.password) {
    throw new TypeError('baseUrl não deve conter credenciais na URL');
  }
  if (url.search || url.hash) {
    throw new TypeError('baseUrl não deve conter query string nem fragmento');
  }
  return url.toString().replace(/\/+$/, '');
}

function requireNonEmptyString(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${field} deve ser uma string não vazia`);
  }
  return value;
}

function requireNonEmptyArray(value, field) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${field} deve ser um array não vazio`);
  }
  return value;
}

export class PixValidatorProClient {
  /**
   * @param {{baseUrl?: string, timeoutMs?: number, fetchImpl?: typeof fetch}} [options]
   *   baseUrl: host da API (padrão: host público no Cloudflare acima).
   *   timeoutMs: tempo limite por chamada (padrão: 10000; 0 desliga).
   *   fetchImpl: fetch alternativo (testes, runtimes sem fetch global).
   */
  constructor(options = {}) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.timeoutMs = options.timeoutMs ?? 10000;
    if (
      typeof this.timeoutMs !== 'number' ||
      !Number.isFinite(this.timeoutMs) ||
      this.timeoutMs < 0
    ) {
      throw new TypeError('timeoutMs deve ser um número >= 0');
    }
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    if (typeof this.fetchImpl !== 'function') {
      throw new TypeError(
        'fetch não disponível neste runtime; informe fetchImpl',
      );
    }
  }

  async #request(path, body) {
    const url = `${this.baseUrl}${path}`;
    const isPost = body !== undefined;
    const headers = { Accept: 'application/json' };
    if (isPost) headers['Content-Type'] = 'application/json';

    let controller = null;
    let timer = null;
    if (this.timeoutMs > 0 && typeof AbortController === 'function') {
      controller = new AbortController();
      timer = setTimeout(() => controller.abort(), this.timeoutMs);
    }

    let response;
    try {
      response = await this.fetchImpl(url, {
        method: isPost ? 'POST' : 'GET',
        headers,
        body: isPost ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined,
      });
    } catch (err) {
      const timedOut = controller?.signal.aborted;
      throw new PixValidatorApiError(
        timedOut
          ? `Tempo limite de ${this.timeoutMs}ms excedido em ${path}`
          : `Falha de rede em ${path}: ${err?.message || err}`,
        { status: null, body: null },
      );
    } finally {
      if (timer) clearTimeout(timer);
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const message =
        (data && typeof data === 'object' && (data.error || data.erro)) ||
        `API respondeu HTTP ${response.status} em ${path}`;
      throw new PixValidatorApiError(String(message), {
        status: response.status,
        body: data,
        retryAfter:
          typeof response.headers?.get === 'function'
            ? response.headers.get('Retry-After')
            : null,
      });
    }
    return data;
  }

  /** GET /health — estado público da API, sem dado pessoal. */
  health() {
    return this.#request('/health');
  }

  /**
   * POST /api/pix/decodificar — decodifica e audita um copia e cola.
   * Código inválido responde HTTP 422: o erro lançado traz o corpo da
   * API em `error.body`.
   */
  decodificar(codigo) {
    requireNonEmptyString(codigo, 'codigo');
    return this.#request('/api/pix/decodificar', { codigo });
  }

  /** POST /api/pix/validar — validação resumida de um copia e cola. */
  validar(codigo) {
    requireNonEmptyString(codigo, 'codigo');
    return this.#request('/api/pix/validar', { codigo });
  }

  /**
   * POST /api/pix/gerar — gera a string EMVCo estática.
   * Apenas os campos estáticos documentados são enviados; isso não cria
   * cobrança nem registra nada em banco/PSP.
   *
   * @param {{chave: string, nome: string, cidade: string, valor?: number,
   *          txid?: string, infoAdicional?: string, cep?: string}} params
   */
  gerar(params) {
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      throw new TypeError('params deve ser um objeto');
    }
    requireNonEmptyString(params.chave, 'chave');
    requireNonEmptyString(params.nome, 'nome');
    requireNonEmptyString(params.cidade, 'cidade');
    const body = {
      chave: params.chave,
      nome: params.nome,
      cidade: params.cidade,
    };
    for (const field of ['valor', 'txid', 'infoAdicional', 'cep']) {
      if (params[field] !== undefined) body[field] = params[field];
    }
    return this.#request('/api/pix/gerar', body);
  }

  /**
   * Valida uma chave Pix isolada.
   *
   * Usa POST /api/pix/validar-lote com um item, de propósito: a chave
   * vai no corpo JSON, nunca em query string (que pode parar em log).
   * Retorna o item de resultado da API.
   */
  async validarChave(chave) {
    requireNonEmptyString(chave, 'chave');
    const data = await this.validarLoteChaves([chave]);
    const item = data?.resultados?.[0];
    if (!item) {
      throw new PixValidatorApiError(
        'Resposta inesperada da API ao validar a chave',
        { status: 200, body: data },
      );
    }
    return item;
  }

  /**
   * POST /api/pix/validar-lote — lote de chaves Pix.
   * O teto público atual é de 5 itens por chamada; acima disso a API
   * responde HTTP 413 (o servidor é a autoridade do limite).
   */
  validarLoteChaves(chaves) {
    requireNonEmptyArray(chaves, 'chaves');
    return this.#request('/api/pix/validar-lote', { chaves });
  }

  /** POST /api/pix/validar-lote — lote de códigos copia e cola. */
  validarLoteCodigos(codigos) {
    requireNonEmptyArray(codigos, 'codigos');
    return this.#request('/api/pix/validar-lote', { codigos });
  }

  /** POST /api/pix/extrair — extrai códigos Pix de um texto livre. */
  extrair(texto) {
    requireNonEmptyString(texto, 'texto');
    return this.#request('/api/pix/extrair', { texto });
  }
}

export default PixValidatorProClient;
