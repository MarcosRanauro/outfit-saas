# CONTEXT.md

> Memória viva do projeto. Atualizar ao final de cada implementação relevante.
> Este arquivo é a principal fonte de contexto para a IA retomar o trabalho entre sessões.

---

## 1. Estado atual do projeto

**Status:** Em produção
**Versão:** 1.10.0
**Última atualização:** 2026-12-17
**Domínio:** miaoutfitai.com.br
**Próxima ação recomendada:** Avaliar backlog de decisões em [`DECISOES.md`](./DECISOES.md): (1) Retomada do Provador Virtual (Try-On); (2) Landing Page com visuais reais do Armário/Arara v1.9.0.

---

## 2. O que já está funcionando

### Infraestrutura
- [x] Next.js 16 App Router + TypeScript + Tailwind CSS v4
- [x] Supabase (PostgreSQL + Auth + Storage) — região São Paulo
- [x] Vercel — domínio miaoutfitai.com.br com redirect www → sem www (308)
- [x] PWA completo (service worker, manifest, instalação Android e iOS)
- [x] Google Analytics (G-BE79RBHKKT)
- [x] Sentry — monitoramento de erros client + server (`@sentry/nextjs`, DSN via `NEXT_PUBLIC_SENTRY_DSN`)

### Autenticação
- [x] Login email/senha + Google OAuth
- [x] Recuperação de senha e confirmação de e-mail (**"Confirm email" ligado** em 2026-10-16; SMTP próprio via Resend, remetente `noreply@miaoutfitai.com.br`; fluxo e-mail/senha testado em produção)
- [x] Trigger automático de criação de perfil no cadastro
- [x] Middleware de proteção de rotas autenticadas

### Sistema visual
- [x] Dois modos: Édition Claire (claro) e Dark Edition (escuro)
- [x] Toggle pill "Édition Claire / Dark Edition" com persistência em localStorage
- [x] Variáveis CSS `--ec-*` — troca de modo via classe `html.mode-dark`
- [x] **Identidade Visual Vetorial (`MiaLogo.tsx`):** componente SVG com 10 variações (`1a`, `1a-horizontal`, `1a-favicon`, `1b`, `1b-horizontal`, `4a`, `4a-horizontal`, `4b`, `4b-favicon`, `5`) e constantes `MIA_BRAND_DEFAULTS` com alternância automática via `--ec-*`
- [x] Assets SVG estáticos com `@media (prefers-color-scheme: dark)` em `public/logos-mia-ai/` e `public/favicon/`
- [x] Favicons (`favicon.svg`, `favicon.ico`, PNGs 16–512px) e ícones PWA (`apple-touch-icon.png`, `maskable` com margem de segurança) gerados a partir das variantes `4b-favicon` e `4b` em `scripts/generate-favicon.js`
- [x] Landing page redesenhada nos dois modos (desktop + mobile) com `<MiaLogo />` na navbar e footer
- [x] Login/cadastro com split screen 60/40 (ilustração aquarela + formulário) e `/esqueci-senha` com `<MiaLogo />`
- [x] Página `/sobre` no padrão Édition Claire com emblema `5` travado em `theme="claire"`
- [x] Página `/offline` (PWA) com emblema `5` e adaptação automática a Claire/Dark Edition
- [x] Fontes: `Cormorant Garamond` (300/400/600 normal & italic, `latin` + `latin-ext` via `next/font/google`) + `Inter` + `Bebas Neue`

### Closet
- [x] CRUD de peças com upload, compressão e moderação automática (opções unificadas em `src/config/piece-options.ts`; `POST /api/pieces` blindado com Zod, `isOwnedStorageUrl` e rollback de `piece_photos`; `ClosetQuickAddModal` unificado via `POST /api/pieces`)
- [x] Tabela `piece_photos` — múltiplas fotos por peça com RLS
- [x] Seleção de capa — atualiza `is_cover` em `piece_photos` e `photo_url` em `pieces`
- [x] Análise automática com visão computacional (Mia) — badge MIA nos campos
- [x] Campos: categoria, cor primária/secundária, descrição, notas, fit, estação, estilo
- [x] **Visão Armário Interativo (`InteractiveWardrobe.tsx`)**:
  - Armário nórdico arquitetônico com seções unificadas no estilo boutique de luxo (1º Cabideiro Principal com varão de latão para Blusas/Casacos, 2º Calceiro Tátil com varão de latão e cabides suspensos para Calças/Saias, 3º Sapateira vitrine horizontal iluminada por LED dourado, 4º Prateleira Vitrine de Bolsas/Acessórios em deck de vidro)
  - Hotspots interativos com contagem de peças e badge pulsante
  - Bandeja rápida de inspeção/drawer de categoria (`compartment-focus-panel`)
  - Modal dividido de detalhe da peça (`.wardrobe-modal-overlay`): galeria de fotos com badge de capa e Estúdio IA (`✦`), tabela de specs, tags, análise de visão Mia e botões de ação (Peça Âncora, Gerar Look e Foto Estúdio IA)
- [x] **Header Unificado & Barra de Contexto (`AppNavbar.tsx`, `closet.css`)**:
  - Logo editorial `Mia` + `Outfit AI`, 4 abas principais (**Meu Closet**, **Lookbook Arara**, **Mia**, **Perfil** — sem `BottomNav`, com segunda linha integrada no mobile/tablet `<= 900px`), seletor de tema em pílula ("Édition Claire" / "Dark Edition") e botão `+ Nova Peça`
  - `.context-bar`: título com chip de quantidade, pílula de clima dinâmica com simulação e alternância ao clique, seletor de visualização ("Armário Tátil" / "Visão Grid"), atalhos com IA (`✦` Sugestão, `♡` Wishlist) e botão para Drawer de Filtros com badge
  - `.filter-chips-bar`: campo de busca arredondado e chips com contadores em tempo real para categorias e peças âncora
- [x] **Onboarding Rápido ("First-Minute Magic") (`FirstMinuteMagicModal.tsx`, `src/lib/first-minute-onboarding.ts`)**:
  - Modal exibido apenas em closets vazios (`pieces.length === 0`) após `ClosetOnboarding` e `ClosetTour`, sem sobreposição a modais prioritários e com dispensa persistida em `localStorage` (`mia-first-minute-dismissed`)
  - Botão de 1 clique **"Testar com peça de demonstração"** que insere um blazer demo na tabela `pieces` com imagem local (`public/images/demo-piece-blazer.png`) e análise da Mia pré-preenchida (sem APIs pagas ou consumo de créditos), respeitando plano/RLS e abrindo o detalhe da peça imediatamente
  - Botão para `/closet/nova-peca` e opção **"Explorar primeiro"**
- [x] **Responsividade Mobile & Prevenção de Vazamentos**:
  - `html, body` com `background-color: var(--ec-bg-primary)` dinâmico, `overflow-x: clip;` e `overscroll-behavior-x: none;` (eliminando a tarja preta de fundo `#080808` no modo claro)
  - `overscroll-behavior-x: contain;` em todos os carrosséis de toque
  - Escalonamento fluido de cabides e decks para dispositivos de 360px a 414px
- [x] Toggle de visualização `[ 🚪 Armário | ⊞ Grid ]` com persistência em `localStorage`
- [x] Grid 1–5 colunas com persistência via localStorage
- [x] Drawer de filtros (desktop) / bottom sheet (mobile)
- [x] Chips de grupo: Todos / Roupas / Calçados / Acessórios
- [x] Peças âncora (até 2 peças simultâneas via `src/lib/anchor-pieces.ts`, com substituição por categoria/grupo e migração de `anchor_piece`)
- [x] object-position: top nos cards (não corta colarinho/ombros)
- [x] Sistema visual --ec-* aplicado nos dois modos (Édition Claire / Dark Edition)

