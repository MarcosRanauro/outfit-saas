# Relatório Técnico e de Produto — Mia Outfit AI (`outfit-saas`)

- **Data da auditoria:** 2026-12-11
- **Branch / Commit inspecionado:** `main` (`01f0857`)
- **Escopo:** Inspeção direta de `src/`, `supabase/`, `public/`, `scripts/`, `package.json`, `next.config.ts`, `vercel.json`, `.env.example`, `.github/workflows/ci.yml` e documentos-base (`CONTEXT.md`, `DECISOES.md`, `CHANGELOG.md`, `SECURITY.md`, `AGENTS.md`).
- **Critério de fidelidade:** Onde houve divergência entre documentos antigos e o código-fonte atual, o **código real** foi considerado a fonte da verdade e a divergência foi apontada explicitamente.

---

## 1. Resumo Executivo & Stack Atual

### Visão Geral e Versão
- **Produto / Domínio:** **Mia Outfit AI** — stylist pessoal e closet digital inteligente em produção na Vercel sob `miaoutfitai.com.br` (metadados OpenGraph apontam para `https://www.miaoutfitai.com.br`).
- **Versão real vs. documentada:**
  - `package.json`: `"version": "0.1.0"` (nunca incrementada no manifesto npm).
  - `CONTEXT.md`: declara versão **`1.10.0`** (2026-12-10), somada a 10 entregas subsequentes já mergeadas na `main` e listadas em `[Unreleased]` no `CHANGELOG.md` (que possui o bloco `## [Unreleased]` duplicado nas linhas 10 e 135).
- **Arquitetura Geral:**
  - **Next.js 16 App Router** (`next@16.2.6`) + **React 19** (`19.2.4`) + **TypeScript 5** (`strict: true` em `tsconfig.json`) + **Tailwind CSS v4** (`@tailwindcss/postcss`).
  - **Proteção de rotas Next.js 16:** migrada para `src/proxy.ts` (`export async function proxy(request: NextRequest)`), complementada por verificação server-side em `src/app/(dashboard)/layout.tsx` (que também dispara `sendWelcomeOnce` via `after()`).
  - **Sistema Visual & Temas (`--ec-*`):** definido em `src/app/globals.css` com dois modos — **Édition Claire** (padrão) e **Dark Edition** (`html.mode-dark`, persistido em `localStorage['mia-mode']`).
    - *Divergência documental:* `CONTEXT.md` cita `--ec-accent: #C17F5A` e `--ec-text-primary: #1A1A1A` no Claire, enquanto `src/app/globals.css` usa valores de maior contraste (`--ec-accent: #A85B30`, `--ec-text-primary: #111111`, `--ec-text-secondary: #38332E`).
    - *Divergência documental de tipografia:* `CONTEXT.md` e `CHANGELOG.md` (1.10.0) afirmam que `Cormorant Garamond` é carregada via `next/font/google`, porém `src/app/layout.tsx` carrega apenas `Inter` e `Bebas_Neue` via `next/font/google`, enquanto `Cormorant Garamond` está via `<link rel="stylesheet" href="https://fonts.googleapis.com/..." />` (gerando inclusive um warning no ESLint).
  - **Backend & Dados:** Supabase (PostgreSQL + Auth + Storage na região São Paulo), Vercel Cron (`vercel.json`), Anthropic Claude (`claude-sonnet-4-6`), OpenAI Moderation, Photoroom, Stripe, Resend e Sentry.

### Últimas 10 Entregas na `main` (`git log -n 10 --oneline`)
| Commit | Entrega |
|---|---|
| `01f0857` | `feat(perfil): aplica redesign editorial em Édition Claire e Dark Edition` |
| `31546e5` | `feat(mia): redesenha cards de looks e formatação de mensagens no chat` |
| `258dae0` | `chore: oculta Virtual Try-On e Foto com modelo (IA) na UI` |
| `3e898d3` | `chore: oculta Virtual Try-On na UI` |
| `5b06757` | `feat(closet): implementa onboarding rápido First-Minute Magic` |
| `8729163` | `feat(lookbook): implementa Diário de Looks semanal com outfit_history` |
| `6c40db4` | `refactor: modulariza monolitos closet e perfil em hooks e subcomponentes` |
| `d15ad27` | `chore: higiene Next.js 16, migração next/image e limpeza ESLint` |
| `f539b0d` | `chore(security): corrige CORS do Storage e ativa CSP bloqueante` |
| `c814a8e` | `feat(perfil): exibe peças cadastradas e créditos extras no card de uso` |

### Stack Completa (Versões Reais de `package.json`)
| Camada | Pacote | Versão (`package.json`) | Papel |
|---|---|---|---|
| **Framework** | `next` | `^16.2.6` | App Router, Route Handlers, `proxy.ts`, `next/image`, `after()` |
| **UI Core** | `react` / `react-dom` | `19.2.4` / `19.2.4` | Renderização client/server |
| **Linguagem** | `typescript` | `^5` (dev) | Tipagem estática (`strict: true`) |
| **Estilização** | `tailwindcss` / `@tailwindcss/postcss` | `^4.2.4` (dev) | CSS v4 + folhas temáticas `--ec-*` |
| **Animação / Ícones** | `framer-motion` / `lucide-react` | `^14.10.1` / `^1.9.0` | Arara boutique, ícones UI |
| **Banco & Auth** | `@supabase/supabase-js` / `@supabase/ssr` | `^2.104.1` / `^0.10.2` | PostgreSQL, RLS, Auth SSR/Client, Storage |
| **CLI Banco** | `supabase` | `^2.106.0` (dev) | CLI local / geração de tipos |
| **IA (LLM/Visão)** | `@anthropic-ai/sdk` | `^0.91.0` | Claude `claude-sonnet-4-6` (chat, análise, looks, wishlist) |
| **Moderação IA** | `openai` | `^6.39.0` | `omni-moderation-latest` (fail-closed) |
| **IA Legada (não usada)** | `@fal-ai/client` | `^1.10.1` | Dependência mantida apenas para código comentado em `/api/pieces/studio` |
| **Processamento Imagem** | `sharp` / `react-easy-crop` | `^0.34.5` / `^5.5.7` | Re-encode JPEG/EXIF strip server-side, favicons, crop avatar |
| **Pagamentos** | `stripe` / `@stripe/stripe-js` | `^22.1.1` / `^9.4.0` | Assinatura Pro, add-ons, Portal, Webhook HMAC |
| **Validação** | `zod` | `^3.25.76` | Validação de bodies de API e JSON de saída da IA |
| **Observabilidade / Analytics** | `@sentry/nextjs` / `@next/third-parties` | `^10.57.0` / `^16.2.6` | Monitoramento client/server/edge + Google Analytics 4 |
| **Testes & Lint** | `vitest` / `eslint` / `eslint-config-next` | `^3.2.6` / `^9` / `16.2.4` (dev) | Testes unitários/rota e lint estático |

