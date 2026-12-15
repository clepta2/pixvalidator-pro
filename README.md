# 💠 PixValidator Pro — SDK & Documentação de Integração

> **SDK em JavaScript (ES modules, com tipos TypeScript em `types/`) e API em Cloudflare Worker para decodificar, validar e gerar códigos Pix Copia e Cola (padrão EMVCo/Bacen).**  
> 🔒 **Atenção:** Este repositório destina-se à visualização de documentação técnica, tipos TypeScript e integração do cliente SDK. O serviço de API em nuvem é operado na borda Cloudflare Anycast através do nosso **Site de APIs**.

[![Status](https://img.shields.io/badge/Status-Cloudflare%20Edge%20API-success.svg)](#)
[![CI/CD Tests](https://github.com/clepta2/pixvalidator-pro/actions/workflows/test.yml/badge.svg)](https://github.com/clepta2/pixvalidator-pro/actions)
[![Padrão](https://img.shields.io/badge/Padrão-Bacen%20%2F%20EMVCo%20MPM-blue.svg)](#)
[![Algoritmo](https://img.shields.io/badge/Algoritmo-CRC16--CCITT%200x1021-emerald.svg)](#)
[![Velocidade](https://img.shields.io/badge/Latência-Sub--1ms%20RAM-purple.svg)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## ⚡ O que é o PixValidator Pro?

O **PixValidator Pro** é uma solução de alta performance em borda e SDK de zero dependências para:
- **Decodificação instantânea de Pix Copia e Cola / QR Code EMVCo** (extração de Chave, Valor, Recebedor, Cidade e TXID)
- **Conferência de integridade** (CRC16-CCITT da Tag 63) — ajuda a detectar código adulterado/corrompido, sem garantir a identidade do recebedor
- **Geração de códigos Pix Copia e Cola estáticos** (string EMVCo; cobrança dinâmica/PSP fica fora do escopo)
- **Validação Isolada de Chaves Pix** (Dígitos verificadores de CPF e CNPJ, telefones celulares E.164, e-mails RFC e EVPs)
- **Extrator Inteligente de Pix em Conversas** (Captura automática de Pix dentro de mensagens WhatsApp, comprovantes e textos livres)

A validação pode rodar **100% no cliente em memória RAM (<0.1ms)** ou via **API Oficial na nuvem**.

> **Não cria cobrança:** gerar um código Pix Copia e Cola aqui produz apenas a string EMVCo estática. Isso não registra cobrança em banco/PSP, não cria cobrança dinâmica e não confirma pagamento — para cobrar e conciliar, é preciso um PSP/banco.

---

## 🚀 Como Integrar em seu Projeto

### 1. Instalação

Clone o repositório e importe `pixvalidator-pro.js` diretamente no navegador ou Node.js — sem build e sem dependências de runtime. Para a API, `npm run deploy` publica o Worker; substitua `<endpoint-cloudflare>` pelo host do seu deploy nos exemplos abaixo.

### 2. Uso Rápido com o SDK (Local em RAM - 0ms de Rede)

```javascript
import { PixValidatorPro } from './pixvalidator-pro.js';

// 1. Decodificar e Auditar Pix Copia e Cola
const resultado = PixValidatorPro.decodificar('<codigo-pix-copia-e-cola>');

console.log(resultado.valido); // true
console.log(resultado.transacao.valorFormatado);
console.log(resultado.chave.valor);
console.log(resultado.chave.tipo); // "EMAIL"
console.log(resultado.recebedor.nome);
console.log(resultado.seguranca.crcValido); // true (Autêntico e íntegro)

// 2. Gerar código Pix Copia e Cola estático
const novoPix = PixValidatorPro.gerarPix({
  chave: 'sua-chave@exemplo.com.br',
  nome: 'MINHA EMPRESA LTDA',
  cidade: 'SAO PAULO',
  valor: 120.00,
  txid: 'PEDIDO9912',
  infoAdicional: 'Assinatura Mensal'
});

console.log(novoPix.payload); // String completa pronta para copiar e colar
```

### 3. Chamadas HTTP Diretas via Curl

```bash
# Decodificar e validar integridade do Pix
curl -X POST "https://<endpoint-cloudflare>/api/pix/decodificar" \
  -H "Content-Type: application/json" \
  -d '{"codigo": "<codigo-pix-copia-e-cola>"}'

# Gerar novo código Pix Copia e Cola
curl -X POST "https://<endpoint-cloudflare>/api/pix/gerar" \
  -H "Content-Type: application/json" \
  -d '{
    "chave": "sua-chave@exemplo.com.br",
    "nome": "MINHA EMPRESA LTDA",
    "cidade": "SAO PAULO",
    "valor": 150.00,
    "txid": "PEDIDO1029"
  }'

# Validação isolada de chave
curl -X GET "https://<endpoint-cloudflare>/api/pix/chave?chave=<chave-pix>"

# Validação em lote (Batch) de Chaves — até 50 chaves Pro ou 5 gratuitas
curl -X POST "https://<endpoint-cloudflare>/api/pix/validar-lote" \
  -H "Content-Type: application/json" \
  -d '{"chaves": ["sua-chave@exemplo.com.br", "<cpf-ou-cnpj>", "+5511999999999"]}'
```

---

## 🛡️ Rate Limiting & Proteção de Cotas

- **Sem chave:** até 60 req/min por isolate de borda (chave não é obrigatória para uso básico).
- **Plano Pro / Enterprise (`x-api-key`):** até 300 req/min.
- Para processamento em volume (conciliação bancária/checkouts massivos), utilize a rota de lote (`/api/pix/validar-lote`) para validar até 50 itens por chamada.
- O contador em memória do Worker é local por isolate e não representa uma cota diária global centralizada.

---

## 🧪 Bateria de Testes

Para executar os testes unitários com validações de CRC16 e benchmarks de performance:

```bash
npm test
```

---

## 📄 Licença

Distribuído sob a licença [MIT](LICENSE).
