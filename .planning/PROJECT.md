# Minha Loja (nome provisório)

## What This Is

Uma plataforma de e-commerce completa e própria (sem depender de SaaS tipo Shopify), com um painel administrativo (back-office) e uma loja (storefront) com checkout próprio, sem redirecionar o cliente para terceiros. É genérica o suficiente para vender qualquer tipo de produto físico (nicho ainda não definido), mas o catálogo inicial será pequeno (até ~200 produtos). Será usada com tráfego pago, então precisa ser rápida, mobile-first e otimizada para conversão.

## Core Value

O dono da loja consegue cadastrar produtos, configurar a aparência da loja (cores, banners, layout) sem tocar em código, e o cliente consegue completar uma compra do zero até o pagamento (Pix ou cartão) dentro do próprio site, sem fricção.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Painel admin protegido por autenticação (`/admin`)
- [ ] Dashboard com métricas (vendas do dia/mês, ticket médio, produtos mais vendidos, pedidos pendentes) e espaço para configurar pixels (Meta, TikTok, GA4)
- [ ] CRUD completo de produtos (título, descrição rich text, preço, preço promocional, SKU, categoria, variações tamanho/cor, estoque por variação, múltiplas fotos com ordenação/capa, status ativo/rascunho/esgotado)
- [ ] Upload de imagens com preview e recorte; alerta de estoque baixo
- [ ] Gestão de categorias, subcategorias e vitrines temáticas (ex: "Ofertas da semana")
- [ ] Editor visual de tema (cor primária/secundária/CTA, fonte, logo, favicon) refletindo em tempo real sem deploy
- [ ] Editor de banners (home/categorias) com upload, texto, link e agendamento de início/fim
- [ ] Editor de layout de home (templates: grid, carrossel, destaque, prova social)
- [ ] Gestão de pedidos (status: aguardando pagamento, pago, em separação, enviado, entregue, cancelado), detalhe do pedido, atualização manual de status + código de rastreio
- [ ] Gestão de clientes com histórico de pedidos
- [ ] Cupons e promoções (%, valor fixo, frete grátis) com regras de validade e uso mínimo
- [ ] Configuração de frete (frete fixo por região/CEP; integração com Correios/transportadora como evolução)
- [ ] Home da loja configurável (banner principal, grid de produtos com filtros de categoria/preço/tamanho, ordenação, seções configuráveis)
- [ ] Página de produto (PDP): galeria com zoom, preço com desconto riscado, seleção de variação, estoque disponível, prova social, "Comprar agora" + "Adicionar ao carrinho", produtos relacionados
- [ ] Carrinho: drawer lateral + página completa, atualizar quantidade, remover item, aplicar cupom, ver subtotal
- [ ] Checkout próprio em etapas: identificação (com opção de convidado) → entrega (CEP via ViaCEP + cálculo de frete) → pagamento (Pix com QR Code/copia-e-cola ou cartão parcelado) → confirmação → página de obrigado com status
- [ ] Camada de abstração `PaymentProvider` (createPixCharge, createCardCharge, getPaymentStatus, handleWebhook) com adapter mock/stub inicialmente, gateway definitivo plugável depois
- [ ] Webhook de pagamento atualizando status do pedido automaticamente
- [ ] Boas práticas de CRO: mobile-first, CTA sticky, prova social, frete grátis calculado e exibido, imagens otimizadas (WebP, lazy loading)

### Out of Scope

- Gateway de pagamento definitivo — usuário ainda não decidiu; construir interface abstrata + mock/stub agora, plugar gateway real depois sem reescrever o checkout
- Multi-loja / multi-tenant — uma única loja por instalação por enquanto
- Internacionalização (multi-idioma/multi-moeda) — foco no mercado brasileiro (Real, CEP, Correios)
- App mobile nativo — apenas web responsivo mobile-first
- Marketplace (múltiplos vendedores) — fora de escopo, é uma loja própria

## Context

- Tráfego será majoritariamente pago (Meta/Google/TikTok Ads), portanto performance e CRO são prioridades desde o início, não polimento tardio
- Nicho definido em 2026-07-27: moda/vestuário (roupas, calçados, acessórios). O storefront (Fase 3) foi construído antes dessa decisão com um visual propositalmente genérico — agora está em processo de redesign visual focado em moda, alta conversão e credibilidade de marca
- Nome da marca ainda não decidido — usar placeholder configurável via `store_settings`, trocável sem deploy
- Escala inicial pequena (até ~200 produtos), mas o schema deve suportar crescimento sem retrabalho maior
- Usuário único administrando a loja (não é um time grande de operação)

## Constraints

- **Tech stack**: Next.js (App Router) + TypeScript + TailwindCSS no frontend; API Routes do Next.js (ou Nest/Express se necessário) no backend — definido pelo usuário
- **Banco de dados**: Supabase via Prisma ORM — definido pelo usuário
- **Storage de imagens**: S3-compatível (ex: Cloudflare R2) — definido pelo usuário
- **Autenticação**: Better Auth para admin (substitui NextAuth, que entrou em modo de manutenção — decisão tomada após pesquisa, confirmada pelo usuário); checkout como convidado para cliente
- **Deploy**: Vercel (frontend) + banco gerenciado — definido pelo usuário
- **Configurabilidade**: cores/fontes/banners/textos de destaque vêm de tabela `store_settings` no banco, nunca hardcoded — requisito explícito do usuário
- **Pagamento**: interface `PaymentProvider` desacoplada — gateway real só entra depois de decisão explícita do usuário
- **Ordem de construção pedida**: 1) schema Prisma 2) painel admin 3) loja/storefront 4) checkout

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Gateway de pagamento adiado, com PaymentProvider abstrato + mock adapter | Usuário ainda não escolheu entre Mercado Pago/Pagar.me/Asaas; não travar o resto do build por isso | — Pending |
| Fluxo estruturado GSD (fases: schema → admin → loja → checkout) | Escopo grande demais para uma sessão só; usuário escolheu GSD sobre abordagem direta | — Pending |
| Escala inicial pequena (~200 produtos) mas schema pensado para crescer | Evita retrabalho de schema mais tarde sem over-engineering agora | — Pending |
| Modo YOLO, granularidade Coarse, execução paralela, pesquisa habilitada, plan-check e verifier habilitados | Preferências do usuário para este projeto | — Pending |
| Better Auth em vez de NextAuth para autenticação do admin | Pesquisa mostrou que NextAuth está em modo de manutenção (v5 travada em beta); Better Auth é o sucessor ativamente mantido para Next.js App Router | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-24 after initialization*