---

## 2. Mapa de Páginas, Fluxos e Experiência do Usuário (UI/UX)

### Rotas Públicas e Institucionais
| Rota | Arquivo | Estado Real e Observações |
|---|---|---|
| `/` | `src/app/page.tsx` | Client component de redirecionamento: verifica `supabase.auth.getUser()` e envia para `/closet` (logado) ou `/landing` (deslogado). Exibe fundo `#080808` fixo durante o redirect. |
| `/landing` | `src/app/landing/page.tsx` | Landing completa (549 linhas) nos dois modos, `<MiaLogo variant="4a-horizontal" />`, preços dinâmicos (`PRECO_PRO_COMPACTO` + `ADDON_PACKAGES`), prompt de instalação PWA (Android + guia iOS) e 3 blocos de features usando previews em `public/images/landing/01..03-*.png`. *Nota:* `CONTEXT.md` referencia caminho inexistente `src/app/(public)/page.tsx`. |
| `/sobre` | `src/app/sobre/page.tsx` | Página institucional em Édition Claire com `<MiaLogo variant="5" theme="claire" />`, história do founder e seção dos 3 especialistas de curadoria (Ana Cristina, Juliana, Rafael). |
| `/faq` | `src/app/faq/page.tsx` | Accordion com 4 categorias e 12 perguntas. **Divergências de produto encontradas:** afirma *"até 10 peças no Free"* (real: 20 no Trial), *"10 mensagens/mês no Free"* (real: bloqueado após trial expirado) e *"fotos armazenadas de forma privada"* (real: buckets públicos por path `user_id`). |
| `/termos` | `src/app/termos/page.tsx` | Termos de Uso atualizados com regras reais: Trial de 15 dias (20 peças + 3 fotos Manequim), Pro `R$24,90/mês` (20 fotos/mês não cumulativas), pacotes avulsos que nunca expiram e Stripe. |
| `/privacidade` | `src/app/privacidade/page.tsx` | Política LGPD (Lei 13.709/2018), detalhamento de dados coletados, garantia de não treinamento em provedores de IA, Stripe PCI-DSS e exclusão direta no Perfil. *(Cita Remove.bg ao lado da Photoroom, embora Remove.bg esteja comentado).* |
| `/offline` | `src/app/offline/page.tsx` | Fallback PWA com `<MiaLogo variant="5" theme="auto" />`, tokens `--ec-*` e botão de recarregar. |

### Fluxos de Autenticação
| Rota | Arquivo | Comportamento Real |
|---|---|---|
| `/login` | `src/app/(auth)/login/page.tsx` | Split screen 60/40 (`public/illustrations/Hero-principal.png`), toggle Claire/Dark (`mia-mode`), email/senha e Google OAuth (`/auth/callback`). |
| `/cadastro` | `src/app/(auth)/cadastro/page.tsx` | Split screen 60/40, `signUp` com metadata `{ name }`, estado de confirmação de e-mail quando `!data.session`, Google OAuth. *(Não define `emailRedirectTo`, por isso o e-mail de boas-vindas tem fallback no `DashboardLayout`).* |
| `/esqueci-senha` | `src/app/(auth)/esqueci-senha/page.tsx` | Envia `resetPasswordForEmail` apontando para `/auth/reset-password`. **Ponto de atenção:** ainda usa chave legada `localStorage['mia_theme']` e `data-auth-theme` (e `setMounted(true)` com `eslint-disable`) em vez de `mia-mode`/`html.mode-dark`. |
| `/auth/callback` | `src/app/auth/callback/route.ts` | Troca `code` por sessão (`exchangeCodeForSession`), dispara `sendWelcomeOnce` e redireciona para `${origin}${next}` (default `/closet`). |
| `/auth/reset-password` | `src/app/auth/reset-password/page.tsx` | Ouve evento `PASSWORD_RECOVERY`, valida senha (>= 6 chars) e executa `updateUser({ password })`. **Visual legado:** ainda utiliza classes antigas (`.login-wrap`, `.bg-grid`, cores fixas `#f0f0f0`), sem migração para `--ec-*`. |

### Dashboard Logado (`(dashboard)`)
Navegação via `src/components/layout/AppNavbar.tsx` (topo desktop/mobile com `MiaLogo`, abas *Meu Closet* / *Lookbook Arara*, `ModeToggle` e CTA `+ Nova Peça`) e `src/components/layout/BottomNav.tsx` (4 abas: *Closet*, *Lookbook*, *Mia*, *Perfil*). *Nota:* `src/components/layout/DashboardTopBanner.tsx` existe no repositório, mas não é importado por nenhuma tela.

1. **`/closet`** (`src/app/(dashboard)/closet/page.tsx` — 393 linhas, modularizado com hooks `useClosetData`, `useClosetFilters`, `useWeatherGeo`, `useClosetWishlist` e subcomponentes em `src/components/closet/`):
   - **Armário Tátil (`InteractiveWardrobe.tsx`, 875 linhas):** 4 compartimentos boutique (Cabideiro Principal, Calceiro Tátil, Sapateira LED dourado, Prateleira Vitrine de Bolsas/Acessórios), hotspots, gaveta rápida e modal de detalhe isolado (`.wardrobe-modal-overlay`).
   - **Visão Grid (`ClosetGridSection.tsx`):** alternável via `[Armário | Grid]` (`mia-closet-view-mode`), 1–5 colunas (`mia-closet-cols`).
   - **Filtros & Busca (`ClosetHeader.tsx`, `ClosetFiltersDrawer.tsx`):** busca em tempo real, chips por grupo/categoria/âncora e drawer lateral (desktop) / bottom sheet (mobile).
   - **Onboarding em camadas:** `ClosetOnboarding` (dados corporais/estilo) → `ClosetTour` (spotlight guiado salvo em `profiles.closet_tour_completed`) → **`FirstMinuteMagicModal`** (`src/components/closet/FirstMinuteMagicModal.tsx`): só aparece com closet vazio, dispensa salva em `mia-first-minute-dismissed` e permite 1 clique para inserir `Blazer Alfaiataria Linho (Peça Demo)` com `public/images/demo-piece-blazer.png` sem gastar créditos ou chamar API paga.
   - **Clima em tempo real (`useWeatherGeo.ts`):** geolocalização do navegador + `/api/weather` com fallback por IP Vercel ou São Paulo e cache em `sessionStorage` (30 min).
   - **Wishlist integrada (`WishlistSuggestionsModal`, `WishlistSavedModal`):** geração via `/api/wishlist/generate`, salvar e marcar como comprado.

