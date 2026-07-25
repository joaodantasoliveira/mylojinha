# Requirements: Minha Loja

**Defined:** 2026-07-24
**Core Value:** O dono da loja consegue cadastrar produtos e configurar a aparência da loja sem tocar em código, e o cliente consegue completar uma compra do zero até o pagamento (Pix ou cartão) dentro do próprio site, sem fricção.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Autenticação (AUTH)

- [x] **AUTH-01**: Dono da loja consegue fazer login no painel admin (`/admin`) com Better Auth
- [x] **AUTH-02**: Rotas de admin são protegidas — usuário não autenticado é redirecionado para login
- [x] **AUTH-03**: Sessão do admin persiste entre navegações/refresh

### Produtos (PROD)

- [x] **PROD-01**: Admin pode criar/editar/excluir produtos (título, descrição rich text, preço, preço promocional, SKU, categoria, status ativo/rascunho/esgotado)
- [x] **PROD-02**: Admin pode cadastrar variações de produto (tamanho/cor) com estoque independente por variação
- [x] **PROD-03**: Admin pode fazer upload de múltiplas imagens por produto, reordenar e definir foto de capa
- [x] **PROD-04**: Admin recebe alerta visual de estoque baixo por variação

### Categorias e Vitrines (CAT)

- [x] **CAT-01**: Admin pode criar/editar categorias e subcategorias
- [x] **CAT-02**: Admin pode criar coleções/vitrines temáticas (ex: "Ofertas da semana") associando produtos

### Tema e Layout (THEME)

- [x] **THEME-01**: Admin pode configurar cor primária, secundária, cor de CTA, fonte, logo e favicon, refletindo na loja sem deploy
- [x] **THEME-02**: Admin pode criar/editar banners (home/categoria) com imagem, texto, link e agendamento de início/fim
- [x] **THEME-03**: Admin pode compor a home a partir de seções configuráveis (grid, carrossel, destaque, prova social)

### Pedidos (ORDER)

- [x] **ORDER-01**: Admin visualiza lista de pedidos com status (aguardando pagamento, pago, em separação, enviado, entregue, cancelado)
- [x] **ORDER-02**: Admin visualiza detalhe do pedido (itens, cliente, endereço, forma de pagamento)
- [x] **ORDER-03**: Admin pode atualizar status do pedido manualmente e adicionar código de rastreio

### Clientes (CUST)

- [x] **CUST-01**: Admin visualiza lista de clientes (originados do checkout como convidado) com histórico de pedidos

### Cupons (COUP)

- [x] **COUP-01**: Admin pode criar cupons (% , valor fixo, frete grátis) com validade e valor mínimo de pedido
- [x] **COUP-02**: Cliente pode aplicar cupom no carrinho/checkout, com validação e recálculo do total feitos no servidor

### Frete (SHIP)

- [x] **SHIP-01**: Admin pode configurar frete fixo por região/faixa de CEP
- [x] **SHIP-02**: Checkout calcula e exibe o valor do frete com base no CEP informado

### Rastreamento/Pixels (PIXEL)

- [x] **PIXEL-01**: Admin pode configurar IDs de Meta Pixel, GA4 e TikTok Pixel pelo painel, sem precisar de deploy
- [x] **PIXEL-02**: Eventos padrão (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase) disparam automaticamente na loja e checkout

### Dashboard (DASH)

- [x] **DASH-01**: Admin visualiza métricas de vendas do dia/mês, ticket médio, produtos mais vendidos e pedidos pendentes

### Home da Loja (HOME)

- [x] **HOME-01**: Cliente visualiza banner principal, grid de produtos com filtros (categoria, preço, tamanho) e ordenação
- [x] **HOME-02**: Cliente visualiza seções configuráveis (mais vendidos, lançamentos, ofertas) definidas pelo admin

### Página de Produto (PDP)

- [x] **PDP-01**: Cliente visualiza galeria de fotos com zoom, preço com desconto riscado (se houver), seleção de variação e estoque disponível
- [x] **PDP-02**: Cliente pode clicar em "Comprar agora" (vai direto pro checkout) ou "Adicionar ao carrinho"
- [x] **PDP-03**: Cliente visualiza produtos relacionados

### Carrinho (CART)

- [x] **CART-01**: Cliente pode adicionar/remover itens e atualizar quantidade no carrinho (drawer lateral + página completa) sem sair da página
- [x] **CART-02**: Cliente visualiza subtotal e barra de progresso de frete grátis (quando configurado)

### Checkout (CHK)

- [x] **CHK-01**: Cliente completa identificação com opção de checkout como convidado (nome, e-mail, telefone)
- [x] **CHK-02**: Cliente informa CEP com busca automática de endereço (ViaCEP) e vê o frete calculado
- [x] **CHK-03**: Cliente paga via Pix (QR Code + copia e cola) ou cartão de crédito parcelado, através da interface `PaymentProvider` (mock adapter no v1)
- [x] **CHK-04**: Cliente revisa resumo do pedido antes de confirmar
- [x] **CHK-05**: Cliente vê página de obrigado com status do pagamento atualizado em tempo real (polling/webhook)
- [x] **CHK-06**: Webhook de pagamento atualiza automaticamente o status do pedido, com tratamento idempotente