### Nova Peça (`/closet/nova-peca`)
- [x] Foto única — sem botão + para adicionar fotos adicionais
- [x] Análise automática da Mia ao adicionar foto
- [ ] Botão "Foto com modelo (IA)" → FASHN product-to-model (oculto na UI via `MODEL_PHOTO_ENABLED = false`)
- [x] Botão "Manequim fantasma" → Photoroom Ghost Mannequin (1 crédito API, ação de destaque na UI)
- [x] Animação de scanner no loading (linha animada + cantos + progress bar + dots)
- [x] Dica: "Use uma foto nítida da frente da peça para melhores resultados"
- [x] TrialExpiredModal integrado
- [x] Fotos salvas em `piece_photos` no momento de salvar a peça

### Detalhe da Peça (`/closet/[id]`)
- [x] Página dedicada — modal antigo removido
- [x] Foto principal com object-fit: contain
- [x] Thumbs com badge "Capa" na foto de capa e badge ✦ nas fotos de estúdio
- [x] Clicar na thumb → troca foto principal + atualiza is_cover no banco + atualiza photo_url em pieces
- [x] Botão + nas thumbs → adiciona nova foto à peça (upload + insert em piece_photos)
- [x] Botão "Manequim fantasma" em destaque (Photoroom; FASHN "Foto com modelo (IA)" oculto via `MODEL_PHOTO_ENABLED = false`) — novas fotos adicionadas em piece_photos sem remover as existentes
- [x] Animação de scanner no loading
- [x] Modo visualização (padrão) — campos como texto estático
- [x] Botão "Editar" ativa campos editáveis
- [x] Botão "Salvar" faz UPDATE em pieces e volta para visualização
- [x] Botão "Cancelar" descarta alterações
- [x] Botão "Excluir peça" com confirmação e hover vermelho

### Lookbook
- [x] **Visão Arara Boutique (`OutfitRack.tsx`)**:
  - Arara metálica horizontal com cabides suspensos animados via `framer-motion`
  - Hotspot interativo com contagem total de looks cadastrados
  - Card inferior detalhado com Por que Funciona (análise Mia AI), tags de ocasião e lista de peças que compõem o outfit
  - Ação rápida para selecionar e acionar a peça no closet ou gerar variação
- [x] Toggle de visualização `[ 🧥 Arara | ⊞ Cards ]` com persistência em `localStorage`
- [x] Cards com layout split: foto principal esquerda (42%) + info/thumbs direita
- [x] Thumbs na base do card (52×52px)
- [x] Grid 2 colunas no desktop, 1 coluna no mobile
- [x] Busca em tempo real por nome do outfit
- [x] Chips de ocasião + drawer de filtros
- [x] Página de detalhe do outfit (split 50/50)
- [x] Thumbs no detalhe trocam foto principal
- [x] Sistema --ec-* aplicado nos dois modos (Édition Claire / Dark Edition)
- [x] **Diário de Looks Semanal (`OutfitWeeklyDiary.tsx` + `useOutfitHistory.ts`)**:
  - Persistência real na tabela `outfit_history` ao clicar em **"Usar hoje"** / **"Usar este look hoje"** (Arara, Cards e `/lookbook/[id]`) com data local `YYYY-MM-DD` e ocasião
  - Toggle imediato `"✓ Usado hoje"` e indicador sutil `"Usado hoje"` / `"Usado há X dias"` nos últimos 7 dias
  - Painel semanal *"O que vesti nesta semana"* integrado em `/lookbook` com navegação entre semanas (Seg–Dom), miniaturas das peças com `next/image`, link para `/lookbook/[id]`, registro rápido em dias vazios e remoção segura (`id` + `user_id`)

### Outfit IA
- [x] Geração de 5 outfits com clima real
- [x] Seleção de período e ocasião
- [x] Salvar no Lookbook

### Chat Mia
- [x] Personalidade carioca, quick actions, cards inline, typing indicator
- [x] Redesign Édition Claire / Dark Edition — variáveis `--ec-*` em todos os elementos
- [x] Header com avatar, dot de status, badge de clima clicável (`MiaWeatherModal` com busca por cidade via `/api/weather`, temperatura/condição manual para viagem/sem GPS e restauração do clima local)
- [x] Barra de ações rápidas com seletor de até 2 peças âncora direto no chat (`MiaAnchorPickerModal`), filtros de ocasião (`Trabalho`, `Casual`, `Date / Noite`, `Evento`), indicação explícita de âncoras ativas e isolamento de `🛍️ O que comprar?` / `💡 Dica de moda` (não enviam `anchorPieces`)
- [x] Balões Mia/usuário, typing indicator, até 2 peças âncora acima do input com remoção individual e limpeza, input pill 16px com clearance para navbar
- [x] **Diversidade, Personalidades & Blindagem (`/api/mia/chat`, `src/lib/mia-chat-diversity.ts`):**
  - Embaralhamento Fisher-Yates de peças/categorias e bloco anti-repetição consultando `outfits` e `outfit_history` (`temperature: 0.75`, `maxDuration = 60`)
  - Refino de `getSystemPrompt` com títulos semânticos limpos, regras de câmera/cores condicionadas a foto/vídeo e ressalva de calor (`> 27°C`) na Regra das 3 Peças
  - Blindagem de tags `[MIA_OUTFITS]` / `[MIA_WISHLIST]` truncadas ou malformadas, limite de 20 mensagens no histórico, proteção contra clique duplo na wishlist e fallback silencioso de `POST /api/mia/extract-date`
- [x] **Cards de Looks e Peças (`MiaLookCard.tsx`, `src/lib/mia-chat-format.ts`)**:
  - Suporte a 1 até 3 looks estruturados por resposta em `/api/mia/chat` (validação Zod preservada em `aiOutfitsSchema` e resolução ordenada de `piece_ids`)
  - Grid responsivo generoso (até 3 colunas no desktop, 2 colunas em telas médias, empilhamento limpo no mobile `375px`/`390px`)
  - Exibição integral de todas as peças do look sem truncamento `+N`, miniaturas com `<Image fill />` (`object-fit: contain`), categoria, nome legível e `<Link href="/closet/[id]">`
  - Salvamento no Lookbook com feedback imediato (`✓ Salvo no Lookbook`) e proteção contra clique duplo
  - Renderização segura de negritos (`**texto**`) e separadores (`---`) em React sem `dangerouslySetInnerHTML`

### Wishlist
- [x] Sugestões de IA com prioridade, salvar, marcar como comprado