2. **`/closet/nova-peca` e `/closet/[id]`** (`src/app/(dashboard)/closet/nova-peca/page.tsx` — 627 linhas; `src/app/(dashboard)/closet/[id]/page.tsx` — 701 linhas):
   - Upload passa obrigatoriamente por `/api/storage/upload` (moderação + `sharp`).
   - Análise automática via `/api/pieces/analyze` (badge `MIA` nos campos preenchidos).
   - **Manequim Fantasma (Photoroom)** via `/api/pieces/ghost-mannequin` promovido como CTA principal, com animação `StudioScannerOverlay.tsx` e abertura de `StudioCreditsModal` quando créditos acabam.
   - **Foto com modelo IA (FASHN)** permanece no código mas oculta na UI via `MODEL_PHOTO_ENABLED = false`.
   - Em `/closet/[id]`: galeria `piece_photos` com seleção de capa (sincronizando `is_cover` e `pieces.photo_url`), adição de novas fotos, alternância visualização/edição e exclusão com confirmação.

3. **`/lookbook` e `/lookbook/[id]`** (`src/app/(dashboard)/lookbook/page.tsx` — 559 linhas; `src/app/(dashboard)/lookbook/[id]/page.tsx` — 359 linhas):
   - Toggle `[Arara | Cards]` (`mia-lookbook-view-mode`): **Arara Boutique** (`OutfitRack.tsx`, 705 linhas, `framer-motion`) e **Grid de Cards** split com thumbs clicáveis *(ainda com `<img>` + `eslint-disable` na linha 98 de `lookbook/page.tsx`)*.
   - Busca, chips de ocasião e `LookbookFiltersDrawer`.
   - **Diário Semanal (`OutfitWeeklyDiary.tsx` + `useOutfitHistory.ts` + `src/lib/outfit-history.ts`):** persistência real em `outfit_history` ao clicar em *"Usar hoje"*, navegação Seg–Dom, miniaturas `next/image`, registro rápido em dias vazios, badges de uso nos últimos 7 dias e remoção segura (`id` + `user_id`).

4. **`/outfit-ia` e `/mia`**:
   - **`/outfit-ia`** (`src/app/(dashboard)/outfit-ia/page.tsx`): hoje é **exclusivamente um redirect client-side (`router.replace('/mia')`)**. O gerador dedicado de 5 outfits foi absorvido pelo chat da Mia, deixando `src/app/outfit-ia.css` e `POST /api/outfit/generate` sem chamadores ativos no frontend.
   - **`/mia`** (`src/app/(dashboard)/mia/page.tsx` — 575 linhas): chat com persona carioca, quick actions, clima, suporte a peça âncora e data futura (`/api/mia/extract-date`), cards estruturados de 1 a 3 looks via `MiaLookCard.tsx` (todas as peças exibidas sem truncamento `+N`, `<Image fill />` e links para `/closet/[id]`), formatação React segura de negritos/cabeçalhos/divisores (`src/lib/mia-chat-format.ts`, sem `dangerouslySetInnerHTML`), proteção anti clique duplo ao salvar no Lookbook e cards inline de Wishlist.

5. **`/perfil`** (`src/app/(dashboard)/perfil/page.tsx` — 120 linhas; hook `src/hooks/useProfileData.ts` — 481 linhas):
   - Redesign editorial centralizado (`max-width: 1040px`, 2 colunas desktop / 1 mobile) com `ProfileHeader` (`AvatarCrop` circular 400×400 via `react-easy-crop` + `/api/storage/upload`), `ProfilePersonalForm` (edição inline/completa com feedback `savedNotice`), `ProfilePlanCard` (barras de uso, peças cadastradas, créditos extras, botões Stripe Checkout/Portal e `StudioCreditsModal`) e `ProfileDangerFooter` (links legais, logout e modal de exclusão LGPD exigindo digitar `APAGAR` para `DELETE /api/account`).

### PWA e Identidade Visual
- **Manifesto (`public/manifest.json`):** referenciado como `/manifest.json?v=2`, `start_url: "/landing"`, `display: "standalone"`, `orientation: "portrait"`, `theme_color`/`background_color: "#080808"`, ícones dedicados `pwa-icon-192x192.png`, `pwa-icon-512x512.png`, `pwa-maskable-192x192.png` e `pwa-maskable-512x512.png` (`?v=2`), mais `screenshots` wide/narrow.
- **Service Worker (`public/sw.js`):** cache `mia-outfit-ai-v3`, estratégia **network-first** com fallback para cache e `/offline`; ignora métodos não-GET, requisições cross-origin (corrigindo CORS do Supabase Storage) e `/api/`.
- **Identidade Vetorial (`src/components/ui/MiaLogo.tsx`):** componente SVG puro com **10 variantes** (`1a`, `1a-horizontal`, `1a-favicon`, `1b`, `1b-horizontal`, `4a`, `4a-horizontal`, `4b`, `4b-favicon`, `5`), `MIA_BRAND_DEFAULTS` e suporte `theme="auto" | "claire" | "dark"`. Assets gerados por `scripts/generate-favicon.js` e `scripts/generate-pwa-icons.js`. *(Ponto de limpeza: `public/favicon/` e `public/logos-mia-ai/` ainda contêm subpastas e arquivos `.jpeg` de rascunho/referência com espaços e acentos no nome).*

---

## 3. APIs, Integrações Externas e IA

