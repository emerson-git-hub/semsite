# Arquitetura e Regras Fixas — SemSite

Este documento define as decisões técnicas, visuais e de negócio **imutáveis** do **SemSite**, um Micro SaaS web de prospecção de negócios locais sem site combinado com um CRM simplificado, voltado para criadores de sites, freelancers e agências no Brasil.

Todas as etapas futuras de desenvolvimento devem respeitar estritamente as diretrizes abaixo.

---

## 1. Diretrizes Visuais (Exclusivamente Light Mode)

O SemSite adota uma identidade visual limpa, minimalista e **exclusivamente em Light Mode**. Não deve ser implementado Dark Mode nem alternador de tema.

| Token | Uso | Valor Hex |
| :--- | :--- | :--- |
| Fundo da aplicação | Background principal das páginas | `#F8FAFC` |
| Superfícies / Cartões | Cards, cabeçalho, painéis e modais | `#FFFFFF` |
| Texto principal | Títulos, corpo de texto e contraste primário | `#0F172A` |
| Bordas | Divisores, contornos de cards e inputs | `#E2E8F0` |

### Boas práticas de UI
- Manter alto contraste e legibilidade seguindo a paleta base acima.
- Priorizar layouts responsivos, espaços em branco generosos e componentes objetivos sem poluição visual.
- Não usar `dark:` utilities do Tailwind CSS nem `prefers-color-scheme: dark`.

---

## 2. Stack Tecnológica (100% Serverless)

A arquitetura é integralmente serverless, evitando manutenção de servidores dedicados e otimizando custo fixo operacional.

| Camada | Tecnologia | Responsabilidade |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript + Tailwind CSS + React Router | SPA estática hospedada no Cloudflare Pages |
| **Backend / API** | Cloudflare Pages Functions (`functions/api/**`) | Endpoints serverless (healthcheck, busca na Serper.dev, webhooks de pagamento, validação Turnstile) |
| **Banco de Dados** | Supabase PostgreSQL com **RLS (Row Level Security)** | Persistência de usuários, perfis, buscas, leads, funil do CRM e assinaturas |
| **Autenticação** | Supabase Auth (**Login com Google**) | Autenticação exclusiva e simplificada via OAuth Google |
| **Busca Local** | **Serper.dev** | Consulta de estabelecimentos locais (negócios sem website) sempre via backend |
| **Pagamentos** | **Cakto** | Checkout e gestão de assinaturas recorrentes com atualização via webhook |
| **Proteção Anti-Bot** | Cloudflare Turnstile | Proteção em fluxos sensíveis (login/busca) contra abuso automatizado |

---

## 3. Modelo de Planos e Regras de Negócio

| Plano | Valor | Limite de Prospecção |
| :--- | :--- | :--- |
| **Grátis** | R$ 0,00 | **5 leads únicos** |
| **Pro** | **R$ 49,90/mês** | **500 leads** |

### Regras fixas de produto
1. **Sem disparos automáticos de WhatsApp**: o SemSite **nunca** realizará disparos automáticos, envio em massa, robôs ou integração com APIs não oficiais de WhatsApp. Qualquer contato do criador de sites com o lead é sempre manual e de responsabilidade do usuário.
2. **Controle de cota no servidor**: a validação de limites de leads dos planos Grátis e Pro deve ocorrer no backend (Cloudflare Pages Functions + banco Supabase), nunca confiando apenas no estado do frontend.
3. **Isolamento de dados com RLS**: todas as tabelas do Supabase com dados de usuários e leads devem possuir Row Level Security ativado e políticas restritas ao `auth.uid()`.
4. **Atualização de assinatura via webhook validado**: mudanças de plano (ativação, renovação, cancelamento/inadimplência) vindas da Cakto devem ser validadas via `PAYMENT_WEBHOOK_SECRET` nas Pages Functions antes de atualizar o banco usando `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Estrutura de Rotas do Frontend

- `/` — **Landing Page**: apresentação da proposta de valor, planos e chamada para ação.
- `/login` — **Login**: acesso à plataforma via conta Google (Supabase Auth).
- `/buscar` — **Buscar Leads**: prospecção de negócios locais sem site por nicho e cidade/região.
- `/crm` — **CRM**: acompanhamento simplificado do funil comercial dos leads salvos.
- `/plano` — **Meu Plano**: visualização de consumo da cota atual e upgrade para o plano Pro (Cakto).

---

## 5. Segurança e Variáveis de Ambiente

As credenciais devem respeitar rigorosamente a separação entre ambiente cliente e servidor:

- **Variáveis públicas (expostas no build Vite, prefixo `VITE_`)**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_TURNSTILE_SITE_KEY`
  - `VITE_CAKTO_CHECKOUT_PRO_URL`
- **Variáveis secretas (exclusivas das Cloudflare Pages Functions — NUNCA prefixar com `VITE_`)**:
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `SERPER_API_KEY`
  - `TURNSTILE_SECRET_KEY`
  - `PAYMENT_WEBHOOK_SECRET`

Arquivos `.env` e `.env.local` nunca devem ser versionados no Git (estão bloqueados no `.gitignore`).