### Performance e CRO (CRO)

- [x] **CRO-01**: Loja é mobile-first e responsiva em todas as páginas do fluxo de compra
- [x] **CRO-02**: Imagens são otimizadas (WebP/AVIF) com lazy loading
- [x] **CRO-03**: Barra fixa de "adicionar ao carrinho"/"comprar agora" visível no mobile durante rolagem na PDP

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Prova Social e Recuperação

- **SOCIAL-01**: Cliente pode ver avaliações reais de outros compradores
- **SOCIAL-02**: Sistema envia recuperação de carrinho abandonado (e-mail/WhatsApp)

### Growth

- **GROWTH-01**: Cupom aplicado automaticamente via parâmetro de URL/UTM
- **GROWTH-02**: Upsell pós-compra (order bump) no checkout/obrigado
- **GROWTH-03**: Seções de home testáveis em A/B

### Frete Real

- **SHIP-V2-01**: Integração com API real de transportadora (Correios/Melhor Envio/SuperFrete)

### Pagamento Real

- **PAY-V2-01**: Gateway de pagamento definitivo (Mercado Pago/Pagar.me/Asaas) substituindo o mock adapter

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Page builder / CMS drag-and-drop completo | O editor de seções/tema/banners já cobre a flexibilidade necessária com muito menos complexidade |
| Múltiplos gateways de pagamento simultâneos / troca dinâmica por pedido | Prematuro — ainda não há nem um gateway definitivo escolhido; a abstração `PaymentProvider` já resolve a troca futura |
| RBAC / múltiplos usuários admin com permissões | Loja tem um único operador; complexidade especulativa |
| App mobile nativo | Fora de escopo explícito do usuário — web responsivo mobile-first é suficiente |
| Marketplace / múltiplos vendedores | Fora de escopo explícito do usuário — é uma loja própria, não um marketplace |
| Internacionalização (multi-idioma/multi-moeda) | Foco 100% no mercado brasileiro (CEP, Pix, Correios, BRL) |
| Contadores de urgência falsos / fake social proof | Risco legal sob o CDC (Código de Defesa do Consumidor) além de risco de reputação |
| Programa de fidelidade/pontos | Precisa de volume de recompra que a loja ainda não tem; prematuro |
| BI/analytics completo dentro do admin | GA4/Ads Manager já cobrem isso; dashboard do admin foca em métricas operacionais simples |

## Traceability

Which phases cover which requirements. Filled during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 2 | Complete |
| AUTH-02 | Phase 2 | Complete |
| AUTH-03 | Phase 2 | Complete |
| PROD-01 | Phase 2 | Complete |
| PROD-02 | Phase 2 | Complete |
| PROD-03 | Phase 2 | Complete |
| PROD-04 | Phase 2 | Complete |
| CAT-01 | Phase 2 | Complete |
| CAT-02 | Phase 2 | Complete |
| THEME-01 | Phase 2 | Complete |
| THEME-02 | Phase 2 | Complete |
| THEME-03 | Phase 2 | Complete |
| ORDER-01 | Phase 2 | Complete |
| ORDER-02 | Phase 2 | Complete |
| ORDER-03 | Phase 2 | Complete |
| CUST-01 | Phase 2 | Complete |
| COUP-01 | Phase 2 | Complete |
| SHIP-01 | Phase 2 | Complete |
| PIXEL-01 | Phase 2 | Complete |
| DASH-01 | Phase 2 | Complete |
| HOME-01 | Phase 3 | Complete |
| HOME-02 | Phase 3 | Complete |
| PDP-01 | Phase 3 | Complete |
| PDP-02 | Phase 3 | Complete |
| PDP-03 | Phase 3 | Complete |
| CART-01 | Phase 3 | Complete |
| CART-02 | Phase 3 | Complete |
| CRO-01 | Phase 3 | Complete |
| CRO-02 | Phase 3 | Complete |
| CRO-03 | Phase 3 | Complete |
| COUP-02 | Phase 4 | Complete |
| SHIP-02 | Phase 4 | Complete |
| CHK-01 | Phase 4 | Complete |
| CHK-02 | Phase 4 | Complete |
| CHK-03 | Phase 4 | Complete |
| CHK-04 | Phase 4 | Complete |
| CHK-05 | Phase 4 | Complete |
| CHK-06 | Phase 4 | Complete |
| PIXEL-02 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 39 total (corrected from initial stale count of 33 — recounted directly from the list above during roadmap creation)
- Mapped to phases: 39/39 ✓
- Unmapped: 0

**Phase 1 (Schema & Foundation)** owns no requirement directly — it is foundational infrastructure (data model, migrations, seed data, `store_settings` cache mechanism) that Phase 2, 3, and 4 requirements depend on.

---
*Requirements defined: 2026-07-24*
*Last updated: 2026-07-24 after roadmap creation (traceability filled, requirement count corrected to 39)*