### Inventário Completo de Rotas em `src/app/api/**` (20 endpoints)
| Método | Endpoint | Auth | Zod Body / IA | Rate Limit / Créditos | `maxDuration` | Propósito e Notas Reais |
|---|---|---|---|---|---|---|
| `GET` | `/api/weather` | **Bloqueada por `proxy.ts`** *(ver nota)* | Não | Não | default | Clima atual ou por hora via Open-Meteo + geocoding BigDataCloud + headers IP Vercel (fallback SP). |
| `GET` | `/api/pieces` | `getUser()` | — | — | default | Lista peças do usuário + `count`, `is_pro`, `max_pieces`, `can_add_more`. |
| `POST` | `/api/pieces` | `getUser()` | Manual *(sem Zod)* | Teto 20 peças se `!isPro` | default | Cria peça e `piece_photos` (403 `TRIAL_PIECES_LIMIT_REACHED` na 21ª). Não valida `trial_ends_at` nem `isOwnedStorageUrl`. |
| `POST` | `/api/pieces/analyze` | `getUser()` | Zod body + Zod IA | `pieces_analyze` | `30` | Modera base64 (OpenAI fail-closed) → analisa peça com Claude Sonnet 4.6. |
| `POST` | `/api/pieces/describe` | `getUser()` | Zod body | `pieces_analyze` | default | Descrição técnica em inglês de até 3 fotos (`isOwnedStorageUrl`). **Sem chamador ativo na UI.** |
| `POST` | `/api/pieces/moderate` | `getUser()` | Zod body | Não | default | Moderação OpenAI `omni-moderation-latest` (fail-closed, 3x500ms, 503 se indisponível). |
| `GET` | `/api/pieces/ghost-mannequin` | `getUser()` | — | `evaluateGhostCredits` | `60` | Consulta saldo de créditos Manequim Fantasma (`allowance_remaining` + `extra_credits`). |
| `POST` | `/api/pieces/ghost-mannequin` | `getUser()` | Manual *(sem Zod)* | `evaluateGhostCredits` + `deductGhostCredit` | `60` | Valida `isOwnedStorageUrl`, chama Photoroom `/v2/edit` (`ai.auto`), salva em `pieces/studio/{uid}/` via admin. |
| `POST` | `/api/pieces/studio` | `getUser()` | Manual *(sem Zod)* | `model_generate` | `120` | **PAUSADA (`503 FEATURE_DISABLED` via `MODEL_PHOTO_ENABLED = false`).** Usa FASHN `product-to-model` (código antigo GPT-image-1/Photoroom v1/Fal/Remove.bg comentado). |
| `POST` | `/api/storage/upload` | `getUser()` | `uploadKindSchema` | Não | `30` | Único caminho de upload: magic bytes + `sharp` (JPEG 1600px, remove EXIF/GPS, max 4 MB) + moderação OpenAI fail-closed + gravação via service role. |
| `POST` | `/api/outfit/generate` | `getUser()` | Zod body + Zod IA | `outfit_generate` | default | Gera 5 outfits com fotos comprimidas via Claude. **Sem chamador ativo na UI** (substituído por `/mia`). |
| `POST` | `/api/mia/chat` | `getUser()` | Zod body (2000 chars, 20 msgs) + Zod IA | `mia_chat` | default | Chat stylist carioca com closet completo, clima, âncora, 1–3 looks (`[MIA_OUTFITS]`) e `[MIA_WISHLIST]`. |
| `POST` | `/api/mia/extract-date` | `getUser()` | Zod body + Zod IA | `checkRateLimit('mia_chat')` *(não incrementa)* | default | Extrai `event_date` e `event_hour` de linguagem natural via Claude. |
| `POST` | `/api/wishlist/generate` | `getUser()` | Zod body (`strict`) + Zod IA | `wishlist_generate` | default | Gera 5 sugestões de compras com base nas lacunas do closet (visão computacional desativada por custo). |
| `POST` | `/api/tryon` | `getUser()` | Zod body | Só checa Pro/Trial ativo | default | **PAUSADA (`503 FEATURE_DISABLED` via `TRYON_ENABLED = false`).** FASHN `tryon-v1.6` + insert em `tryon_predictions`. |
| `GET` | `/api/tryon/status` | `getUser()` | Query `id` | Ownership em `tryon_predictions` | default | **PAUSADA (`503 FEATURE_DISABLED` via `TRYON_ENABLED = false`).** Polling FASHN. |
| `POST` | `/api/stripe/checkout` | `getUser()` | Manual *(sem Zod)* | Não | default | Cria Stripe Checkout (assinatura Pro ou add-on avulso `addon_10..100`). |
| `POST` | `/api/stripe/checkout-addon` | Re-export | Re-export | Re-export | default | Alias direto que re-exporta `POST` de `/api/stripe/checkout`. |
| `POST` | `/api/stripe/portal` | `getUser()` | — | Não | default | Abre Stripe Billing Portal para `stripe_customer_id`. |
| `POST` | `/api/stripe/webhook` | HMAC Stripe | `constructEvent` | — | default (`nodejs`) | Trata `checkout.session.completed` (créditos add-on), `invoice.payment_succeeded` (Pro), `customer.subscription.deleted` e `invoice.payment_failed` (Free + e-mail). |
| `POST` | `/api/webhooks/stripe` | Re-export | Re-export | Re-export | default (`nodejs`) | Alias legado que re-exporta `POST` de `/api/stripe/webhook`. |
| `GET` | `/api/cron/trial-reminder` | Bearer `CRON_SECRET` | — | — | default | Cron diário (`0 12 * * *` no `vercel.json`): claim atômico + e-mail Resend 3 dias antes do fim do trial. |
| `DELETE` | `/api/account` | `getUser()` | Zod (`confirm: 'APAGAR'`) | — | default | Exclusão LGPD ordenada: cancela Stripe → apaga Storage (`pieces` + `avatars`) → `admin.auth.admin.deleteUser()`. |

*(Nota sobre `/api/weather`: `CONTEXT.md` documenta `Auth: Não`, mas `/api/weather` não está na lista de exceções de `src/proxy.ts`, então requisições anônimas são redirecionadas para `/login`.)*