### Perfil
- [x] Layout editorial responsivo centralizado (`max-width: 1040px`) com grid de 2 colunas no desktop (`< 768px` em 1 coluna) e uso exclusivo das variáveis `--ec-*` em **Édition Claire** (`Cormorant Garamond` 600 + acento terracota + botões pílula) e **Dark Edition** (`Inter` 300 uppercase + dourado cirúrgico em badge, barras de progresso e CTA principal)
- [x] Cabeçalho editorial (`ProfileHeader.tsx`) com avatar circular via `<Image />` (`next/image`) e crop (`AvatarCrop`), nome/e-mail, badge do plano (`Pro`, `Trial` ou `Free`), stats clicáveis (`<Link>` para `/closet` e `/lookbook`) e destaques recentes (última peça + último outfit com `<Image />`)
- [x] Card de Dados pessoais & Estilo (`ProfilePersonalForm.tsx`) com edição inline/completa, labels `11px` uppercase, inputs `16px` sem zoom iOS e feedback visual de salvamento (`✓ Alterações salvas`)
- [x] Card de Plano, Consumo & Créditos (`ProfilePlanCard.tsx`) com barras finas para **Peças cadastradas** (`X / 20 peças` no Trial/Free ou `X peças (Ilimitado)` no Pro) e **Manequim fantasma + Créditos extras (`extra_ghost_credits`)** com tetos reais (`20` no Pro, `3` no Trial ativo, `0` no Free expirado sem `NaN`/`Infinity`) — respeitando `MODEL_PHOTO_ENABLED = false` e `TRYON_ENABLED = false` — e botões em pílula para Stripe Checkout/Portal e `StudioCreditsModal` (`Comprar +Fotos Extras`)
- [x] Rodapé de conta & LGPD (`ProfileDangerFooter.tsx`) com divisor `0.5px solid var(--ec-border)`, links via `<Link>` (`Sobre`, `FAQ`, `Termos`, `Privacidade`), logout e modal de exclusão LGPD (`DELETE /api/account`)

### Monetização
- [x] Stripe: checkout, webhook HMAC (`/api/stripe/webhook` ativo em produção ouvindo `checkout.session.completed`, `customer.subscription.*` e `invoice.*`), customer portal
- [x] Trial 15 dias → expirado + free → TrialExpiredModal
- [x] Planos: Free e Pro (R$ 24,90/mês — novo Price no Stripe, `PRO_VALOR` em `pricing.ts`)

### Rate Limiting
- [x] Ordem: trial ativo → ilimitado, **exceto** `model_generate` e `studio_generate` (sempre limitados); trial expirado + free → bloqueado; Pro → limites Pro
- [x] Limites Pro: modelo humano (`model_generate`) 10/mês, manequim (`studio_generate`) 20/mês; Mia, outfit, análise e wishlist ilimitados. Contadores separados (`usage_model_generations`, `usage_studio_generations`)
- [x] Checagem estrita de `trial_ends_at` em `evaluateGhostCredits` (zera franquia gratuita para `0` se expirado ou ausente, preservando `extra_ghost_credits`) e em `POST /api/pieces` (retorna `403 TRIAL_EXPIRED` quando o trial expirou no plano Free)
- [x] rateLimitResponse() — HTTP 403 TRIAL_EXPIRED / 429 RATE_LIMITED
- [x] TrialExpiredModal em mia, closet, nova-peca

### Segurança
- [x] RLS em todas as tabelas
- [x] Nenhuma chave exposta no client bundle
- [x] Moderação OpenAI fail-closed com retry (3 tentativas, 500ms) — `moderation-server.ts`
- [x] Validação Zod nos bodies das rotas de IA (8 rotas + moderate)
- [x] Tabela tryon_predictions com RLS e ownership (definida no repo; **ainda não existe no banco de produção**)
- [x] Grants das funções do banco restritos (migration 0005): `handle_new_user` e `set_trial_on_signup` sem EXECUTE para anon/authenticated; `increment_usage` só para `authenticated`; `search_path` fixo
- [x] Erros 500 sanitizados em describe/studio/moderate/tryon/stripe-checkout — cliente recebe mensagem genérica; detalhe só em `console.error`
- [x] Blindagem de `/api/stripe/checkout` (e `/api/stripe/checkout-addon`): validação Zod estrita (`stripeCheckoutBodySchema`), resolução de `priceId` 100% server-side (`STRIPE_PRICE_ID` / `ADDON_PACKAGES`) e remoção de logs de debug e `details` no erro 500
- [x] Idempotência e validação de pagamento no webhook Stripe (`supabase/migrations/0010_stripe_webhook_events.sql`, `src/app/api/stripe/webhook/route.ts`): validação de `payment_status === 'paid'` em `checkout.session.completed`, claim idempotente em `public.stripe_webhook_events` (RLS sem políticas públicas e `REVOKE ALL` para `anon`/`authenticated`), retorno `200 { received: true, duplicate: true }` em conflito `23505` e rollback do claim em caso de erro ao creditar
- [x] Security headers em `next.config.ts` (X-Frame-Options, HSTS, nosniff, Referrer-Policy, Permissions-Policy)
- [x] CSP bloqueante (`Content-Security-Policy`) em `next.config.ts` cobrindo Supabase, Stripe, Google Analytics, Google Fonts, Clima/Geocoding, Sentry e HMR em desenvolvimento

### Qualidade
- [x] npm run lint: 0 erros e 0 warnings
- [x] npm run build: passa sem erros (42 rotas)
- [x] npm run test: Vitest — 222 testes (27 suítes, incluindo `mia-filters.test.ts`, `anchor-pieces.test.ts`, `mia-chat-format.test.ts`, `mia-chat-diversity.test.ts`, `weather/route.test.ts`, `ai-schemas.test.ts`, `ghost-credits.test.ts`, `pieces/route.test.ts`, `pieces/analyze/route.test.ts`, `pieces/ghost-mannequin/route.test.ts`, `mia/chat/route.test.ts`, `stripe/checkout/route.test.ts`, `stripe/portal/route.test.ts`, `stripe/webhook/route.test.ts` e `cron/trial-reminder/route.test.ts`)
- [x] GitHub Action CI: lint + test + build em PR/push main
- [x] next/image nos cards
- [x] Plan = 'free' | 'pro'
- [x] src/types/app.ts — tipos manuais separados do database.ts gerado

---

## 3. O que está em andamento

- Redesign visual completo ✅ — todas as páginas concluídas
- Virtual Try-On (FASHN.ai) — tabela criada, fluxo completo pendente

---

## 4. Pendências

| Prioridade | Tarefa | Observação |
|---|---|---|
| Futuro | Retomar Virtual Try-On e Foto com modelo (IA) | Rotas travadas por `TRYON_ENABLED` e `MODEL_PHOTO_ENABLED` (`lib/feature-flags.ts`). Try-On: falta migration 0001, regenerar tipos, tela, limite mensal por plano (custo FASHN), ligar a flag. Foto com modelo: ligar `MODEL_PHOTO_ENABLED = true` |
| ~~Média~~ | ~~Zod na saída da IA~~ | Feito — `lib/ai-schemas.ts` |
| ~~Média~~ | ~~CSP Report-Only → bloqueante~~ | Feito — validado e promovido para `Content-Security-Policy` bloqueante em `next.config.ts` |
| Média | Build depende de env Supabase no CI | `/cadastro` e `/auth/reset-password` pré-renderizam com `createClient` — CI injeta `NEXT_PUBLIC_SUPABASE_*` via secrets. **Correção de raiz futura:** `force-dynamic` ou `createClient` só no browser |
| Média | Regenerar tipos após migration tryon | npx supabase gen types typescript --linked > src/types/database.ts |
| Média | Comprar créditos Photoroom API | Trial com marca d'água; $0.10/imagem no plano Plus |
| Média | Landing com imagens reais do app | Substituir mockups/placeholders por screenshots reais (closet, manequim, Mia analisando). Usar conta demo limpa — sem vazar email/nome/dados nas imagens |
| Média | Etapa 4 auditoria — refatorar monolitos | `closet/page.tsx` (988 → 287 linhas) e `perfil/page.tsx` (864 → 106 linhas) modularizados; avaliar demais componentes extensos |
| Média | Reconciliar histórico de migrations | migration list dessincronizado (0001/0002 não registrados, 20260508041628 órfã) |
| ~~Baixa~~ | ~~Renomear middleware.ts → proxy.ts~~ | Feito — `src/proxy.ts` (`export async function proxy`) seguindo convenção Next.js 16 |
| ~~Baixa~~ | ~~Histórico de outfits usados com UI~~ | Feito — `OutfitWeeklyDiary.tsx` + `useOutfitHistory.ts` integrados ao Lookbook |
| Baixa | Play Store via TWA/Capacitor | — |
| Baixa | Limpar contas teste "Pro sem stripe_customer_id" | Inconsistência que gera 400 no botão Gerenciar assinatura (1 conta em 2026-10-16) |
| Baixa | Proteção contra senhas vazadas (Supabase Auth) | Exige plano pago do Supabase; org está no Free. Único aviso restante do advisor além do `increment_usage` (intencional) |
| Baixa | Configurar "Enviar como" `contato@` no Gmail via SMTP Resend | Opcional; `contato@` e `suporte@` já encaminham para o Gmail (Cloudflare Email Routing) |
| Baixa | Secrets de produção fora do ambiente Preview na Vercel | Melhoria de segurança |