### Mapa de Provedores Externos (Ativos vs. Pausados vs. Legados)
| Provedor | Status Real | Onde é Usado |
|---|---|---|
| **Anthropic (`claude-sonnet-4-6`)** | **Ativo** | `/api/mia/chat`, `/api/mia/extract-date`, `/api/pieces/analyze`, `/api/pieces/describe`, `/api/outfit/generate`, `/api/wishlist/generate` |
| **OpenAI (`omni-moderation-latest`)** | **Ativo** | `src/lib/moderation-server.ts` (chamado por `/api/storage/upload`, `/api/pieces/analyze`, `/api/pieces/moderate`). *Nota:* `gpt-image-1` está comentado em `/api/pieces/studio`. |
| **Photoroom (`/v2/edit` Ghost Mannequin)** | **Ativo** | `/api/pieces/ghost-mannequin`. *Nota:* `/v1/segment` está comentado em `/api/pieces/studio`. |
| **Stripe** | **Ativo** | Checkout (Pro + add-ons), Portal, Webhook HMAC e cancelamento em `/api/account` (`apiVersion: '2026-04-22.dahlia'`). |
| **Resend** | **Ativo** | `src/lib/email.ts` via `fetch` (`noreply@miaoutfitai.com.br`): boas-vindas, aviso de trial acabando (cron) e falha de cobrança (webhook), com `Idempotency-Key`. |
| **Open-Meteo + BigDataCloud** | **Ativo** | `/api/weather` (`api.open-meteo.com` e `api.bigdatacloud.net`). **Correção:** **Nominatim NÃO é usado** em nenhum arquivo do repositório. |
| **Sentry (`@sentry/nextjs`)** | **Ativo (condicional à DSN)** | `instrumentation.ts`, `instrumentation-client.ts`, `sentry.server/edge.config.ts`, `global-error.tsx` (`tracesSampleRate: 0.1`, desabilitado se `NEXT_PUBLIC_SENTRY_DSN` estiver vazio). |
| **Google Analytics 4** | **Ativo** | `src/app/layout.tsx` (`<GoogleAnalytics gaId="G-BE79RBHKKT" />`). |
| **FASHN.ai (`product-to-model` e `tryon-v1.6`)** | **Pausado (Feature Flags)** | `/api/pieces/studio` (`MODEL_PHOTO_ENABLED = false`) e `/api/tryon` + `/api/tryon/status` (`TRYON_ENABLED = false`). |
| **Remove.bg** | **Inativo / Comentado** | Apenas código comentado em `/api/pieces/studio` (divergência com `.env.example` e `DECISOES.md`, que ainda o chamam de ativo). |
| **Fal.ai (`@fal-ai/client`)** | **Inativo / Comentado** | Apenas código comentado em `/api/pieces/studio` (dependência ainda instalada no `package.json`). |

### Variáveis de Ambiente Esperadas (apenas nomes — de `.env.example`)
- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **IA & Imagem:** `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `PHOTOROOM_API_KEY`, `FASHN_API_KEY`, `REMOVE_BG_API_KEY` *(comentado no código)*, `FAL_API_KEY` *(comentado no `.env.example` e no código)*
- **Stripe:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`, `STRIPE_PRICE_ADDON_10`, `STRIPE_PRICE_ADDON_25`, `STRIPE_PRICE_ADDON_50`, `STRIPE_PRICE_ADDON_100`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- **E-mail & Cron:** `RESEND_API_KEY`, `CRON_SECRET`
- **App & Observabilidade:** `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`

---

## 4. Banco de Dados, Regras de Negócio e Feature Flags

### Tabelas, Relacionamentos e Funções/RPCs (`supabase/schema.sql`)
| Tabela | RLS | Relacionamentos (FKs) | Papel |
|---|---|---|---|
| `profiles` | Sim | `id → auth.users(id) ON DELETE CASCADE` | Perfil, plano (`free`/`pro`), trial, 6 contadores `usage_*`, `extra_ghost_credits`, IDs Stripe, flags de e-mail e tour. |
| `pieces` | Sim | `user_id → profiles(id) ON DELETE CASCADE` | Peças do closet (`code`, `name`, `category`, `color`, `color_secondary`, `brand`, `photo_url`, `fit`, `style_type`, `season`, `description`, `notes`). |
| `piece_photos` | Sim | `piece_id → pieces(id) CASCADE`, `user_id → profiles(id) CASCADE` | Múltiplas fotos por peça (`url`, `is_cover`, `is_studio`, `sort_order`), índice `piece_photos_piece_id_idx`. |
| `outfits` | Sim | `user_id → profiles(id) CASCADE` | Looks salvos (`name`, `subtitle`, `style_tags[]`, `occasion_tags[]`, `pieces uuid[]`, `period`, `occasion`, `why`, `notes`). |
| `outfit_history` | Sim | `user_id → profiles(id) CASCADE`, `outfit_id → outfits(id) ON DELETE SET NULL` | Diário de uso de looks (`worn_at date`, `occasion`). |
| `wishlist_items` | Sim | `user_id → profiles(id) CASCADE` | Itens de desejo sugeridos pela Mia (`category`, `name`, `color`, `reason`, `priority`, `purchased`). |
| `tryon_predictions` | Sim *(no repo)* | `user_id → profiles(id) CASCADE`, `piece_id → pieces(id) CASCADE` | **Não aplicada em produção** (migration `0001` pendente). |

**Funções / Triggers / RPCs:**
- `handle_new_user()` (`SECURITY DEFINER`, trigger em `auth.users`): cria linha em `profiles`.
- `set_trial_on_signup()` (`BEFORE INSERT ON profiles`): define `NEW.trial_ends_at = NOW() + INTERVAL '15 days'`.
- `increment_usage(user_id uuid, column_name text)` (`SECURITY DEFINER`, `SET search_path = public`): ignora o `user_id` passado, usa `auth.uid()` internamente e valida lista branca de 6 colunas (migration `0004`).
- `deduct_extra_ghost_credit(user_id uuid)` (`SECURITY DEFINER`, migration `0008`): função atômica criada no SQL, porém **não chamada** pelo código atual (`deductGhostCredit` faz `.update()` direto).

### Estado das Migrations (`supabase/migrations/`)
| Arquivo | Objetivo | Status |
|---|---|---|
| `0001_tryon_predictions.sql` | Tabela `tryon_predictions` + RLS | **Pendente em produção** (Try-On pausado) |
| `0002_piece_photos.sql` | Tabela `piece_photos` + RLS + índice | Aplicada |
| `0003_secure_increment_usage.sql` | Hardening `increment_usage` com `auth.uid()` | Aplicada (via SQL Editor) |
| `0004_usage_model_generations.sql` | Coluna `usage_model_generations` + 6 colunas na RPC | Aplicada |
| `0005_harden_function_grants.sql` | `REVOKE` de `PUBLIC/anon/authenticated` nas triggers + `search_path` | Aplicada |
| `0006_email_flags.sql` | `welcome_email_sent_at` e `trial_reminder_sent_at` + backfill | Aplicada |
| `0007_storage_hardening.sql` | Remove INSERT/UPDATE/listagem direta do cliente no Storage; limite 5 MB e MIME | Aplicada *(validar se já executada em prod)* |
| `0008_extra_ghost_credits.sql` | Coluna `extra_ghost_credits` + RPC `deduct_extra_ghost_credit` | Aplicada |

*Divergência em `supabase/schema.sql`:* o arquivo de fotografia do schema já contém colunas das migrations 0004/0006/0008, mas ainda traz `increment_usage` com apenas 5 colunas (sem `usage_model_generations`), `GRANT ALL` antigo nas triggers (pré-0005) e não inclui `deduct_extra_ghost_credit` (0008). Além disso, `CONTEXT.md` registra que o histórico `supabase migration list` está dessincronizado por aplicações manuais no SQL Editor.

### Planos, Limites e Monetização (`src/config/plan-limits.ts`, `src/lib/rate-limit.ts`, `src/lib/ghost-credits.ts`)
| Regra | Trial (15 dias) | Free (pós-trial expirado) | Pro (`R$ 24,90/mês`) |
|---|---|---|---|
| **Peças no Closet** (`POST /api/pieces`) | Até **20 peças** (`TRIAL_LIMITS.max_pieces`) | Até **20 peças** *(não bloqueia por `trial_ends_at`)* | **Ilimitado** (`PRO_LIMITS.max_pieces`) |
| **Chat Mia / Outfits / Análise / Wishlist** (`checkRateLimit`) | **Ilimitado** (`limit: 999`) | **Bloqueado** (HTTP 403 `TRIAL_EXPIRED` → `TrialExpiredModal`) | **Ilimitado** (`limit: 999`, reset 30 dias) |
| **Manequim Fantasma (Photoroom)** (`evaluateGhostCredits`) | **3 fotos** + `extra_ghost_credits` | **3 fotos totais** *(não verifica expiração de trial)* + `extra_ghost_credits` | **20 fotos/mês** (reset 30d) + `extra_ghost_credits` |
| **Foto com Modelo IA (FASHN)** (`checkRateLimit`) | Pausado (`10/mês` se reativado) | Pausado (`0`) | Pausado (`10/mês` se reativado) |

- **Pacotes Add-On (Créditos Avulsos Vitalícios — `extra_ghost_credits`):**
  - `addon_10`: +10 fotos por **R$ 9,90**
  - `addon_25`: +25 fotos por **R$ 24,90** *(destacado como "Mais Escolhido")*
  - `addon_50`: +50 fotos por **R$ 49,90**
  - `addon_100`: +100 fotos por **R$ 89,90**
- **Inconsistências detectadas no código de limites:**
  1. `PRO_LIMITS.monthly_ghost_photos` é **`20`** (usado em `ghost-credits.ts` e `StudioCreditsModal.tsx`), enquanto `PLAN_LIMITS.pro.studio_generate` ainda é **`50`** em `plan-limits.ts` (e citado como 50 em `CONTEXT.md`).
  2. Em `src/components/perfil/ProfilePlanCard.tsx`, como `useProfileData.ts` define `isUnlimited = isPro || trialDaysLeft > 0`, a barra do **Manequim Fantasma** recebe `studioLimit = 999` para Pro e Trial (exibindo `"X usadas"` em vez de `"X / 20"` ou `"X / 3"`), e para Free expirado recebe `studioLimit = 0`, causando divisão por zero (`NaN`/`Infinity`) em `getUsagePercent(used, 0)`.

### Feature Flags (`src/lib/feature-flags.ts`)
Existem exatamente **2 flags** no projeto, ambas desativadas:
- `TRYON_ENABLED = false` — trava `/api/tryon` e `/api/tryon/status` (503 `FEATURE_DISABLED`) e oculta o item *Virtual Try-On* no `TrialExpiredModal`.
- `MODEL_PHOTO_ENABLED = false` — trava `/api/pieces/studio` (503 `FEATURE_DISABLED`) e oculta o botão *"Foto com modelo (IA)"* em `/closet/nova-peca` e `/closet/[id]`.

---

## 5. Saúde Técnica, Segurança e Qualidade

### Resultados Reais das Verificações
| Comando | Resultado | Detalhes |
|---|---|---|
| `npx tsc --noEmit` | **PASSOU (0 erros)** | Exit code `0`, sem erros de tipagem em todo o projeto. |
| `npm run lint` | **PASSOU (0 erros, 10 warnings)** | 3× `react-hooks/exhaustive-deps` (`nova-peca/page.tsx`, `auth/reset-password/page.tsx`, `app/page.tsx`); 6× `@typescript-eslint/no-unused-vars` (`mia/chat/route.ts`, `PieceLimitModal.tsx`, 2 arquivos de teste); 1× `@next/next/no-page-custom-font` (`src/app/layout.tsx` L93). |
| `npm run test` | **PASSOU (20/20 suítes, 130/130 testes)** | Vitest `3.2.6`, duração `10.87s`. Cobre `rate-limit`, `plan-limits`, `ghost-credits`, `api-schemas`, `ai-schemas`, `image-upload`, `storage-url`, `delete-account`, `email`, `email-templates`, `trial-reminder`, `outfit-history`, `mia-chat-format`, `first-minute-onboarding`, e rotas `pieces`, `ghost-mannequin`, `storage/upload`, `stripe/checkout`, `stripe/webhook`, `weather`. |
| **CI GitHub Actions** | Configurado | `.github/workflows/ci.yml` executa `npm ci` → `lint` → `test` → `build` (Node 20) em push `main` e PRs. *(Build ainda depende de secrets `NEXT_PUBLIC_SUPABASE_*` no CI).* |