---

## 5. Arquivos importantes

| Arquivo | Função |
|---|---|
| `src/app/(dashboard)/closet/page.tsx` | Orquestrador do closet (hooks + subcomponentes em `src/components/closet/` e `src/hooks/`) |
| `src/hooks/useClosetData.ts`, `useClosetFilters.ts`, `useWeatherGeo.ts`, `useClosetWishlist.ts` | Hooks modulares do closet (peças, filtros memoizados, clima/geo, wishlist) |
| `src/components/closet/ClosetHeader.tsx`, `ClosetGridSection.tsx`, `ClosetQuickAddModal.tsx`, `ClosetModals.tsx` | Subcomponentes de UI e modais auxiliares do closet |
| `src/app/(dashboard)/closet/nova-peca/page.tsx` | Nova peça — foto única, FASHN + Photoroom |
| `src/app/(dashboard)/closet/[id]/page.tsx` | Detalhe da peça — visualização + edição + estúdio |
| `src/app/(dashboard)/lookbook/page.tsx` | Lookbook (Arara, Cards e Diário Semanal) |
| `src/app/(dashboard)/lookbook/[id]/page.tsx` | Detalhe do outfit + registro de uso em `outfit_history` |
| `src/components/lookbook/OutfitRack.tsx`, `OutfitWeeklyDiary.tsx` | Arara de outfits e painel semanal *"O que vesti nesta semana"* |
| `src/hooks/useOutfitHistory.ts` | Hook modular de leitura/registro/remoção em `outfit_history` |
| `src/lib/outfit-history.ts`, `src/lib/outfit-history.test.ts` | Helpers puros de datas locais, agrupamento semanal e badges de uso recente |
| `src/app/(dashboard)/mia/page.tsx` | Chat Mia (mensagens formatadas, grid de looks, wishlist, filtros de ocasião, seletor de âncoras e ajuste de clima) |
| `src/components/mia/MiaAnchorPickerModal.tsx`, `MiaWeatherModal.tsx` | Modais do chat da Mia para seleção de até 2 peças âncora e ajuste de cidade/clima manual |
| `src/lib/mia-filters.ts`, `src/lib/mia-filters.test.ts` | Helpers puros de filtros de ocasião, isolamento de ações gerais, busca no seletor de âncoras e clima manual |
| `src/lib/anchor-pieces.ts`, `src/lib/anchor-pieces.test.ts` | Persistência, limite de 2 peças âncora, regra de categoria e migração de `anchor_piece` |
| `src/components/mia/MiaLookCard.tsx` | Card responsivo de look sugerido pela Mia com todas as peças via `next/image` e links para `/closet/[id]` |
| `src/lib/mia-chat-format.ts`, `src/lib/mia-chat-format.test.ts` | Helpers puros de extração de 1–3 looks, normalização de tags e parser seguro de negrito/divisores |
| `src/lib/mia-chat-diversity.ts`, `src/lib/mia-chat-diversity.test.ts` | Embaralhamento Fisher-Yates, bloco anti-repetição e controle de IDs sugeridos no histórico |
| `src/config/piece-options.ts` | Opções centralizadas de categoria, caimento, estação e estilo das peças |
| `src/app/mia.css` | Estilos do chat Mia — Édition Claire / Dark Edition |
| `src/app/(dashboard)/perfil/page.tsx` | Orquestrador do perfil (`useProfileData` + subcomponentes em `src/components/perfil/`) |
| `src/hooks/useProfileData.ts` | Hook modular do perfil (dados, edição inline, avatar, Stripe, exclusão LGPD) |
| `src/components/perfil/ProfileHeader.tsx`, `ProfilePersonalForm.tsx`, `ProfilePlanCard.tsx`, `ProfileDangerFooter.tsx` | Subcomponentes de UI do perfil |
| `src/app/(public)/page.tsx` | Landing page |
| `src/app/(auth)/login/page.tsx` | Login — split screen |
| `src/lib/moderation-server.ts` | Moderação OpenAI com retry + fail-closed |
| `src/instrumentation.ts` | Registro Sentry server/edge + `onRequestError` |
| `src/instrumentation-client.ts` | Inicialização Sentry no navegador |
| `src/sentry.server.config.ts` | Config Sentry Node.js (rotas de API) |
| `src/sentry.edge.config.ts` | Config Sentry Edge (middleware) |
| `src/app/global-error.tsx` | Captura erros de render React no client |
| `src/lib/api-schemas.ts` | Schemas Zod dos bodies das rotas de IA |
| `src/lib/ai-schemas.ts` | Schemas Zod da saída da IA + `parseAiJson` |
| `src/lib/image-upload.ts`, `src/lib/storage-url.ts` | Upload seguro: tipo real + re-encode (sharp); URLs só da pasta do usuário |
| `src/app/api/storage/upload/route.ts` | Único caminho de escrita no Storage: modera e grava via service role |
| `src/lib/parse-request-body.ts` | Helper `parseRequestBody` / `parseOptionalRequestBody` |
| `src/lib/image.ts` | Cliente de moderação — fail-closed, mensagens por motivo |
| `src/lib/rate-limit.ts` | Rate limiting — `decideRateLimit()` (pura) + `checkRateLimit()` (Supabase) |
| `src/lib/rate-limit.test.ts` | Testes unitários de `decideRateLimit` |
| `src/lib/plan-limits.test.ts` | Testes de `getUsagePercent` e `getUsageClass` |
| `.github/workflows/ci.yml` | CI: lint + test + build |
| `src/lib/plan-limits.ts` | Limites de plano e helpers de barras de uso (client-safe) |
| `src/app/perfil.css` | Estilos do perfil — Édition Claire / Dark Edition |
| `src/types/database.ts` | Tipos gerados — NÃO editar manualmente |
| `src/types/app.ts` | Tipos manuais — Plan, Profile, Piece, PiecePhoto, etc. |
| `src/components/ui/TrialExpiredModal.tsx` | Modal de upgrade |
| `src/app/api/pieces/studio/route.ts` | FASHN product-to-model |
| `src/app/api/pieces/ghost-mannequin/route.ts` | Photoroom Ghost Mannequin (desconto de créditos via `createAdminClient()`) |
| `src/app/api/pieces/moderate/route.ts` | Moderação OpenAI |
| `src/app/api/tryon/route.ts` | FASHN Virtual Try-On |
| `src/app/api/stripe/webhook/route.ts` | Webhook Stripe |
| `src/app/api/account/route.ts` | Apagar conta (LGPD) |
| `src/lib/delete-account.ts` | Ordem da exclusão (testada em `delete-account.test.ts`) |
| `src/lib/supabase/admin.ts` | Cliente service role (só servidor) |
| `supabase/schema.sql` | Fotografia do schema de produção (`supabase db dump`) — referência versionada |
| `supabase/migrations/0001_tryon_predictions.sql` | Migration pendente de rodar |
| `supabase/migrations/0002_piece_photos.sql` | Migration rodada ✅ |
| `supabase/migrations/0003_secure_increment_usage.sql` | Corrige `increment_usage` — aplicada no banco via SQL Editor ✅ |
| `supabase/migrations/0004_usage_model_generations.sql` | Coluna `usage_model_generations` + RPC com 6 colunas — aplicada ✅ |
| `supabase/migrations/0005_harden_function_grants.sql` | Restringe EXECUTE e fixa `search_path` das funções — aplicada via SQL ✅ |
| `supabase/migrations/0009_protect_profiles_columns.sql` | Separa políticas RLS (`FOR SELECT` / `FOR UPDATE`) e adiciona trigger `protect_sensitive_profile_columns()` em `profiles` — **aplicada e ativa em produção ✅** |
| `supabase/migrations/0010_stripe_webhook_events.sql` | Tabela `stripe_webhook_events` para idempotência do webhook Stripe com RLS e acesso exclusivo `service_role` — **aplicada e ativa em produção ✅** |
| `public/logos-mia-ai/Hero-principal.png` | Ilustração aquarela — landing e login |