### Configuração de Segurança em `next.config.ts`
- **CSP:** já promovida para modo **bloqueante** (`Content-Security-Policy`, não mais Report-Only — divergência com `DECISOES.md` que a lista como pendente). Cobre `self`, Supabase (`https` e `wss`), Stripe (`js`, `api`, `checkout`, `hooks`), GA4/GTM, Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`), Open-Meteo, BigDataCloud, Sentry (`*.sentry.io`, `*.ingest.sentry.io`) e `localhost` apenas em `development`. *(Nota: `script-src` ainda mantém `'unsafe-inline' 'unsafe-eval'` por compatibilidade com Next/scripts inline).*
- **Headers globais (`/:path*`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `Permissions-Policy: camera=(self), geolocation=(self), microphone=()`.
- **Imagens (`remotePatterns`):** restrito exclusivamente a `https://<supabaseHostname>/storage/v1/object/public/**` e `https://**.supabase.co/storage/v1/object/public/**`.
- **Sentry:** envolvido com `withSentryConfig`, upload de source maps habilitado condicionalmente apenas quando `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` e `SENTRY_PROJECT` estão presentes.

### Controles de Segurança Implementados vs. Lacunas Encontradas no Código
**Controles sólidos já implementados:**
- **RLS ativo** em todas as 6 tabelas de produção (`auth.uid() = user_id` / `id`).
- **Upload blindado (`/api/storage/upload`):** checagem de magic bytes (ignora `Content-Type`), limite de 4 MB, re-encode via `sharp` (JPEG 1600px removendo EXIF/GPS), moderação OpenAI **fail-closed** (3 tentativas × 500ms; HTTP 503 se indisponível) e gravação exclusiva via `service_role` + migration `0007` revogando escrita direta do cliente.
- **Proteção SSRF (`isOwnedStorageUrl`):** aplicada em `/api/pieces/ghost-mannequin`, `/api/pieces/studio` e `/api/pieces/describe`, rejeitando path traversal (`..`, `%2f`, `%5c`) e domínios externos.
- **Webhook Stripe com HMAC (`constructEvent`)** e exclusão LGPD completa (`DELETE /api/account`) com confirmação literal `APAGAR` e ordem segura (Stripe → Storage → Auth).
- **Hardening de funções RPC** (migrations `0003`–`0005`: `auth.uid()`, whitelist de colunas, `search_path = public`).

**Lacunas de segurança / integridade detectadas na inspeção do código:**
1. **[ALTA] Auto-escalonamento de privilégio/créditos em `profiles` via RLS:** em `supabase/schema.sql`, a política `CREATE POLICY "Usuário vê próprio perfil" ON public.profiles USING (auth.uid() = id)` omite `FOR SELECT` (portanto aplica-se a `ALL`, incluindo `UPDATE`), e `authenticated` possui `GRANT ALL ON TABLE profiles`. Sem trigger/restrição de colunas, qualquer usuário autenticado pode chamar a REST API do Supabase com a anon key e executar `UPDATE profiles SET plan = 'pro', extra_ghost_credits = 9999 WHERE id = auth.uid()`.
2. **[ALTA] Possível manipulação de `priceId` em `/api/stripe/checkout`:** `src/app/api/stripe/checkout/route.ts` aceita `priceId`/`price_id` vindo do body do cliente (`process.env[receivedPriceId] || receivedPriceId`). Um cliente mal-intencionado poderia enviar `package_id: "addon_100"` junto com o `price_id` do pacote `addon_10`, pagando R$ 9,90 e recebendo +100 créditos no webhook (que lê `metadata.addon_package_id`). Além disso, há `console.log` de debug e retorno de `details: error.message` no erro 500.
3. **[ALTA] Falta de idempotência para add-ons no Webhook Stripe:** em `src/app/api/stripe/webhook/route.ts`, `checkout.session.completed` soma `current + photosToAdd` sem registrar `event.id` ou `session.id` processados (reentregas da Stripe creditam em duplicidade) e sem validar `session.payment_status === 'paid'`.
4. **[MÉDIA] Open Redirect potencial em `/auth/callback`:** `src/app/auth/callback/route.ts` faz `NextResponse.redirect(\`${origin}${next}\`)` sem sanitizar `next` (valores como `@evil.com` ou `//evil.com` redirecionam para fora do domínio).
5. **[MÉDIA] Condição de corrida na dedução de créditos do Manequim:** `deductGhostCredit` (`src/lib/ghost-credits.ts`) faz read-then-write não atômico, apesar de a migration `0008` já ter criado a RPC atômica `deduct_extra_ghost_credit` (que também deve revogar `PUBLIC`).

---

## 6. Diagnóstico Final: Pronto vs. Pausado vs. Próximos Passos

### 100% Pronto para Produção
- **Core de Autenticação & Conta:** Login, cadastro, confirmação de e-mail via Resend SMTP, Google OAuth, recuperação de senha, boas-vindas automáticas e exclusão LGPD completa (`/api/account`).
- **Closet Digital Completo:** Armário Tátil (`InteractiveWardrobe`), Grid 1–5 colunas, filtros, busca, peça âncora, clima real (`Open-Meteo` + `BigDataCloud`), onboarding em 3 camadas incluindo **First-Minute Magic**, upload seguro com `sharp` + moderação OpenAI fail-closed, análise IA com Claude e **Manequim Fantasma (Photoroom)**.
- **Lookbook & Diário Semanal:** Arara Boutique animada, Grid de cards, página de detalhe e **Diário Semanal (`outfit_history`)** totalmente persistido e testado.
- **Chat Stylist Mia (`/mia`):** Persona, 1–3 cards estruturados de looks com todas as peças e links, formatação segura, wishlist integrada, peça âncora e previsão para data futura.
- **Perfil Editorial & Monetização Base:** Redesign editorial Édition Claire/Dark Edition, `AvatarCrop`, assinatura Pro (`R$ 24,90/mês`), Portal Stripe, 4 pacotes add-on e cron diário de aviso de fim de trial.
- **Qualidade & Observabilidade:** 0 erros de `tsc`, 0 erros de `eslint`, 130/130 testes Vitest passando, CI ativo, Sentry configurado e **CSP bloqueante** ativa.