---

## 6. Sistema de design

### Variáveis CSS (--ec-*)

```css
/* Édition Claire */
--ec-bg-primary:     #FAF8F5;
--ec-bg-secondary:   #F2EDE6;
--ec-accent:         #C17F5A;
--ec-accent-light:   #C4A882;
--ec-text-primary:   #1A1A1A;
--ec-text-secondary: #6B6B6B;
--ec-text-muted:     #9A8E84;
--ec-border:         #E8E2D9;
--ec-white:          #FFFFFF;

/* Dark Edition — html.mode-dark */
--ec-bg-primary:     #080808;
--ec-bg-secondary:   #111111;
--ec-bg-tertiary:    #1C1C1C;
--ec-accent:         #B8974A;
--ec-accent-light:   #D4AF6A;
--ec-text-primary:   #F0EDE8;
--ec-text-secondary: #7A7A7A;
--ec-text-muted:     #4A4A4A;
--ec-border:         #2A2A2A;
--ec-white:          #111111;
```

### Padrões de componentes

- **Botão primário:** fundo `var(--ec-accent)`, texto `#FAF8F5` (Claire) / `#080808` (Dark)
- **Botão outline:** borda `var(--ec-accent)`, hover preenchido
- **Chip ativo:** fundo `var(--ec-accent)`
- **Input:** fundo `var(--ec-bg-secondary)`, borda `var(--ec-border)`, focus `var(--ec-accent)`
- **Card:** fundo `var(--ec-white)`, borda `0.5px solid var(--ec-border)`, border-radius 12px
- **Fotos no grid:** `object-fit: cover`, `object-position: top`
- **Fotos no detalhe:** `object-fit: contain`, fundo `var(--ec-bg-secondary)`
- **Drawer desktop:** lateral direita 320px
- **Drawer mobile:** bottom sheet, border-radius 16px 16px 0 0

---

## 7. Banco de dados

| Tabela | RLS | Observação |
|---|---|---|
| `profiles` | Sim | plan = 'free' \| 'pro' |
| `pieces` | Sim | photo_url mantido para compatibilidade |
| `piece_photos` | Sim | múltiplas fotos por peça, is_cover, is_studio |
| `outfits` | Sim | — |
| `outfit_history` | Sim | UI semanal (`OutfitWeeklyDiary`) e botões "Usar hoje" integrados no Lookbook |
| `tryon_predictions` | Sim (no repo) | **tabela não existe em produção** — migration 0001 pendente |

### Colunas relevantes em profiles

```
plan                     'free' | 'pro'
trial_ends_at            timestamptz
usage_mia_generations    int
usage_outfit_generations int
usage_pieces_analyzed    int
usage_wishlist_generations int
usage_studio_generations int
usage_model_generations  int
usage_reset_at           timestamptz
stripe_customer_id       text
stripe_subscription_id   text
```

---

## 8. API Routes

| Método | Endpoint | Auth | Descrição |
|---|---|---|---|
| GET | `/api/weather` | Não | Clima via Open-Meteo |
| POST | `/api/outfit/generate` | Sim | Gerar 5 outfits |
| POST | `/api/pieces/analyze` | Sim | Análise com visão computacional |
| POST | `/api/pieces/describe` | Sim | Análise multi-foto (rate limit `pieces_analyze`) |
| POST | `/api/pieces/studio` | Sim | FASHN product-to-model |
| POST | `/api/pieces/ghost-mannequin` | Sim | Photoroom Ghost Mannequin |
| POST | `/api/pieces/moderate` | Sim | Moderação OpenAI |
| POST | `/api/tryon` | Sim | FASHN Virtual Try-On |
| GET | `/api/tryon/status` | Sim | Status com ownership |
| POST | `/api/mia/chat` | Sim | Chat com a Mia |
| POST | `/api/wishlist/generate` | Sim | Gerar wishlist |
| POST | `/api/stripe/checkout` | Sim | Criar checkout |
| POST | `/api/stripe/webhook` | HMAC | Webhook Stripe |
| POST | `/api/stripe/portal` | Sim | Portal de assinatura |
| GET | `/api/cron/trial-reminder` | Bearer `CRON_SECRET` | Cron diário (12:00 UTC): e-mail de trial acabando (3 dias antes) |
| DELETE | `/api/account` | Sim | Apagar conta: cancela Stripe → apaga Storage → apaga Auth (body `{confirm:'APAGAR'}`) |

---

## 9. Variáveis de ambiente

| Variável | Escopo |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Apenas webhook Stripe |
| `ANTHROPIC_API_KEY` | Server-side only |
| `OPENAI_API_KEY` | Server-side only |
| `REMOVE_BG_API_KEY` | Server-side only (mantido, comentado) |
| `FASHN_API_KEY` | Server-side only |
| `PHOTOROOM_API_KEY` | Server-side only |
| `STRIPE_SECRET_KEY` | Server-side only |
| `STRIPE_WEBHOOK_SECRET` | Server-side only |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Client |
| `RESEND_API_KEY` | Server-side only (e-mails transacionais; chave de envio, separada da do SMTP do Supabase) |
| `CRON_SECRET` | Server-side only (Bearer enviado pela Vercel nos crons) |
| `NEXT_PUBLIC_SENTRY_DSN` | Client + Server (Sentry — obrigatório em `.env.local` e na Vercel para ativar monitoramento) |

> **Sentry:** sem `NEXT_PUBLIC_SENTRY_DSN` o SDK fica desabilitado (`enabled: false`). Configurar no `.env.local` para dev e nas Environment Variables da Vercel para produção.

---

## 10. Regras de negócio

- RLS em todas as tabelas — usuário só acessa seus próprios dados
- Toda foto passa por moderação OpenAI antes do upload
- Trial 15 dias: ilimitado. Expirado + free → TrialExpiredModal
- Pro nunca é bloqueado mesmo com trial_ends_at expirado
- Rate limiting lazy: reset na primeira chamada após 30 dias
- Plan = 'free' | 'pro' — Stylist não existe
- Modelo Anthropic: claude-sonnet-4-6 fixo em todas as rotas
- Storage público: URLs diretas sem signed URLs
- font-size: 16px nos inputs — evita zoom iOS
- maxDuration = 60 nas rotas de IA
- piece_photos.is_cover + pieces.photo_url mantidos em sincronia

### Custos e margem

- **Custos por geração** (dólar ~R$5,06): Mia R$0,01/peça; manequim fantasma R$0,10/ger (US$20/1000cr); modelo humano R$0,38/ger (US$7,50/100cr)
- **Pro R$24,90 (vigente):** líquido ~R$23,52 após Stripe (antes: R$19, líquido ~R$17,85)
- Custos em USD → risco cambial

---

## 11. Bugs conhecidos

| Bug | Impacto | Status |
|---|---|---|
| Migration tryon_predictions não rodada no Supabase | Try-on não funciona em produção | Pendente |
| ~~middleware.ts deprecado no Next 16~~ | ~~Aviso no build~~ | Resolvido (`src/proxy.ts`) |

---

## 12. Histórico de implementações

### 2026-12-10 — Redesign Editorial da Página de Perfil (`/perfil`) — Édition Claire & Dark Edition

**O que foi feito:**
- Redesenhada a camada visual e de layout da página `/perfil` (`src/app/perfil.css`, `src/app/(dashboard)/perfil/page.tsx`, `src/components/perfil/ProfileHeader.tsx`, `ProfilePersonalForm.tsx`, `ProfilePlanCard.tsx`, `ProfileDangerFooter.tsx`) com adição não-destrutiva de feedback de salvamento (`savedNotice`) e `cancelEditing` em `src/hooks/useProfileData.ts`.
- Aplicado container centralizado (`max-width: 1040px`) e grid responsivo de 2 colunas no desktop (empilhado em 1 coluna em `< 768px`), exclusivamente com variáveis `--ec-*` e bordas finas `0.5px solid var(--ec-border)` para **Édition Claire** (`Cormorant Garamond` 600, terracota, pílulas) e **Dark Edition** (`Inter` 300 uppercase, dourado cirúrgico restrito a badge, barras de uso e CTA principal).
- Substituídas todas as tags `<img>` do perfil por `<Image />` (`next/image`) e navegação interna por `<Link>` (`next/link`), mantendo 100% dos fluxos de edição inline, `AvatarCrop`, Stripe Checkout/Portal, `StudioCreditsModal` e exclusão LGPD (`DELETE /api/account`), respeitando `MODEL_PHOTO_ENABLED = false` e `TRYON_ENABLED = false`.

---

### 2026-12-10 — Melhoria UI — Cards de Looks e Peças no Chat da Mia (`/mia`)

**O que foi feito:**
- Atualizado `src/lib/ai-schemas.ts` (campos opcionais `period` e `occasion` em `outfitItemSchema` mantendo compatibilidade com 1–5 looks) e criado `src/lib/mia-chat-format.ts` + `src/lib/mia-chat-format.test.ts` com helpers puros para extrair de 1 até 3 looks de `[MIA_OUTFITS]`, normalizar tags sem duplicatas e fazer parsing seguro em React de negritos (`**texto**`), subtítulos e separadores (`---`).
- Refinado `/api/mia/chat` (`getSystemPrompt` + `max_tokens: 3500`) para garantir consistência entre os looks descritos no texto (até 3) e os retornados no bloco estruturado `[MIA_OUTFITS]`.
- Criado o componente `src/components/mia/MiaLookCard.tsx` e redesenhado o layout em `src/app/(dashboard)/mia/page.tsx` e `src/app/mia.css` com grid responsivo (1–3 colunas no desktop e empilhamento sem overflow em `375px`/`390px`), exibição integral de todas as peças sem truncamento `+N`, miniaturas com `<Image fill />` (`object-fit: contain`), links para `/closet/[id]`, proteção contra clique duplo ao salvar no Lookbook e uso exclusivo de variáveis `--ec-*` para **Édition Claire** e **Dark Edition**.

---

### 2026-12-09 — Etapa 5A — Diário de Looks (`outfit_history`)

**O que foi feito:**
- Criados helpers puros e testados em `src/lib/outfit-history.ts` + `src/lib/outfit-history.test.ts` (formatação/parse de data local `YYYY-MM-DD`, cálculo de semana Seg–Dom, agrupamento semanal, badges `"Usado hoje"` / `"Usado há X dias"`).
- Criado hook `src/hooks/useOutfitHistory.ts` para leitura, inserção, alternância do uso de hoje e remoção segura (`id` + `user_id`) em `outfit_history`.
- Criado componente `src/components/lookbook/OutfitWeeklyDiary.tsx` (*"O que vesti nesta semana"*) com navegação de semanas, miniaturas via `next/image`, link direto para `/lookbook/[id]`, remoção de entrada e registro rápido em dias vazios.
- Conectados os botões **"Usar hoje"** / **"Usar este look hoje"** em `OutfitRack.tsx`, `lookbook/page.tsx` e `lookbook/[id]/page.tsx`, além de badges de uso recente e estilização completa com variáveis `--ec-*` para Édition Claire e Dark Edition.

---

### 2026-10-16 — v1.7.7 — Retomada: Supabase, e-mail e hardening do banco