### Implementado mas Pausado / Oculto
- **Virtual Try-On (`TRYON_ENABLED = false`):** `/api/tryon` e `/api/tryon/status` retornam 503; sem UI, sem migration `0001_tryon_predictions.sql` em produção e sem cota dedicada por plano.
- **Foto com Modelo IA (`MODEL_PHOTO_ENABLED = false`):** `/api/pieces/studio` (FASHN `product-to-model`) retorna 503; botão e modal ocultos em `nova-peca` e `closet/[id]`.
- **Rotas / Código Órfão (mantidos no repo mas desconectados da UI):** `POST /api/outfit/generate`, `POST /api/pieces/describe`, `src/app/outfit-ia.css`, `DashboardTopBanner.tsx`, blocos comentados de `gpt-image-1` / Remove.bg / Fal.ai / Photoroom v1 em `studio/route.ts` e dependência `@fal-ai/client`.

### Dívidas Técnicas, Divergências Documentais e Pontos de Atenção

#### Severidade Alta (Corrigir com Prioridade Imediata)
1. **Proteger colunas sensíveis de `profiles` no PostgreSQL (RLS/Trigger):** impedir via trigger `BEFORE UPDATE` (ou revogação de `UPDATE` por coluna) que clientes alterem `plan`, `extra_ghost_credits`, `trial_ends_at`, `usage_*`, `stripe_*` diretamente pelo Supabase client.
2. **Bloquear `priceId` arbitrário em `POST /api/stripe/checkout`:** resolver o `priceId` exclusivamente no servidor a partir do `package_id` validado ou `STRIPE_PRICE_ID`, removendo `receivedPriceId` do body do cliente e sanitizando erro 500 + `console.log`.
3. **Adicionar idempotência ao webhook Stripe (`checkout.session.completed`):** registrar `stripe_event_id`/`session_id` em tabela dedicada (constraint `UNIQUE`) e validar `payment_status === 'paid'` antes de somar `extra_ghost_credits`.
4. **Corrigir exibição/cálculo do Manequim em `ProfilePlanCard.tsx` e alinhar `plan-limits.ts`:** exibir os tetos reais (`20/mês` no Pro, `3` no Trial em vez de `999`), proteger `getUsagePercent`/`getUsageClass` contra divisão por zero (`limit <= 0`), alinhar `PLAN_LIMITS.pro.studio_generate` (`50` → `20`) e verificar `trial_ends_at` em `evaluateGhostCredits` e `POST /api/pieces`.

#### Severidade Média
5. **Sanitizar parâmetro `next` em `/auth/callback`:** aceitar apenas caminhos relativos começando com `/` e que não iniciem com `//` ou contenham `\`.
6. **Usar dedução atômica em `deductGhostCredit`:** chamar a RPC `deduct_extra_ghost_credit` (migration `0008`, adicionando `REVOKE ALL FROM PUBLIC`) e `increment_usage` em vez de `.update()` baseado em leitura prévia.
7. **Corrigir inconsistências legais/comerciais no `/faq`:** atualizar *"10 peças no Free"* → *"20 peças no Trial"*, alinhar regra pós-trial expirado e corrigir a afirmação sobre armazenamento "privado" vs. buckets públicos por `user_id`.
8. **Definir `maxDuration = 60` nas rotas de IA faltantes (`/api/mia/chat`, `/api/outfit/generate`, `/api/wishlist/generate`)** e adicionar validação Zod em `POST /api/pieces`, `POST /api/pieces/ghost-mannequin`, `POST /api/pieces/studio` e `POST /api/stripe/checkout`.
9. **Reconciliar `supabase/schema.sql`, `migration list` e `database.ts`:** gerar novo dump limpo após aplicar o hardening de `profiles` e sincronizar o histórico de migrations do Supabase CLI.
10. **Corrigir divergências em `esqueci-senha` e `auth/reset-password`:** migrar `/esqueci-senha` de `mia_theme` para `mia-mode` e aplicar tokens `--ec-*` em `/auth/reset-password`.

#### Severidade Baixa
11. **Zerar os 10 warnings de ESLint:** migrar `Cormorant Garamond` para `next/font/google` em `layout.tsx`, corrigir os 3 `exhaustive-deps` e remover tipos/imports não utilizados.
12. **Limpar código/assets legados:** decidir entre remover ou documentar `@fal-ai/client`, `/api/outfit/generate`, `/api/pieces/describe`, `DashboardTopBanner.tsx`, `outfit-ia.css`, scripts inline duplicados de `mia_theme` em `layout.tsx` e JPEGs de rascunho em `public/favicon/` e `public/logos-mia-ai/`.
13. **Atualizar documentação viva (`SECURITY.md`, `DECISOES.md`, `CHANGELOG.md`, `CONTEXT.md`, `package.json`):** remover bloco `[Unreleased]` duplicado no `CHANGELOG.md`, atualizar `SECURITY.md` (versão, exclusão LGPD self-service, uso de `SUPABASE_SERVICE_ROLE_KEY`), atualizar status do backlog já concluído em `DECISOES.md` e alinhar `.env.example` (Remove.bg inativo).
14. **Revisar acesso a `/api/weather` no `proxy.ts`:** confirmar se deve permanecer autenticado ou ser liberado explicitamente; eliminar o flash `#080808` em `src/app/page.tsx` usando redirect server-side ou `var(--ec-bg-primary)`.

### Roadmap Recomendado Pós-Go-Live
1. **Sprint de Blindagem (Curto Prazo — 1 semana):** aplicar itens de **Severidade Alta (1–4)** + **Open Redirect (5)** + correções de copy do `/faq` (7) + compra de créditos pagos da API Photoroom (remover marca d'água de trial).
2. **Sprint de Consolidação & Conversão (2–3 semanas):** corrigir atomicidade de créditos (6), unificar visual de `/esqueci-senha` e `/auth/reset-password` (10), reconciliar `schema.sql`/migrations (9), remover dependência de env Supabase no build de CI (`force-dynamic` nas rotas auth) e atualizar screenshots/copy da Landing com o Armário/Arara/Diário reais.
3. **Expansão de Produto (Médio Prazo):**
   - **Retomada controlada do Virtual Try-On (`TRYON_ENABLED`):** aplicar `0001_tryon_predictions.sql`, regenerar `database.ts`, adicionar `isOwnedStorageUrl` + cota mensal específica por plano (ex.: 5–10/mês no Pro ou consumo de créditos add-on) e lançar UI dedicada.
   - **Analytics de Funil & Retenção:** instrumentar eventos GA4/Sentry para conversão Trial → First-Minute Magic → 1ª peça real → Manequim → Pro/Add-on.
   - **Distribuição Mobile:** empacotamento TWA/Capacitor para Play Store + notificações push de *"Look do dia com base no clima"*.