**O que foi feito:**
- Projeto Supabase estava pausado (INACTIVE) após ~4 meses sem atividade; restaurado. Dados íntegros (5 perfis, 71 peças)
- Confirmado no banco: migration 0004 aplicada; `tryon_predictions` ausente
- Migration 0005: `REVOKE`/`GRANT` nas funções (`handle_new_user`, `set_trial_on_signup`, `increment_usage`) e `search_path` fixo. Advisor de segurança: 7 → 2 avisos (PR #48)
- E-mail do domínio: MX trocado de `smtp.google.com` (Workspace sem uso) para Cloudflare Email Routing; `contato@` e `suporte@` encaminham para o Gmail. SPF mantém `spf.resend.com`
- "Confirm email" religado no Supabase Auth; SMTP Resend (`noreply@`) validado com cadastro por e-mail/senha
- Estado local verificado: lint 0 erros (31 warnings `set-state-in-effect`), 26 testes passando, `tsc` limpo

**Observações:**
- Todas as 5 contas existentes entraram por Google; o fluxo e-mail/senha só foi exercitado em produção neste dia
- Supabase Free pausa projeto inativo: manter atividade ou migrar para plano pago antes de campanhas
- Migrations aplicadas via SQL direto; `migration list` do Supabase segue dessincronizado

**Próximo passo:** revisar backlog (seção 4). Virtual Try-On pausado (`TRYON_ENABLED=false`). E-mails transacionais: boas-vindas, trial acabando e falha de cobrança (recibo = Stripe)

---

### 2026-06-13 — v1.7.6 — Auditoria Etapa 5: Sentry

**O que foi feito:**
- `@sentry/nextjs` integrado manualmente (sem wizard): `instrumentation.ts`, `instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `global-error.tsx`
- DSN via `NEXT_PUBLIC_SENTRY_DSN` (nunca hardcoded); SDK desabilitado quando ausente
- `tracesSampleRate: 0.1` para preservar cota do plano free
- `next.config.ts` envolvido com `withSentryConfig` preservando `headers()` e CSP intactos; adicionados `https://*.sentry.io` e `https://*.ingest.sentry.io` em `connect-src`
- `.env.example` atualizado com `NEXT_PUBLIC_SENTRY_DSN`

**Pendente:**
- Configurar `NEXT_PUBLIC_SENTRY_DSN` na Vercel (produção)
- Opcional: `SENTRY_AUTH_TOKEN` + org/project para upload de source maps

**Próximo passo:** validar eventos no painel Sentry após deploy → Zod na saída da IA (IMPORTANTE-3)

---

### 2026-06-13 — v1.7.5 — Auditoria Etapa 3: Zod + moderação fail-closed

**O que foi feito:**
- IMPORTANTE-5: moderação fail-closed com retry (até 3 tentativas, 500ms) em `moderation-server.ts`; rota `/api/pieces/moderate` distingue conteúdo impróprio (`flagged:true`) de indisponibilidade (`reason:'moderation_unavailable'`, HTTP 503)
- `src/lib/image.ts` e callers (closet, nova-peca, AvatarCrop) exibem mensagem correta; removido fail-open no catch de nova-peca
- IMPORTANTE-4 (parcial): Zod nos bodies de `outfit/generate`, `wishlist/generate`, `mia/chat`, `mia/extract-date`, `pieces/analyze`, `pieces/describe`, `tryon`, `pieces/moderate` — 400 genérico ao cliente, detalhe logado no servidor

**Pendente (auditoria):**
- IMPORTANTE-3: Zod na saída da IA (JSON parse das respostas Anthropic)
- CSP Report-Only → bloqueante após revisão

**Próximo passo:** validar moderação em produção → Zod na saída da IA

---

### 2026-06-12 — v1.7.4 — Auditoria Etapa 3 (mecânica)

**O que foi feito:**
- Erros 500 sanitizados: `pieces/describe`, `pieces/studio`, `pieces/moderate` e `tryon` retornam `{ error: 'Erro interno' }` ao cliente; `console.error` mantém detalhe no servidor; removido `detail` da resposta FASHN em tryon
- Security headers globais em `next.config.ts`: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, HSTS, Permissions-Policy
- CSP inicial em `Content-Security-Policy-Report-Only` (Supabase storage, Stripe, GA/GTM, inline Next) — comentário no código: virar bloqueante só após validar relatórios

**Pendente (auditoria Etapa 3):**
- Moderação fail-closed (decisão de produto, tratado à parte)
- Zod nos bodies e na saída da IA
- Promover CSP de Report-Only para bloqueante

**Próximo passo:** revisar CSP em produção → fail-closed moderação ou Zod

---

### 2026-06-12 — v1.7.3 — Auditoria Etapa 2: Vitest + CI

**O que foi feito:**
- CRÍTICO-2 (parcial): Vitest instalado; scripts `test` e `test:watch`; `vitest.config.ts`
- Lógica pura extraída: `decideRateLimit(profile, action, now)` em `rate-limit.ts` — `checkRateLimit()` continua lendo/atualizando Supabase; assinaturas públicas inalteradas
- 16 testes unitários: `rate-limit.test.ts` (8 cenários incl. borda do reset de 30 dias) + `plan-limits.test.ts` (8 cenários)
- `.github/workflows/ci.yml` — Node 20, `npm ci`, lint, test, build em PR e push para main

**Pendente (auditoria):**
- CRÍTICO-2 restante: expandir cobertura (webhook Stripe, parsing de IA) — fora do escopo desta sessão
- Aplicar migration 0003 no banco (Etapa 1)

**Próximo passo:** aplicar 0003 → email transacional ou Virtual Try-On

---

### 2026-06-12 — v1.7.2 — Auditoria: schema versionado + increment_usage seguro

**O que foi feito:**
- CRÍTICO-1: `supabase/schema.sql` adicionado ao repositório — dump completo do schema de produção (tabelas, RLS, grants, funções)
- IMPORTANTE-1: `supabase/migrations/0003_secure_increment_usage.sql` — `increment_usage` passa a usar `auth.uid()` internamente (parâmetro `user_id` mantido na assinatura por compatibilidade, mas ignorado), lista branca de colunas, `SET search_path = public`, `REVOKE` da role `anon`

**Pendente:**
- Aplicar `0003_secure_increment_usage.sql` manualmente no banco (SQL Editor ou `psql`) — migration criada no repo, **não aplicada automaticamente**
- Após aplicar: testar incremento de contador via app (ex.: análise de peça) e confirmar que chamada com `user_id` de outro usuário falha

**Próximo passo:** aplicar 0003 em produção → commitar `schema.sql` + migration

---

### 2026-06-12 — v1.7.1 — Auditoria: rate limit describe + schema pendente

**O que foi feito:**
- IMPORTANTE-2: `POST /api/pieces/describe` passou a usar `checkRateLimit(user.id, 'pieces_analyze')` após `getUser` e `incrementUsage` no sucesso — mesmo padrão de `/api/pieces/analyze`
- CRÍTICO-1: tentativa de `supabase db pull` bloqueada (CLI não instalado no ambiente do agente). Passo a passo documentado abaixo para o dev rodar localmente

**Pendente (auditoria):**
- CRÍTICO-1: commitar `supabase/migrations/0000_initial_schema.sql` com tabelas centrais, RLS e `increment_usage`
- IMPORTANTE-1: revisar função `increment_usage` após o pull (validação `auth.uid()` + colunas permitidas)
- CRÍTICO-2: testes automatizados + CI (fora do escopo desta sessão)

**Como versionar o schema (rodar no seu terminal):**
```bash
# 1. Instalar CLI (Linux)
curl -fsSL https://raw.githubusercontent.com/supabase/cli/main/install.sh | sh

# 2. Login (abre o browser)
supabase login

# 3. Linkar ao projeto remoto (ref já conhecido: qeblfxlyrkiwucrwmydk)
cd /caminho/outfit-saas
supabase link --project-ref qeblfxlyrkiwucrwmydk

# 4. Puxar schema remoto → gera migration em supabase/migrations/
supabase db pull

# 5. Renomear a migration gerada para 0000_initial_schema.sql
#    (antes de 0001_tryon_predictions.sql e 0002_piece_photos.sql)
# 6. Revisar increment_usage no arquivo e commitar
```

**Próximo passo:** concluir CRÍTICO-1 localmente → revisar IMPORTANTE-1

---

### 2026-11-08 — v1.9.0 — Header de Alta Fidelidade, Unificação das Seções do Armário e Responsividade Mobile

**O que foi feito:**
- **Header e Barra de Contexto Fiel ao Protótipo (`AppNavbar.tsx`, `src/app/closet.css`):**
  - Alinhamento de design 100% idêntico a `prototipo.html`.
  - `AppNavbar`: logo tipográfico editorial com monograma/destaque `Mia` + `Outfit AI`, navegação de abas desktop centralizada, toggle de tema refinado e botão `+ Nova Peça`.
  - `.context-bar`: título com chip contador de peças, pílula de clima rotativa com cenários de clima e troca ao clique, seletor de visualização ("Armário Tátil" / "Visão Grid"), atalhos com IA (`✦` Sugerir peças, `♡` Wishlist) e botão para Drawer de Filtros com badge de filtros ativos.
  - `.filter-chips-bar`: campo de busca com ícone de lupa e chips horizontais interativos com contadores dinâmicos por categoria e peças âncora.
- **Unificação Arquitetônica das Seções do Guarda-Roupa (Opção A - `InteractiveWardrobe.tsx`):**
  - Calceiro Tátil para calças/shorts/saias com varão de latão e cabides suspensos idênticos ao cabideiro superior.
  - Sapateira em deck/vitrine horizontal de boutique com prateleira iluminada por LED dourado e silhuetas destacadas de calçados (substituindo gavetas fechadas).
  - Prateleira Vitrine para bolsas e acessórios com deck de vidro e iluminação suave sobressalente.
- **Responsividade Mobile em Telas Pequenas ($\le 640px$ e $\le 480px$):**
  - Escalonamento proporcional de cabides (82px) e itens de vitrine (80px), ajustando alturas mínimas para caber com fluidez em dispositivos de 360px a 414px.
  - ModeToggle com rótulos compactos "Claire" / "Dark" no mobile e botão circular `+` para nova peça em $\le 480px$.
- **Eliminação de Tarja Preta e Vazamento Horizontal:**
  - `html` e `body` agora utilizam `background-color: var(--ec-bg-primary)` dinâmico (eliminando a exibição do `#080808` fixo em modo claro durante gestos de arrasto).
  - Aplicação de `overflow-x: clip;` e `overscroll-behavior-x: none;` na raiz e contêineres do dashboard.
  - Aplicação de `overscroll-behavior-x: contain;` e `-webkit-overflow-scrolling: touch` em todos os carrosséis horizontais (`.hangers-rack`, `.boutique-deck`, `.category-chips`, `.context-right`), impedindo o encadeamento de rolagem (*scroll chaining*) para o documento pai.
  - Substituição de `100vw` por `100%` com `min-width: 0` nos componentes de navegação e filtros.

---

### 2026-11-08 — v1.8.0 — Armário Arquitetônico Interativo & Arara de Outfits

**O que foi feito:**
- **Armário Interativo (`InteractiveWardrobe.tsx`):**
  - Armário nórdico ilustrado/vetorial com 4 hotspots interativos: 1º Cabideiro Principal (blusas/camisas/casacos), 2º Gaveteiro Canelado (calças/shorts/saias), 3º Sapateira com luz rasante (calçados), 4º Prateleira de Acessórios & Bolsas.
  - Gaveta de inspeção rápida/drawer de categoria (`compartment-focus-panel`) que lista as peças do compartimento ativo e permite adicionar novas peças.
  - Modal de detalhe dividido (`.wardrobe-modal-overlay`) com isolamento total de CSS (evitando conflito com `.modal-overlay` do `closet.css`), galeria de fotos integrada com `sortPiecePhotos`, badges de foto de Capa e Estúdio IA (`✦`), tabela de especificações, tags, box de análise de visão Mia AI e CTAs (Âncora, Gerar Look com a peça e Foto Estúdio IA).
- **Arara de Outfits no Lookbook (`OutfitRack.tsx`):**
  - Arara boutique em barra metálica com cabides interativos suspensos e animações suaves via `framer-motion`.
  - Scroll horizontal suave para navegação entre os looks do usuário.
  - Card inferior de detalhamento técnico do outfit com análise "Por que funciona", ocasião recomendada e lista de peças vinculadas.
- **Toggles de Visão com Persistência:**
  - Header de `/closet` com toggle `[ 🚪 Armário | ⊞ Grid ]` persistido via `localStorage` (`mia-closet-view-mode`).
  - Header de `/lookbook` com toggle `[ 🧥 Arara | ⊞ Cards ]` persistido via `localStorage` (`mia-lookbook-view-mode`).
- **Compatibilidade Completa:**
  - Suporte visual aos temas Édition Claire e Dark Edition.
  - 100% dos 71 testes automatizados passando sem quebras.

---

### 2026-06-08 — v1.7.0 — Redesign Perfil + Correções

**O que foi feito:**
- Página de perfil redesenhada — banner/header antigo removido
- Avatar com botão de edição em var(--ec-accent)
- Stats 3 colunas clicáveis (Peças → closet, Outfits → lookbook)
- Seção Destaques com última peça + último outfit (dados reais do banco)
- Dados pessoais com edição inline
- Card de plano com barras de progresso de uso (análises, outfits, chat, estúdio)
- Sistema --ec-* aplicado nos dois modos
- Correção: modal de onboarding aparecia sempre — CSS restaurado + timing da condição corrigido
- Helper isProfileBodyIncomplete() trata null/undefined/string vazia
- onboarding só abre após profile carregar e height/weight estarem vazios

**Próximo passo:** Email transacional via Resend + Virtual Try-On

---

### 2026-06-08 — v1.6.0 — Redesign Chat da Mia

**O que foi feito:**
- Redesign completo do chat com sistema `--ec-*` (Édition Claire + Dark Edition)
- Header: avatar com dot de status, tipografia Cormorant/Inter, badge de temperatura
- Quick actions com chips, hover/active e fade nas bordas
- Balões Mia e usuário, typing indicator animado, outfit/wishlist cards inline
- Input pill 16px, botão de envio circular, clearance para bottom nav
- Variável `--bottom-nav-height` no dashboard.css

**Próximo passo:** Redesign Perfil

---

### 2026-06-08 — v1.5.0 — Detalhe da Peça + Nova Peça + Estúdio

**O que foi feito:**
- Página dedicada `/closet/[id]` substituiu o modal de detalhe
- Modo visualização + edição opcional no detalhe
- Thumbs com badge "Capa" e badge ✦ para fotos de estúdio
- Clicar na thumb troca foto principal + atualiza is_cover + atualiza photo_url
- Botão + nas thumbs para adicionar fotos à peça existente
- Botões FASHN e Photoroom no detalhe — novas fotos adicionadas sem remover existentes
- Nova Peça simplificada — foto única, sem botão +
- FASHN product-to-model integrado (1 crédito/geração)
- Photoroom Ghost Mannequin integrado (1 crédito API/$0.10)
- Animação de scanner no loading dos dois botões de estúdio
- Remove.bg mantido comentado como fallback
- Correção: studio megapixels (sharp resize antes do Remove.bg)
- Correção: studioLoading com finally
- Correção: TrialExpiredModal na Nova Peça
- Tabela piece_photos com migration 0002_piece_photos.sql
- src/types/app.ts separado do database.ts gerado

**Próximo passo:** Redesign Chat da Mia

---

### 2026-06-07 — v1.4.0 — Redesign Lookbook

Cards split, grid 2 colunas, busca, drawer de filtros, página de detalhe do outfit, thumbs trocam foto principal.

---

### 2026-06-07 — v1.3.0 — Redesign Closet + Correções técnicas

Sistema --ec-* no closet, object-position: top, object-fit: contain, Stylist removido, lógica de trial, lint, next/image, tryon_predictions.

---

### 2026-06-06 — v1.2.1 — Redesign Landing + Login

Édition Claire / Dark Edition na landing e login, split screen, ilustração aquarela.

---

### 2026-05-23 — v1.2.0

Remove.bg, análise multi-foto, galeria, moderação OpenAI, SSRF protection.

---

### 2026-05-22 — v1.1.0

Trial, FASHN Try-On, foto de estúdio, redesign dashboard, Nova Peça, FAQ, /sobre.

---

### 2026-05-01 — v1.0.0 — MVP

Auth, closet, lookbook, chat Mia, wishlist, perfil, Stripe, PWA, landing, deploy.
