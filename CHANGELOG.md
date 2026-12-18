# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto segue [Versionamento Semântico](https://semver.org/lang/pt-BR/).

---

## [Unreleased]

### Added
- **Filtros Avançados no Chat da Mia (`/mia`, `/api/mia/chat` e `/api/weather`):**
  - Criado o seletor rápido de peças âncora direto no `/mia` (`src/components/mia/MiaAnchorPickerModal.tsx`), reaproveitando o Supabase client da página para listar peças do closet com busca por nome/cor/marca, filtro por grupos e categorias (`CATEGORY_GROUPS` de `src/config/piece-options.ts`), miniaturas com `<Image />` (`next/image`), reutilização obrigatória de `src/lib/anchor-pieces.ts` (máximo 2 peças, substituição na mesma categoria e aviso de limite na 3ª categoria) e sincronização imediata com a barra acima do campo de texto.
  - Adicionada barra compacta de filtros rápidos de ocasião (`Trabalho`, `Casual`, `Date / Noite`, `Evento`) combinável com as peças âncora ativas, indicação explícita na ação rápida (`🌤 Outfit de hoje (com 1 âncora)` / `(com 2 âncoras)` ou `🌤 Look {Ocasião}`), suporte opcional a `occasion` em `miaChatBodySchema` e `/api/mia/chat`, e **isolamento inteligente** omitindo `anchorPieces` e `occasion` ao acionar `🛍️ O que comprar?` ou `💡 Dica de moda` sem apagar a seleção do usuário.
  - Criado o ajuste manual de cidade e clima (`src/components/mia/MiaWeatherModal.tsx`) ao clicar no badge de clima no cabeçalho de `/mia` (inclusive quando o GPS está negado), permitindo buscar previsão por cidade via geocodificação leve no `GET /api/weather` (Open-Meteo Geocoding API com retorno `404 CITY_NOT_FOUND` seguro quando não encontrada) ou definir manualmente temperatura em °C, condição (`Ensolarado`, `Nublado`, `Chuva`, `Frio`, `Fresco / Vento`) e destino, com persistência de sessão (`sessionStorage`) e botão para restaurar o clima local (GPS / automático).
  - Estilização exclusiva com variáveis `--ec-*` em `src/app/mia.css` para **Édition Claire** e **Dark Edition**, responsiva em desktop e mobile (`375px` / `390px`) sem `overflow-x`.
  - Adicionado módulo de helpers puros `src/lib/mia-filters.ts` e suíte `src/lib/mia-filters.test.ts`, além de novos casos em `src/app/api/weather/route.test.ts`, `src/lib/api-schemas.test.ts` e `src/app/api/mia/chat/route.test.ts` (**27 suítes / 222 testes**).

- **Suporte a até 2 Peças Âncora Simultâneas (Closet + `/mia` + `/api/mia/chat`):**
  - Criado o helper compartilhado `src/lib/anchor-pieces.ts` gerenciando a chave `anchor_pieces` no `sessionStorage` (máximo 2 itens com `{ id, name, category, color, brand, photo_url }`), migração automática da chave legada `anchor_piece`, remoção ao clicar novamente, substituição automática para mesma categoria/grupo (evitando 2 calçados, 2 partes de baixo ou 2 peças únicas) e retorno `limit_reached` ao tentar adicionar uma 3ª peça de categoria diferente.
  - Atualizados `src/hooks/useClosetData.ts`, `src/hooks/useClosetFilters.ts`, `src/app/(dashboard)/closet/page.tsx`, `src/components/closet/ClosetGridSection.tsx`, `src/components/closet/InteractiveWardrobe.tsx` e `src/app/(dashboard)/closet/[id]/page.tsx` para refletir até 2 peças âncora nos badges, contagem do chip `📌 Peças Âncora (N)`, avisos discretos de limite/substituição e inclusão garantida no CTA **"Gerar Look com Esta Peça"**.
  - Atualizados `src/app/(dashboard)/mia/page.tsx` e `src/app/mia.css` para carregar e completar até 2 peças âncora via Supabase e exibi-las em chips compactos logo acima do campo de texto (miniatura, nome, botão `×` individual e botão **"Limpar"** quando houver 2 ativas), usando exclusivamente variáveis `--ec-*` em Édition Claire e Dark Edition sem `overflow-x` no mobile.
  - Atualizados `miaChatBodySchema` em `src/lib/api-schemas.ts` (aceitando `anchorPieces` com máximo de 2 itens e convertendo `anchorPiece` legado como fallback) e `src/app/api/mia/chat/route.ts` (validando e enriquecendo ambas as peças contra o closet do usuário, ignorando IDs alheios e orientando a Mia a combinar as 2 peças nos looks sugeridos com aviso natural de eventual conflito climático).
  - Adicionados testes unitários em `src/lib/anchor-pieces.test.ts` e atualizados `src/lib/api-schemas.test.ts` e `src/app/api/mia/chat/route.test.ts` (**26 suítes / 210 testes**).

### Changed
- **Navegação Unificada na `AppNavbar` e Remoção da `BottomNav`:**
  - Removida a barra inferior (`src/components/layout/BottomNav.tsx`), seu uso em `src/app/(dashboard)/layout.tsx` e os estilos/variáveis legados (`--bottom-nav-height`, `.bottom-nav`, `.nav-item`, `.nav-label`, `.nav-mia-icon`, `.bottom-nav-item`) em `src/app/dashboard.css`.
  - Expandida a `AppNavbar` (`src/components/layout/AppNavbar.tsx` + `src/components/layout/app-navbar.css`) para concentrar as 4 rotas principais (**Meu Closet** `/closet`, **Lookbook Arara** `/lookbook`, **Mia** `/mia` e **Perfil** `/perfil`) com `aria-current="page"`, destaque de rota ativa e layout responsivo em 2 linhas no mobile/tablet (`<= 900px`) com rótulos compactos (`Closet`, `Lookbook`, `Mia`, `Perfil`) sem `overflow-x` horizontal.
  - Ajustada a altura de `.mia-page` em `src/app/mia.css` para usar `var(--app-navbar-height)` e adicionado `env(safe-area-inset-bottom)` ao `.mia-input-wrap` no mobile.

### Added
- **Suítes de Testes de Rota para Endpoints Críticos da API (`route.test.ts`):**
  - `src/app/api/mia/chat/route.test.ts` (7 testes): autenticação (`401`), bloqueios de rate limit (`403 TRIAL_EXPIRED` e `429 RATE_LIMITED`) sem chamar Anthropic, validação Zod (`miaChatBodySchema`), consulta paralela no Supabase (`pieces`, `profiles`, `outfit_history`, `outfits`), extração de `[MIA_OUTFITS]` e `[MIA_WISHLIST]` sem vazar tags brutas, enriquecimento/validação de `anchorPiece`, chamada a `incrementUsage` apenas após sucesso e tratamento `500` genérico em erro da Anthropic.
  - `src/app/api/pieces/analyze/route.test.ts` (9 testes): autenticação (`401`), bloqueios `403`/`429` antes de moderação e Anthropic, validação `piecesAnalyzeBodySchema`, bloqueio/indisponibilidade em `moderatePhotoBase64` (`422` e `503`), resposta estruturada via `pieceAnalysisSchema` com fallback `null` para enums inválidos, e garantia de não incrementar uso em falhas ou JSON inválido da Anthropic.
  - `src/app/api/stripe/portal/route.test.ts` (5 testes): autenticação (`401`), erro `400` quando `stripe_customer_id` ou perfil está ausente, criação da sessão do Billing Portal na Stripe com `customer` e `return_url` corretos, e erro `500` genérico sem expor detalhes sensíveis.
  - `src/app/api/cron/trial-reminder/route.test.ts` (6 testes): validação do token `Bearer ${CRON_SECRET}` (`401`), retorno zerado sem usuários elegíveis, busca filtrada de perfis elegíveis (`plan = 'free'`, janela de trial e `trial_reminder_sent_at` nulo), claim atômico com envio via Resend, proteção contra concorrência e reversão de `trial_reminder_sent_at` em falha de envio sem reenvio.
  - Atualizado `CONTEXT.md` com a nova contagem (**25 suítes / 199 testes**).

### Changed
- **Higiene ESLint (0 warnings) e Sincronização de `CONTEXT.md`:**
  - Configurada `Cormorant_Garamond` via `next/font/google` (`--font-cormorant`) em `src/app/layout.tsx` e removida a tag `<link>` redundante no `<head>` (`@next/next/no-page-custom-font`).
  - Estabilizado `createClient()` com `useMemo` e ajustadas as dependências de `useEffect` em `src/app/(dashboard)/closet/nova-peca/page.tsx`, `src/app/auth/reset-password/page.tsx` e `src/app/page.tsx` (`react-hooks/exhaustive-deps`).
  - Removido o import não utilizado `GET` em `src/app/api/pieces/ghost-mannequin/route.test.ts` e utilizada a prop `currentCount` no badge de `src/components/closet/PieceLimitModal.tsx` (`@typescript-eslint/no-unused-vars`).
  - Atualizado `CONTEXT.md` com a contagem atual de testes (172 testes / 21 suítes), status ativo das migrations `0009` e `0010` em produção, configuração do webhook Stripe e entregas recentes (`005bb05`, `537c254`, `a54e665`).

### Fixed
- **Leitura e Cadastro de Peças (`/closet/nova-peca`, `ClosetQuickAddModal`, `/api/pieces/analyze` e `POST /api/pieces`):**
  - Centralizadas as opções `PIECE_CATEGORIES`, `FIT_OPTIONS`, `SEASON_OPTIONS`, `STYLE_TYPE_OPTIONS` e `CATEGORY_GROUPS` em `src/config/piece-options.ts`, unificando `style_type` (`Casual`, `Elegante`, `Social`, `Esportivo`, `Streetwear`, `Boho`, `Clássico`, `Minimalista`) entre `nova-peca`, `closet/[id]`, `ClosetQuickAddModal`, `useClosetFilters` e `ANALYZE_PROMPT`.
  - Travados os enums `category`, `fit`, `style_type` e `season` em `pieceAnalysisSchema` (`src/lib/ai-schemas.ts`) com `.nullable().catch(null)` e sanitização na UI (`nova-peca/page.tsx` e `useClosetWishlist.ts`) via `isAllowedOption`.
  - Refinado `ANALYZE_PROMPT` em `src/app/api/pieces/analyze/route.ts` com `temperature: 0.2`, instrução explícita de `fit: null` para calçados/bolsas/relógios/acessórios e `description` mais detalhada (material/tecido, textura/estampa, modelagem e ocasião).
  - Blindado `POST /api/pieces` (`src/app/api/pieces/route.ts` e `src/lib/api-schemas.ts`) com `piecesCreateBodySchema` via `parseRequestBody`, validação `isOwnedStorageUrl` para `photo_url` e `photos[].url` e rollback automático em `pieces` caso o insert em `piece_photos` falhe.
  - Unificado `handleSave` de `useClosetWishlist.ts` (`ClosetQuickAddModal`) para salvar via `POST /api/pieces` (enviando `photos`, `description` e `color_secondary`), com tratamento explícito de `403 TRIAL_EXPIRED` e `429 RATE_LIMITED` em `handleAnalyze`.
  - Removida a chamada redundante a `/api/pieces/moderate` antes de `/api/pieces/analyze` em `src/app/(dashboard)/closet/nova-peca/page.tsx`, exibindo feedback discreto na UI em caso de bloqueio (`422`), indisponibilidade (`503`) ou falha (`500`/rede) sem travar o preenchimento manual.
  - Atualizados os testes unitários em `src/lib/ai-schemas.test.ts` e `src/app/api/pieces/route.test.ts`.

### Changed
- **Refino do `getSystemPrompt` da Mia (`src/app/api/mia/chat/route.ts`):**
  - Removidos comentários de autoria (`// CONTRIBUIÇÃO — ...`) e texto residual (`never use` → `nunca use`), substituídos por títulos semânticos limpos (`ANÁLISE DE IMAGEM PESSOAL:`, `MODA NA ERA VISUAL:`, `MODA MASCULINA:` e `TEORIA DAS CORES E ESTAMPAS:`).
  - Condicionadas as regras de câmera (microestampas, neon e exemplos fotogênicos como caramelo, terracota, verde sage, azul slate, off-white e vinho) a pedidos de foto, vídeo ou evento fotografado, preservando o uso normal de peças estampadas e vibrantes no cotidiano.
  - Adicionada ressalva de calor (`> 27°C`) na Regra das 3 Peças permitindo acessório marcante (relógio, óculos, cinto, boné) como terceira peça.
  - Desduplicadas as regras de mistura de estampas por escala, monocromático e temperatura de cor entre as seções.

### Fixed
- **Blindagem de Tags, Wishlist, Fallback de Data e Limite de Histórico no Chat da Mia (`/mia` e `/api/mia/chat`):**
  - Blindada a remoção de blocos `[MIA_OUTFITS]` em `src/lib/mia-chat-format.ts` (`extractMiaOutfitsFromResponse`) e `[MIA_WISHLIST]` em `src/app/api/mia/chat/route.ts`, removendo tags malformadas, com erro Zod ou truncadas sem fechamento antes de retornar `cleanText` ao usuário (com `console.error` no servidor).
  - Filtrados em `extractMiaOutfitsFromResponse` os looks sem nenhuma peça válida (`resolvedPieces.length === 0`), retornando `outfits: null` quando nenhum look válido resta.
  - Adicionada proteção contra clique duplo (`savingWishlistKeysRef` + `savingWishlistIds`) e verificação explícita de `{ error }` no insert de `wishlist_items` em `src/app/(dashboard)/mia/page.tsx`.
  - Isolada a pré-chamada `POST /api/mia/extract-date` (e previsão futura condicional) em `try/catch` próprio em `src/app/(dashboard)/mia/page.tsx` com fallback silencioso para o clima atual.
  - Limitado o `history` às últimas 20 mensagens (`MAX_HISTORY_MESSAGES`) em `src/app/(dashboard)/mia/page.tsx` e atualizado `appendSuggestedPieceIdsToHistoryContent` em `src/lib/mia-chat-diversity.ts` para aparar o texto da Mia antes de anexar o sufixo `[Peças já sugeridas nesta resposta: ...]`, preservando os IDs dentro do limite de `4000` chars (`MAX_HISTORY_CHARS`).
  - Removidas as 3 interfaces não utilizadas (`ChatMessage`, `WeatherData`, `AnchorPiece`) em `src/app/api/mia/chat/route.ts`, zerando warnings de ESLint nos arquivos da Mia.
  - Atualizados os testes em `src/lib/mia-chat-format.test.ts` e `src/lib/mia-chat-diversity.test.ts`.
- **Desconto de Créditos do Manequim Fantasma (`deductGhostCredit`) e Alinhamento de `GET /api/pieces`:**
  - Atualizado `POST /api/pieces/ghost-mannequin` (`src/app/api/pieces/ghost-mannequin/route.ts`) para passar `createAdminClient()` (`service_role`) a `deductGhostCredit`, evitando bloqueio `42501` pelo trigger `protect_sensitive_profile_columns` da Migration `0009`.
  - Atualizada `deductGhostCredit` em `src/lib/ghost-credits.ts` para verificar explicitamente `{ error }` no `UPDATE` de `profiles` e lançar erro com log em servidor em caso de falha (sem falhar silenciosamente).
  - Alinhado `GET /api/pieces` (`src/app/api/pieces/route.ts`) para considerar `trial_ends_at` no cálculo de `can_add_more`, retornando `false` quando `plan !== 'pro'` e o trial expirou ou está ausente.
  - Adicionados testes em `src/lib/ghost-credits.test.ts`, `src/app/api/pieces/ghost-mannequin/route.test.ts` e `src/app/api/pieces/route.test.ts`.
- **Alinhamento de Limites do Manequim Fantasma, `ProfilePlanCard` e Checagem de `trial_ends_at`:**
  - Alinhado `PLAN_LIMITS.pro.studio_generate` de `50` para `20` em `src/config/plan-limits.ts` (compatível com `PRO_LIMITS.monthly_ghost_photos = 20`) e adicionada proteção explícita contra divisão por zero (`limit <= 0`) em `getUsagePercent` e `getUsageClass`.
  - Corrigida a exibição da barra de **Manequim Fantasma** em `src/hooks/useProfileData.ts` e `src/components/perfil/ProfilePlanCard.tsx` via `getStudioLimit`, exibindo os tetos reais (`20` no Pro, `3` no Trial ativo e `0` no Free expirado) sem gerar `NaN` ou `Infinity` e preservando a seção de `extra_ghost_credits`.
  - Adicionada validação de `trial_ends_at` em `evaluateGhostCredits` (`src/lib/ghost-credits.ts`), zerando `allowanceRemaining` quando o trial expirou ou está ausente no plano Free (mantendo uso dos `extra_ghost_credits` vitalícios), e em `POST /api/pieces` (`src/app/api/pieces/route.ts`), retornando `403` com `code: 'TRIAL_EXPIRED'` quando o trial expirou no plano Free.
  - Atualizados os testes em `src/lib/plan-limits.test.ts`, `src/lib/ghost-credits.test.ts` e `src/app/api/pieces/route.test.ts`.

### Changed
- **Diversidade de Looks e Anti-Repetição de Peças no Chat da Mia (`/api/mia/chat` e `/mia`):**
  - Extraído o helper puro `src/lib/mia-chat-diversity.ts` (`buildShuffledClosetContext`, `formatClosetPieceLine`, `buildRecentUsageBlock`, `appendSuggestedPieceIdsToHistoryContent`) com embaralhamento Fisher-Yates de categorias e peças a cada requisição e enriquecimento de `color_secondary`, `description` (até 120 chars) e `notes` (até 80 chars).
  - Atualizada a rota `src/app/api/mia/chat/route.ts` para consultar `outfits` (últimos 10) e `outfit_history` (últimos 14 dias, até 15 registros) em paralelo com `pieces` e `profiles`, injetando o bloco anti-repetição e peças mais repetidas recentemente em `contextMessage` (sem duplicar a mensagem atual do usuário).
  - Configurados `export const maxDuration = 60` e `temperature: 0.75` na chamada `anthropic.messages.create`, além de atualização de `getSystemPrompt` para 3–5 peças flexíveis (2–4 para vestido/macacão), arquétipos distintos por look, proibição de reutilizar peças principais entre looks da mesma resposta e entre turnos, e regras contextuais de paleta incentivando peças coloridas/estampadas e pouco usadas.
  - Atualizado `src/app/(dashboard)/mia/page.tsx` para anexar `[Peças já sugeridas nesta resposta: ...]` apenas no `history` enviado à API (sem alterar a UI do usuário).
  - Adicionados testes unitários em `src/lib/mia-chat-diversity.test.ts`.
- **Redesign Editorial da Página de Perfil (`/perfil`):**
  - Atualizados `src/app/perfil.css`, `src/app/(dashboard)/perfil/page.tsx`, `ProfileHeader.tsx`, `ProfilePersonalForm.tsx`, `ProfilePlanCard.tsx`, `ProfileDangerFooter.tsx` e adicionado feedback visual de salvamento (`savedNotice` + `cancelEditing`) em `src/hooks/useProfileData.ts`, preservando 100% dos fluxos existentes (edição inline, `AvatarCrop`, Stripe Checkout/Portal, `StudioCreditsModal` e exclusão LGPD).
  - Aplicado layout centralizado (`max-width: 1040px`) com grid de 2 colunas no desktop e 1 coluna no mobile (`< 768px`), utilizando exclusivamente tokens `--ec-*` sem `box-shadow` pesado e respeitando a tipografia dupla **Édition Claire** (`Cormorant Garamond` 600, acento terracota) e **Dark Edition** (`Inter` 300 uppercase, dourado cirúrgico restrito a badge de plano, barras de progresso e CTA principal).
  - Migradas imagens de avatar e destaques em `ProfileHeader.tsx` para `<Image />` (`next/image`) e navegação interna para `<Link>` (`next/link`), mantendo compatibilidade das classes `.style-chips` / `.style-chip` com `ClosetOnboarding.tsx` e ocultação de itens pausados por `MODEL_PHOTO_ENABLED` e `TRYON_ENABLED`.
- **Redesenho dos Cards de Looks, Peças e Formatação no Chat da Mia (`/mia`):**
  - Criado o componente `src/components/mia/MiaLookCard.tsx` com grid responsivo generoso (1 a 3 colunas no desktop, 2 colunas em telas médias e empilhamento limpo no mobile `375px`/`390px` sem overflow horizontal).
  - Removido o truncamento `+N` que ocultava peças do look: todas as peças agora são exibidas em miniaturas ampliadas com `<Image fill />` (`object-fit: contain`), categoria e nome legíveis, além de link direto `<Link href="/closet/[id]">` para inspecionar cada peça.
  - Adicionado suporte consistente de 1 até 3 looks estruturados em `/api/mia/chat` (prompt, `max_tokens: 3500` e helper `extractMiaOutfitsFromResponse` com validação Zod preservada em `src/lib/ai-schemas.ts`).
  - Adicionada renderização segura em React (sem `dangerouslySetInnerHTML`) para negritos (`**texto**`), subtítulos e separadores (`---`) via `src/lib/mia-chat-format.ts`, além de proteção contra clique duplo no botão **"♡ Salvar no Lookbook"** e estilização exclusiva com variáveis `--ec-*` para **Édition Claire** e **Dark Edition**.
  - Cobertura de testes unitários em Vitest adicionada em `src/lib/mia-chat-format.test.ts`.
- **Ocultação de Virtual Try-On e "Foto com modelo (IA)" na UI (`TRYON_ENABLED = false`, `MODEL_PHOTO_ENABLED = false`):**
  - Adicionada a flag `MODEL_PHOTO_ENABLED = false` em `src/lib/feature-flags.ts` mantendo `TRYON_ENABLED = false`, preservando toda a infraestrutura backend da FASHN.ai (`product-to-model` e `tryon-v1.6`) e as migrations existentes.
  - Ocultado o botão `"Foto com modelo (IA)"` (e seu modal de confirmação) em `src/app/(dashboard)/closet/[id]/page.tsx` e `src/app/(dashboard)/closet/nova-peca/page.tsx` quando `MODEL_PHOTO_ENABLED === false`, promovendo o botão **"Manequim fantasma"** (Photoroom) ao estilo de destaque principal (`.np-studio-btn`) em Édition Claire e Dark Edition.
  - Protegido o endpoint `POST /api/pieces/studio` com retorno `503` (`FEATURE_DISABLED`) enquanto `MODEL_PHOTO_ENABLED === false`, mantendo `/api/pieces/ghost-mannequin` e demais fluxos intactos.
  - Condicionado o item `Virtual Try-On` em `src/components/ui/TrialExpiredModal.tsx` à flag `TRYON_ENABLED` (`src/lib/feature-flags.ts`), garantindo que nenhuma tela ou modal exiba referências visíveis ao Virtual Try-On enquanto a funcionalidade permanecer pausada.
- **Refatoração Modular dos Monólitos do Dashboard (`closet/page.tsx` e `perfil/page.tsx`):**
  - `src/app/(dashboard)/closet/page.tsx` reduzido de 988 para 287 linhas atuando apenas como orquestrador, com extração dos custom hooks `useClosetData`, `useClosetFilters` (com `useMemo` para filtragem, contadores e chips), `useWeatherGeo` e `useClosetWishlist` em `src/hooks/`, e dos subcomponentes `ClosetHeader`, `ClosetGridSection`, `ClosetQuickAddModal` e `ClosetModals` em `src/components/closet/`.
  - `src/app/(dashboard)/perfil/page.tsx` reduzido de 864 para 106 linhas atuando apenas como orquestrador, com extração do custom hook `useProfileData` em `src/hooks/` e dos subcomponentes `ProfileHeader`, `ProfilePersonalForm`, `ProfilePlanCard` e `ProfileDangerFooter` em `src/components/perfil/`.
  - Preservados 100% dos comportamentos, fluxos do Stripe, contratos de API e `className`s para **Édition Claire** e **Dark Edition**, sem introdução de warnings de ESLint (`@next/next/no-img-element`, `react-hooks/set-state-in-effect`, `exhaustive-deps`).
- **Higiene Técnica, Convenções Next.js 16 e Limpeza de Avisos ESLint:**
  - Migrado `src/middleware.ts` para `src/proxy.ts` (`export async function proxy(request: NextRequest)`) seguindo a convenção oficial do Next.js 16, eliminando o aviso de depreciação no build.
  - Renomeado `src/app/api/pieces/route.tsx` para `src/app/api/pieces/route.ts`.
  - Substituídos `setMounted(true)` / `setState` em `useEffect` por `useSyncExternalStore` + inicialização lazy segura (em `ModeToggle.tsx`, `BottomNav.tsx`, `AppNavbar.tsx`, `login/page.tsx`, `cadastro/page.tsx`) e remoção de efeito redundante em `OutfitRack.tsx`, zerando os avisos `react-hooks/set-state-in-effect` sem flash de tema ou hydration mismatch.
  - Migradas todas as tags `<img>` para `<Image />` (`next/image`) com `fill` + `sizes` em containers com `position: relative` e `aspect-ratio` preservado (`StudioScannerOverlay.tsx`, `closet/page.tsx`, `closet/[id]/page.tsx`, `closet/nova-peca/page.tsx`, `mia/page.tsx`, `login/page.tsx`, `cadastro/page.tsx`, `landing/page.tsx`).
  - Substituídos links internos `<a href>` por `<Link href>` (`next/link`) em `(auth)/login`, `(auth)/cadastro`, `(auth)/esqueci-senha` e rodapé de `(dashboard)/perfil`.

### Security
- **Idempotência e Validação de Pagamento no Webhook Stripe (`supabase/migrations/0010_stripe_webhook_events.sql`, `supabase/schema.sql`, `src/app/api/stripe/webhook/route.ts`):**
  - Criada a tabela dedicada `public.stripe_webhook_events` com `stripe_event_id` único, RLS habilitado sem políticas para `anon`/`authenticated` e `REVOKE ALL` para `PUBLIC`, `anon` e `authenticated` (acesso exclusivo via `service_role`).
  - Adicionada validação de `session.payment_status === 'paid'` no evento `checkout.session.completed` antes de creditar `extra_ghost_credits` (sessões não pagas são ignoradas com retorno `200`).
  - Adicionado claim idempotente em `stripe_webhook_events` antes de somar créditos: conflitos `23505` retornam `200 { received: true, duplicate: true }` sem duplicar créditos, e falhas ao atualizar `profiles` removem o claim para permitir reentrega legítima da Stripe antes do retorno `500`.
  - Atualizada a suíte `src/app/api/stripe/webhook/route.test.ts` com 6 testes cobrindo assinatura inválida, fluxo pago, pacote via `addon_photos`, evento duplicado (`23505`), `payment_status !== 'paid'` e rollback do claim em erro.
- **Blindagem de `/api/stripe/checkout` contra manipulação de `priceId` e vazamento de erros:**
  - Adicionado `stripeCheckoutBodySchema` em `src/lib/api-schemas.ts` (`.strict()`, aceitando apenas `package_id` opcional entre os IDs de `ADDON_PACKAGES` ou body vazio para assinatura Pro) e suporte a body vazio com header `application/json` em `parseOptionalRequestBody` (`src/lib/parse-request-body.ts`).
  - Removida a leitura de `priceId`/`price_id` do body em `src/app/api/stripe/checkout/route.ts` (e `/api/stripe/checkout-addon`): o `priceId` agora é resolvido exclusivamente no servidor via `STRIPE_PRICE_ID` (Pro) ou `resolveAddonPriceId(addonPkg.id)` (add-ons), mantendo a validação de formato `price_*`.
  - Removido `console.log` de debug e sanitizada a resposta `500` (removido `details: error.message`, mantendo log apenas no servidor).
  - Atualizada a suíte `src/app/api/stripe/checkout/route.test.ts` com 9 testes cobrindo resolução server-side, rejeição de `priceId`/`price_id` e `package_id` inválido, POST sem body e sanitização de erro 500.
- **Blindagem de Colunas Sensíveis em `public.profiles` (`supabase/migrations/0009_protect_profiles_columns.sql`, `supabase/schema.sql`):**
  - Substituída a política genérica `FOR ALL` em `public.profiles` por políticas explícitas `FOR SELECT` e `FOR UPDATE` (`auth.uid() = id`).
  - Adicionado trigger `BEFORE UPDATE` (`protect_sensitive_profile_columns()`, `SECURITY DEFINER`, `SET search_path = public`, `REVOKE ALL` para `PUBLIC`, `anon`, `authenticated`) bloqueando alterações diretas por usuários autenticados em `id`, `plan`, `extra_ghost_credits`, `trial_ends_at`, `plan_expires_at`, `stripe_customer_id`, `stripe_subscription_id`, `usage_*`, `welcome_email_sent_at` e `trial_reminder_sent_at`, mantendo livres `name`, `height`, `weight`, `style`, `avatar_url`, `closet_tour_completed` e `updated_at`.
  - Atualizadas as RPCs `increment_usage` e `deduct_extra_ghost_credit` com bypass transacional local controlado (`app.bypass_profile_protection`), e migrados os resets/atualizações administrativas em `src/lib/rate-limit.ts` e `src/app/api/stripe/checkout/route.ts` para `createAdminClient()` (`service_role`).
- **Auditoria de Observabilidade (Sentry), CORS no Service Worker e CSP `connect-src` (`next.config.ts`, `public/sw.js`):**
  - Auditados `src/instrumentation.ts`, `src/instrumentation-client.ts`, `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`, `src/sentry.shared.ts`, `src/app/global-error.tsx` e `withSentryConfig` em `next.config.ts`, confirmando inicialização segura via `NEXT_PUBLIC_SENTRY_DSN` (`enabled: Boolean(dsn)`), upload condicional de source maps e ausência de tokens privados no bundle client.
  - Atualizado `public/sw.js` (`mia-outfit-ai-v3`) para ignorar requisições cross-origin (evitando erro de CORS com `credentials: 'include'` ao carregar imagens públicas do Supabase Storage).
  - Completada a diretiva `connect-src` e promovido o header para `Content-Security-Policy` (modo bloqueante) no `next.config.ts`, incluindo origens de Google Fonts, Clima/Geocoding (`open-meteo.com`, `bigdatacloud.net`), Stripe (`checkout.stripe.com`, `hooks.stripe.com`), Google Analytics/Tag Manager (`*.google-analytics.com`, `*.analytics.google.com`, `*.googletagmanager.com`), Sentry (`*.sentry.io`, `*.ingest.sentry.io`) e HMR em desenvolvimento (`ws://localhost:*`, `http://localhost:*`).

### Added
- **Onboarding Rápido ("First-Minute Magic") em `/closet` (`FirstMinuteMagicModal.tsx`, `src/lib/first-minute-onboarding.ts`):**
  - Novo modal de boas-vindas exibido exclusivamente quando o closet está vazio (`pieces.length === 0`), após a conclusão de `ClosetOnboarding` e `ClosetTour` e sem conflito com modais prioritários, com dispensa persistida em `localStorage` (`mia-first-minute-dismissed`).
  - Ação **"Testar com peça de demonstração"** em 1 clique que insere uma peça demo realista (`Blazer Alfaiataria Linho (Peça Demo)`) na tabela `pieces` com imagem estática local (`public/images/demo-piece-blazer.png`) e análise da Mia pré-preenchida, sem chamar APIs externas pagas nem descontar créditos, respeitando o limite de peças do plano e RLS, atualizando o estado local e abrindo o detalhe da peça imediatamente.
  - Ação secundária via `<Link href="/closet/nova-peca">` e opção **"Explorar primeiro"**, estilizadas com variáveis `--ec-*` (Édition Claire e Dark Edition) e responsividade mobile.
  - Extraídas funções puras de elegibilidade, validação de limite e montagem do payload demo em `src/lib/first-minute-onboarding.ts` com testes unitários em `src/lib/first-minute-onboarding.test.ts`.
- **Diário de Looks (`outfit_history`) em `/lookbook` e `/lookbook/[id]`:**
  - Persistência real na tabela `outfit_history` ao clicar em **"Usar hoje"** / **"Usar este look hoje"** na Arara (`OutfitRack.tsx`), no Grid de Cards (`lookbook/page.tsx`) e na página de detalhe (`lookbook/[id]/page.tsx`), gravando `outfit_id`, `worn_at` em data local (`YYYY-MM-DD`) e `occasion` (com seleção de ocasião no detalhe e no diário).
  - Feedback visual imediato (`"✓ Usado hoje"`), badges sutis de uso recente nos últimos 7 dias (`"Usado hoje"` / `"Usado há X dias"`) e remoção segura filtrada por `id` e `user_id`.
  - Novo componente `OutfitWeeklyDiary.tsx` (*"O que vesti nesta semana"*) integrado em `/lookbook`, com navegação semanal (Seg–Dom), miniaturas de peças via `next/image` (`fill`), links para `/lookbook/[id]`, registro rápido em dias vazios e estilização responsiva exclusiva com variáveis `--ec-*` (Édition Claire e Dark Edition).
  - Extraído o hook `src/hooks/useOutfitHistory.ts` e funções puras em `src/lib/outfit-history.ts` cobertas por testes unitários no Vitest (`src/lib/outfit-history.test.ts`).
- **Peças Cadastradas e Créditos Extras no Perfil (`src/app/(dashboard)/perfil/page.tsx`, `src/app/perfil.css`):**
  - Exibição da contagem e barra de progresso de **Peças cadastradas** no card de plano/consumo utilizando `TRIAL_LIMITS.max_pieces` (`X / 20 peças`, com alerta visual a partir de 80% / 100%) para Trial/Free e `PRO_LIMITS.max_pieces` (`X peças (Ilimitado)`) para Pro.
  - Exibição do saldo de **Créditos extras (Manequim)** (`profile.extra_ghost_credits ?? 0`) junto à seção de fotos de estúdio, informando que créditos avulsos não expiram, com CTA discreto para abrir `StudioCreditsModal` (pacotes `+10`, `+25`, `+50`, `+100`) quando o saldo estiver zerado ou baixo.
  - Estilização exclusiva com variáveis `--ec-*` para suporte automático a **Édition Claire** e **Dark Edition**, responsiva em desktop e mobile.

---

## [1.10.0] — 2026-12-09

### Added
- **Identidade Visual Vetorial (`src/components/ui/MiaLogo.tsx`):**
  - Componente React SVG reutilizável com todas as 10 variações (`1a`, `1a-horizontal`, `1a-favicon`, `1b`, `1b-horizontal`, `4a`, `4a-horizontal`, `4b`, `4b-favicon`, `5`) e mapeamento centralizado `MIA_BRAND_DEFAULTS`.
  - Suporte a `theme="auto"` (seguindo `html.mode-dark` via `--ec-*`), `theme="claire"` e `theme="dark"`, além de `withBackground` e `bgRadius`.
- **Fonte `Cormorant Garamond` global (`src/app/layout.tsx`):**
  - Carregada via `next/font/google` (pesos `300`, `400`, `600`, estilos `normal` e `italic`, subsets `latin` e `latin-ext` para o glifo `ı` sem pingo) com variável `--font-cormorant` disponível em todas as rotas.
- **Assets SVG estáticos e Favicons / Ícones PWA:**
  - 8 variações SVG em `public/logos-mia-ai/` e 3 favicons SVG (`favicon-1a.svg`, `favicon-4b.svg`, `favicon.svg`) em `public/favicon/` com suporte automático a `@media (prefers-color-scheme: dark)`.
  - `scripts/generate-favicon.js` reescrito para gerar via `sharp` todos os favicons (`16x16`, `32x32`, `48x48`, `favicon.ico` multi-resolução em `public/favicon/` e `src/app/`) a partir de `4b-favicon` e ícones de App/PWA (`64`–`512px`, `apple-touch-icon.png` `180x180`, e versões dedicadas `favicon-192x192-maskable.png` / `favicon-512x512-maskable.png` com ~15% de margem de segurança) a partir de `4b` dark (`#080808`).

### Changed
- **Integração do `<MiaLogo />` nas telas:**
  - Navbar e Footer da Landing (`src/app/landing/page.tsx`) usando `4a-horizontal`.
  - Navbar do Dashboard (`src/components/layout/AppNavbar.tsx`) usando `4a-horizontal`.
  - Telas de autenticação (`/login`, `/cadastro`, `/esqueci-senha`) usando `4a-horizontal`.
  - Página institucional `/sobre` com emblema `5` fixado em `theme="claire"`.
  - Página `/offline` (PWA) com emblema `5` e paleta adaptativa `--ec-*`.
- **Metadados & Manifesto PWA (`src/app/layout.tsx`, `public/manifest.json`):**
  - `metadata.icons` atualizado com `/favicon/favicon.svg`, fallbacks PNG (`32x32`, `16x16`, `48x48`), `favicon.ico` e `apple-touch-icon.png`.
  - `public/manifest.json` atualizado com ícones `maskable` dedicados.

---

## [1.9.0] — 2026-11-08

### Added
- **Header e Barra de Contexto de Alta Fidelidade (`AppNavbar.tsx`, `src/app/closet.css`):**
  - Alinhamento visual 100% idêntico ao `prototipo.html`.
  - `AppNavbar`: logo editorial `Mia` + `Outfit AI`, abas de navegação desktop ("Meu Closet", "Lookbook Arara"), seletor de tema em pílula ("Édition Claire" / "Dark Edition") e botão de ação `+ Nova Peça`.
  - Barra de Contexto (`.context-bar`): título com chip contador de peças, pílula de clima rotativa simulando cenários reais com clique para alternar, seletor de visualização ("Armário Tátil" / "Visão Grid"), atalhos inteligentes com IA (`✦` Sugerir peças, `♡` Minha Wishlist) e botão para abrir o Drawer de Filtros com contador de filtros ativos.
  - Barra de Busca e Chips (`.filter-chips-bar`): input de busca arredondado e chips com contadores em tempo real para categorias ("Todas", "Blusas & Casacos", "Calças & Saias", "Calçados", "Bolsas & Acessórios" e "📌 Peças Âncora").
- **Unificação Estética do Guarda-Roupa Interativo — Opção A (`InteractiveWardrobe.tsx`):**
  - Calceiro Tátil para calças, bermudas e saias com varão de latão e cabides suspensos com silhuetas vetoriais idênticas ao cabideiro superior.
  - Sapateira em deck/vitrine horizontal de boutique com prateleira iluminada por LED dourado e silhuetas destacadas de calçados (sem caixas fechadas de gaveta).
  - Prateleira Vitrine para bolsas e acessórios com deck de vidro e iluminação suave sobressalente.

### Fixed
- **Responsividade Mobile em Telas Pequenas ($\le 640px$ e $\le 480px$):**
  - Escalonamento proporcional de cabides (82px) e itens de vitrine (80px), ajustando alturas mínimas para caber com fluidez em dispositivos de 360px a 414px.
  - Alternador de modo (`ModeToggle.tsx`) com rótulos compactos "Claire" / "Dark" no mobile e botão circular `+` para nova peça em $\le 480px$.
- **Eliminação de Tarja Preta e Vazamento Horizontal:**
  - `html` e `body` agora utilizam `background-color: var(--ec-bg-primary)` dinâmico (eliminando a exibição do `#080808` fixo em modo claro durante gestos de arrasto).
  - Aplicação de `overflow-x: clip;` e `overscroll-behavior-x: none;` na raiz e contêineres do dashboard.
  - Aplicação de `overscroll-behavior-x: contain;` e `-webkit-overflow-scrolling: touch` em todos os carrosséis horizontais (`.hangers-rack`, `.boutique-deck`, `.category-chips`, `.context-right`), impedindo o encadeamento de rolagem (*scroll chaining*) para o documento pai.
  - Substituição de `100vw` por `100%` com `min-width: 0` nos componentes de navegação e filtros.

---

## [1.8.0] — 2026-11-08

### Added
- **Armário Interativo Arquitetônico (`InteractiveWardrobe.tsx`):**
  - Armário nórdico de luxo com corte transversal vetorial e 4 seções ordenadas: 1º Cabideiro Principal (blusas/camisas/casacos), 2º Gaveteiro Canelado (calças/shorts/saias), 3º Sapateira iluminada e 4º Prateleira de Acessórios & Bolsas.
  - Hotspots interativos com contadores de peças reais e badges com animação pulsante.
  - Bandeja rápida de inspeção/drawer de categoria (`compartment-focus-panel`) para listar peças da seção ativa e atalho de cadastro.
  - Modal dividido de detalhes da peça (`.wardrobe-modal-overlay`): galeria interativa integrada a `sortPiecePhotos`, troca de fotos com miniaturas clicáveis, badges de foto de Capa e Estúdio IA (`✦`), especificações (marca, cor primária/secundária, fit, estação), tags de estilo, caixa de análise de visão da Mia e CTAs funcionais (Peça Âncora, Gerar Look e Foto Estúdio IA).
- **Arara de Outfits no Lookbook (`OutfitRack.tsx`):**
  - Arara metálica boutique com cabides suspensos animados suavemente via `framer-motion`.
  - Scroll horizontal com silhuetas das peças reais do look.
  - Card detalhado do outfit selecionado: análise técnica "Por que funciona" da Mia AI, tags de ocasião e lista completa de peças.
- **Toggles de Visão com Persistência em `localStorage`:**
  - Header de `/closet`: toggle `[ 🚪 Armário | ⊞ Grid ]` (`mia-closet-view-mode`).
  - Header de `/lookbook`: toggle `[ 🧥 Arara | ⊞ Cards ]` (`mia-lookbook-view-mode`).

### Fixed
- **Isolamento de CSS em Modais:** criação da classe `.wardrobe-modal-overlay` com `z-index: 1000`, `opacity: 1 !important` e validação de `e.target === e.currentTarget`, prevenindo colisão com regras globais de `.modal-overlay` em `closet.css` que fechavam o modal precocemente.
- Isolamento de clique com `e.stopPropagation()` em todos os cards do armário e gaveteiro.

---

## [Unreleased]

### Added
- **Filtros Avançados no Chat da Mia (`/mia`, `/api/mia/chat` e `/api/weather`):**
  - Criado o seletor rápido de peças âncora direto no `/mia` (`src/components/mia/MiaAnchorPickerModal.tsx`), reaproveitando o Supabase client da página para listar peças do closet com busca por nome/cor/marca, filtro por grupos e categorias (`CATEGORY_GROUPS` de `src/config/piece-options.ts`), miniaturas com `<Image />` (`next/image`), reutilização obrigatória de `src/lib/anchor-pieces.ts` (máximo 2 peças, substituição na mesma categoria e aviso de limite na 3ª categoria) e sincronização imediata com a barra acima do campo de texto.
  - Adicionada barra compacta de filtros rápidos de ocasião (`Trabalho`, `Casual`, `Date / Noite`, `Evento`) combinável com as peças âncora ativas, indicação explícita na ação rápida (`🌤 Outfit de hoje (com 1 âncora)` / `(com 2 âncoras)` ou `🌤 Look {Ocasião}`), suporte opcional a `occasion` em `miaChatBodySchema` e `/api/mia/chat`, e **isolamento inteligente** omitindo `anchorPieces` e `occasion` ao acionar `🛍️ O que comprar?` ou `💡 Dica de moda` sem apagar a seleção do usuário.
  - Criado o ajuste manual de cidade e clima (`src/components/mia/MiaWeatherModal.tsx`) ao clicar no badge de clima no cabeçalho de `/mia` (inclusive quando o GPS está negado), permitindo buscar previsão por cidade via geocodificação leve no `GET /api/weather` (Open-Meteo Geocoding API com retorno `404 CITY_NOT_FOUND` seguro quando não encontrada) ou definir manualmente temperatura em °C, condição (`Ensolarado`, `Nublado`, `Chuva`, `Frio`, `Fresco / Vento`) e destino, com persistência de sessão (`sessionStorage`) e botão para restaurar o clima local (GPS / automático).
  - Estilização exclusiva com variáveis `--ec-*` em `src/app/mia.css` para **Édition Claire** e **Dark Edition**, responsiva em desktop e mobile (`375px` / `390px`) sem `overflow-x`.
  - Adicionado módulo de helpers puros `src/lib/mia-filters.ts` e suíte `src/lib/mia-filters.test.ts`, além de novos casos em `src/app/api/weather/route.test.ts`, `src/lib/api-schemas.test.ts` e `src/app/api/mia/chat/route.test.ts` (**27 suítes / 222 testes**).

- **Suporte a até 2 Peças Âncora Simultâneas (Closet + `/mia` + `/api/mia/chat`):**
  - Criado o helper compartilhado `src/lib/anchor-pieces.ts` gerenciando a chave `anchor_pieces` no `sessionStorage` (máximo 2 itens com `{ id, name, category, color, brand, photo_url }`), migração automática da chave legada `anchor_piece`, remoção ao clicar novamente, substituição automática para mesma categoria/grupo (evitando 2 calçados, 2 partes de baixo ou 2 peças únicas) e retorno `limit_reached` ao tentar adicionar uma 3ª peça de categoria diferente.
  - Atualizados `src/hooks/useClosetData.ts`, `src/hooks/useClosetFilters.ts`, `src/app/(dashboard)/closet/page.tsx`, `src/components/closet/ClosetGridSection.tsx`, `src/components/closet/InteractiveWardrobe.tsx` e `src/app/(dashboard)/closet/[id]/page.tsx` para refletir até 2 peças âncora nos badges, contagem do chip `📌 Peças Âncora (N)`, avisos discretos de limite/substituição e inclusão garantida no CTA **"Gerar Look com Esta Peça"**.
  - Atualizados `src/app/(dashboard)/mia/page.tsx` e `src/app/mia.css` para carregar e completar até 2 peças âncora via Supabase e exibi-las em chips compactos logo acima do campo de texto (miniatura, nome, botão `×` individual e botão **"Limpar"** quando houver 2 ativas), usando exclusivamente variáveis `--ec-*` em Édition Claire e Dark Edition sem `overflow-x` no mobile.
  - Atualizados `miaChatBodySchema` em `src/lib/api-schemas.ts` (aceitando `anchorPieces` com máximo de 2 itens e convertendo `anchorPiece` legado como fallback) e `src/app/api/mia/chat/route.ts` (validando e enriquecendo ambas as peças contra o closet do usuário, ignorando IDs alheios e orientando a Mia a combinar as 2 peças nos looks sugeridos com aviso natural de eventual conflito climático).
  - Adicionados testes unitários em `src/lib/anchor-pieces.test.ts` e atualizados `src/lib/api-schemas.test.ts` e `src/app/api/mia/chat/route.test.ts` (**26 suítes / 210 testes**).

### Changed
- **Navegação Unificada na `AppNavbar` e Remoção da `BottomNav`:**
  - Removida a barra inferior (`src/components/layout/BottomNav.tsx`), seu uso em `src/app/(dashboard)/layout.tsx` e os estilos/variáveis legados (`--bottom-nav-height`, `.bottom-nav`, `.nav-item`, `.nav-label`, `.nav-mia-icon`, `.bottom-nav-item`) em `src/app/dashboard.css`.
  - Expandida a `AppNavbar` (`src/components/layout/AppNavbar.tsx` + `src/components/layout/app-navbar.css`) para concentrar as 4 rotas principais (**Meu Closet** `/closet`, **Lookbook Arara** `/lookbook`, **Mia** `/mia` e **Perfil** `/perfil`) com `aria-current="page"`, destaque de rota ativa e layout responsivo em 2 linhas no mobile/tablet (`<= 900px`) com rótulos compactos (`Closet`, `Lookbook`, `Mia`, `Perfil`) sem `overflow-x` horizontal.
  - Ajustada a altura de `.mia-page` em `src/app/mia.css` para usar `var(--app-navbar-height)` e adicionado `env(safe-area-inset-bottom)` ao `.mia-input-wrap` no mobile.

### Added
- **Suítes de Testes de Rota para Endpoints Críticos da API (`route.test.ts`):**
  - `src/app/api/mia/chat/route.test.ts` (7 testes): autenticação (`401`), bloqueios de rate limit (`403 TRIAL_EXPIRED` e `429 RATE_LIMITED`) sem chamar Anthropic, validação Zod (`miaChatBodySchema`), consulta paralela no Supabase (`pieces`, `profiles`, `outfit_history`, `outfits`), extração de `[MIA_OUTFITS]` e `[MIA_WISHLIST]` sem vazar tags brutas, enriquecimento/validação de `anchorPiece`, chamada a `incrementUsage` apenas após sucesso e tratamento `500` genérico em erro da Anthropic.
  - `src/app/api/pieces/analyze/route.test.ts` (9 testes): autenticação (`401`), bloqueios `403`/`429` antes de moderação e Anthropic, validação `piecesAnalyzeBodySchema`, bloqueio/indisponibilidade em `moderatePhotoBase64` (`422` e `503`), resposta estruturada via `pieceAnalysisSchema` com fallback `null` para enums inválidos, e garantia de não incrementar uso em falhas ou JSON inválido da Anthropic.
  - `src/app/api/stripe/portal/route.test.ts` (5 testes): autenticação (`401`), erro `400` quando `stripe_customer_id` ou perfil está ausente, criação da sessão do Billing Portal na Stripe com `customer` e `return_url` corretos, e erro `500` genérico sem expor detalhes sensíveis.
  - `src/app/api/cron/trial-reminder/route.test.ts` (6 testes): validação do token `Bearer ${CRON_SECRET}` (`401`), retorno zerado sem usuários elegíveis, busca filtrada de perfis elegíveis (`plan = 'free'`, janela de trial e `trial_reminder_sent_at` nulo), claim atômico com envio via Resend, proteção contra concorrência e reversão de `trial_reminder_sent_at` em falha de envio sem reenvio.
  - Atualizado `CONTEXT.md` com a nova contagem (**25 suítes / 199 testes**).

### Changed
- **Higiene ESLint (0 warnings) e Sincronização de `CONTEXT.md`:**
  - Configurada `Cormorant_Garamond` via `next/font/google` (`--font-cormorant`) em `src/app/layout.tsx` e removida a tag `<link>` redundante no `<head>` (`@next/next/no-page-custom-font`).
  - Estabilizado `createClient()` com `useMemo` e ajustadas as dependências de `useEffect` em `src/app/(dashboard)/closet/nova-peca/page.tsx`, `src/app/auth/reset-password/page.tsx` e `src/app/page.tsx` (`react-hooks/exhaustive-deps`).
  - Removido o import não utilizado `GET` em `src/app/api/pieces/ghost-mannequin/route.test.ts` e utilizada a prop `currentCount` no badge de `src/components/closet/PieceLimitModal.tsx` (`@typescript-eslint/no-unused-vars`).
  - Atualizado `CONTEXT.md` com a contagem atual de testes (172 testes / 21 suítes), status ativo das migrations `0009` e `0010` em produção, configuração do webhook Stripe e entregas recentes (`005bb05`, `537c254`, `a54e665`).

### Fixed
- **Blindagem de Tags, Wishlist, Fallback de Data e Limite de Histórico no Chat da Mia (`/mia` e `/api/mia/chat`):**
  - Blindada a remoção de blocos `[MIA_OUTFITS]` em `src/lib/mia-chat-format.ts` (`extractMiaOutfitsFromResponse`) e `[MIA_WISHLIST]` em `src/app/api/mia/chat/route.ts`, removendo tags malformadas, com erro Zod ou truncadas sem fechamento antes de retornar `cleanText` ao usuário (com `console.error` no servidor).
  - Filtrados em `extractMiaOutfitsFromResponse` os looks sem nenhuma peça válida (`resolvedPieces.length === 0`), retornando `outfits: null` quando nenhum look válido resta.
  - Adicionada proteção contra clique duplo (`savingWishlistKeysRef` + `savingWishlistIds`) e verificação explícita de `{ error }` no insert de `wishlist_items` em `src/app/(dashboard)/mia/page.tsx`.
  - Isolada a pré-chamada `POST /api/mia/extract-date` (e previsão futura condicional) em `try/catch` próprio em `src/app/(dashboard)/mia/page.tsx` com fallback silencioso para o clima atual.
  - Limitado o `history` às últimas 20 mensagens (`MAX_HISTORY_MESSAGES`) em `src/app/(dashboard)/mia/page.tsx` e atualizado `appendSuggestedPieceIdsToHistoryContent` em `src/lib/mia-chat-diversity.ts` para aparar o texto da Mia antes de anexar o sufixo `[Peças já sugeridas nesta resposta: ...]`, preservando os IDs dentro do limite de `4000` chars (`MAX_HISTORY_CHARS`).
  - Removidas as 3 interfaces não utilizadas (`ChatMessage`, `WeatherData`, `AnchorPiece`) em `src/app/api/mia/chat/route.ts`, zerando warnings de ESLint nos arquivos da Mia.
  - Atualizados os testes em `src/lib/mia-chat-format.test.ts` e `src/lib/mia-chat-diversity.test.ts`.
- **Desconto de Créditos do Manequim Fantasma (`deductGhostCredit`) e Alinhamento de `GET /api/pieces`:**
  - Atualizado `POST /api/pieces/ghost-mannequin` (`src/app/api/pieces/ghost-mannequin/route.ts`) para passar `createAdminClient()` (`service_role`) a `deductGhostCredit`, evitando bloqueio `42501` pelo trigger `protect_sensitive_profile_columns` da Migration `0009`.
  - Atualizada `deductGhostCredit` em `src/lib/ghost-credits.ts` para verificar explicitamente `{ error }` no `UPDATE` de `profiles` e lançar erro com log em servidor em caso de falha (sem falhar silenciosamente).
  - Alinhado `GET /api/pieces` (`src/app/api/pieces/route.ts`) para considerar `trial_ends_at` no cálculo de `can_add_more`, retornando `false` quando `plan !== 'pro'` e o trial expirou ou está ausente.
  - Adicionados testes em `src/lib/ghost-credits.test.ts`, `src/app/api/pieces/ghost-mannequin/route.test.ts` e `src/app/api/pieces/route.test.ts`.
- **Alinhamento de Limites do Manequim Fantasma, `ProfilePlanCard` e Checagem de `trial_ends_at`:**
  - Alinhado `PLAN_LIMITS.pro.studio_generate` de `50` para `20` em `src/config/plan-limits.ts` (compatível com `PRO_LIMITS.monthly_ghost_photos = 20`) e adicionada proteção explícita contra divisão por zero (`limit <= 0`) em `getUsagePercent` e `getUsageClass`.
  - Corrigida a exibição da barra de **Manequim Fantasma** em `src/hooks/useProfileData.ts` e `src/components/perfil/ProfilePlanCard.tsx` via `getStudioLimit`, exibindo os tetos reais (`20` no Pro, `3` no Trial ativo e `0` no Free expirado) sem gerar `NaN` ou `Infinity` e preservando a seção de `extra_ghost_credits`.
  - Adicionada validação de `trial_ends_at` em `evaluateGhostCredits` (`src/lib/ghost-credits.ts`), zerando `allowanceRemaining` quando o trial expirou ou está ausente no plano Free (mantendo uso dos `extra_ghost_credits` vitalícios), e em `POST /api/pieces` (`src/app/api/pieces/route.ts`), retornando `403` com `code: 'TRIAL_EXPIRED'` quando o trial expirou no plano Free.
  - Atualizados os testes em `src/lib/plan-limits.test.ts`, `src/lib/ghost-credits.test.ts` e `src/app/api/pieces/route.test.ts`.

### Changed
- **Diversidade de Looks e Anti-Repetição de Peças no Chat da Mia (`/api/mia/chat` e `/mia`):**
  - Extraído o helper puro `src/lib/mia-chat-diversity.ts` (`buildShuffledClosetContext`, `formatClosetPieceLine`, `buildRecentUsageBlock`, `appendSuggestedPieceIdsToHistoryContent`) com embaralhamento Fisher-Yates de categorias e peças a cada requisição e enriquecimento de `color_secondary`, `description` (até 120 chars) e `notes` (até 80 chars).
  - Atualizada a rota `src/app/api/mia/chat/route.ts` para consultar `outfits` (últimos 10) e `outfit_history` (últimos 14 dias, até 15 registros) em paralelo com `pieces` e `profiles`, injetando o bloco anti-repetição e peças mais repetidas recentemente em `contextMessage` (sem duplicar a mensagem atual do usuário).
  - Configurados `export const maxDuration = 60` e `temperature: 0.75` na chamada `anthropic.messages.create`, além de atualização de `getSystemPrompt` para 3–5 peças flexíveis (2–4 para vestido/macacão), arquétipos distintos por look, proibição de reutilizar peças principais entre looks da mesma resposta e entre turnos, e regras contextuais de paleta incentivando peças coloridas/estampadas e pouco usadas.
  - Atualizado `src/app/(dashboard)/mia/page.tsx` para anexar `[Peças já sugeridas nesta resposta: ...]` apenas no `history` enviado à API (sem alterar a UI do usuário).
  - Adicionados testes unitários em `src/lib/mia-chat-diversity.test.ts`.
- **Redesign Editorial da Página de Perfil (`/perfil`):**
  - Atualizados `src/app/perfil.css`, `src/app/(dashboard)/perfil/page.tsx`, `ProfileHeader.tsx`, `ProfilePersonalForm.tsx`, `ProfilePlanCard.tsx`, `ProfileDangerFooter.tsx` e adicionado feedback visual de salvamento (`savedNotice` + `cancelEditing`) em `src/hooks/useProfileData.ts`, preservando 100% dos fluxos existentes (edição inline, `AvatarCrop`, Stripe Checkout/Portal, `StudioCreditsModal` e exclusão LGPD).
  - Aplicado layout centralizado (`max-width: 1040px`) com grid de 2 colunas no desktop e 1 coluna no mobile (`< 768px`), utilizando exclusivamente tokens `--ec-*` sem `box-shadow` pesado e respeitando a tipografia dupla **Édition Claire** (`Cormorant Garamond` 600, acento terracota) e **Dark Edition** (`Inter` 300 uppercase, dourado cirúrgico restrito a badge de plano, barras de progresso e CTA principal).
  - Migradas imagens de avatar e destaques em `ProfileHeader.tsx` para `<Image />` (`next/image`) e navegação interna para `<Link>` (`next/link`), mantendo compatibilidade das classes `.style-chips` / `.style-chip` com `ClosetOnboarding.tsx` e ocultação de itens pausados por `MODEL_PHOTO_ENABLED` e `TRYON_ENABLED`.
- **Redesenho dos Cards de Looks, Peças e Formatação no Chat da Mia (`/mia`):**
  - Criado o componente `src/components/mia/MiaLookCard.tsx` com grid responsivo generoso (1 a 3 colunas no desktop, 2 colunas em telas médias e empilhamento limpo no mobile `375px`/`390px` sem overflow horizontal).
  - Removido o truncamento `+N` que ocultava peças do look: todas as peças agora são exibidas em miniaturas ampliadas com `<Image fill />` (`object-fit: contain`), categoria e nome legíveis, além de link direto `<Link href="/closet/[id]">` para inspecionar cada peça.
  - Adicionado suporte consistente de 1 até 3 looks estruturados em `/api/mia/chat` (prompt, `max_tokens: 3500` e helper `extractMiaOutfitsFromResponse` com validação Zod preservada em `src/lib/ai-schemas.ts`).
  - Adicionada renderização segura em React (sem `dangerouslySetInnerHTML`) para negritos (`**texto**`), subtítulos e separadores (`---`) via `src/lib/mia-chat-format.ts`, além de proteção contra clique duplo no botão **"♡ Salvar no Lookbook"** e estilização exclusiva com variáveis `--ec-*` para **Édition Claire** e **Dark Edition**.
  - Cobertura de testes unitários em Vitest adicionada em `src/lib/mia-chat-format.test.ts`.
- **Ocultação de Virtual Try-On e "Foto com modelo (IA)" na UI (`TRYON_ENABLED = false`, `MODEL_PHOTO_ENABLED = false`):**
  - Adicionada a flag `MODEL_PHOTO_ENABLED = false` em `src/lib/feature-flags.ts` mantendo `TRYON_ENABLED = false`, preservando toda a infraestrutura backend da FASHN.ai (`product-to-model` e `tryon-v1.6`) e as migrations existentes.
  - Ocultado o botão `"Foto com modelo (IA)"` (e seu modal de confirmação) em `src/app/(dashboard)/closet/[id]/page.tsx` e `src/app/(dashboard)/closet/nova-peca/page.tsx` quando `MODEL_PHOTO_ENABLED === false`, promovendo o botão **"Manequim fantasma"** (Photoroom) ao estilo de destaque principal (`.np-studio-btn`) em Édition Claire e Dark Edition.
  - Protegido o endpoint `POST /api/pieces/studio` com retorno `503` (`FEATURE_DISABLED`) enquanto `MODEL_PHOTO_ENABLED === false`, mantendo `/api/pieces/ghost-mannequin` e demais fluxos intactos.
  - Condicionado o item `Virtual Try-On` em `src/components/ui/TrialExpiredModal.tsx` à flag `TRYON_ENABLED` (`src/lib/feature-flags.ts`), garantindo que nenhuma tela ou modal exiba referências visíveis ao Virtual Try-On enquanto a funcionalidade permanecer pausada.
- **Refatoração Modular dos Monólitos do Dashboard (`closet/page.tsx` e `perfil/page.tsx`):**
  - `src/app/(dashboard)/closet/page.tsx` reduzido de 988 para 287 linhas atuando apenas como orquestrador, com extração dos custom hooks `useClosetData`, `useClosetFilters` (com `useMemo` para filtragem, contadores e chips), `useWeatherGeo` e `useClosetWishlist` em `src/hooks/`, e dos subcomponentes `ClosetHeader`, `ClosetGridSection`, `ClosetQuickAddModal` e `ClosetModals` em `src/components/closet/`.
  - `src/app/(dashboard)/perfil/page.tsx` reduzido de 864 para 106 linhas atuando apenas como orquestrador, com extração do custom hook `useProfileData` em `src/hooks/` e dos subcomponentes `ProfileHeader`, `ProfilePersonalForm`, `ProfilePlanCard` e `ProfileDangerFooter` em `src/components/perfil/`.
  - Preservados 100% dos comportamentos, fluxos do Stripe, contratos de API e `className`s para **Édition Claire** e **Dark Edition**, sem introdução de warnings de ESLint (`@next/next/no-img-element`, `react-hooks/set-state-in-effect`, `exhaustive-deps`).
- **Higiene Técnica, Convenções Next.js 16 e Limpeza de Avisos ESLint:**
  - Migrado `src/middleware.ts` para `src/proxy.ts` (`export async function proxy(request: NextRequest)`) seguindo a convenção oficial do Next.js 16, eliminando o aviso de depreciação no build.
  - Renomeado `src/app/api/pieces/route.tsx` para `src/app/api/pieces/route.ts`.
  - Substituídos `setMounted(true)` / `setState` em `useEffect` por `useSyncExternalStore` + inicialização lazy segura (em `ModeToggle.tsx`, `BottomNav.tsx`, `AppNavbar.tsx`, `login/page.tsx`, `cadastro/page.tsx`) e remoção de efeito redundante em `OutfitRack.tsx`, zerando os avisos `react-hooks/set-state-in-effect` sem flash de tema ou hydration mismatch.
  - Migradas todas as tags `<img>` para `<Image />` (`next/image`) com `fill` + `sizes` em containers com `position: relative` e `aspect-ratio` preservado (`StudioScannerOverlay.tsx`, `closet/page.tsx`, `closet/[id]/page.tsx`, `closet/nova-peca/page.tsx`, `mia/page.tsx`, `login/page.tsx`, `cadastro/page.tsx`, `landing/page.tsx`).
  - Substituídos links internos `<a href>` por `<Link href>` (`next/link`) em `(auth)/login`, `(auth)/cadastro`, `(auth)/esqueci-senha` e rodapé de `(dashboard)/perfil`.

### Security
- Upload de imagens moderado pelo servidor: `POST /api/storage/upload` valida o tipo real (magic bytes), re-encoda para JPEG com `sharp` (remove EXIF/GPS), modera a imagem final (fail-closed) e grava com service role em caminho definido pelo servidor. Peças, avatar e entradas de estúdio/manequim deixam de escrever direto no Storage
- `studio`, `ghost-mannequin` e `describe` só aceitam URLs da pasta do próprio usuário (`lib/storage-url.ts`); `pieces/analyze` modera no servidor antes de chamar o Claude
- Migration 0007: remove INSERT/UPDATE do cliente no Storage e a listagem cruzada do bucket `pieces`; limite de 5 MB e MIME jpeg/png/webp nos buckets
- `scripts/audit-storage-moderation.mjs`: auditoria única das imagens existentes

### Changed
- Saída da IA validada com Zod (`lib/ai-schemas.ts`) em outfit/generate, wishlist/generate, pieces/analyze, mia/extract-date e mia/chat: resposta malformada vira erro tratado (sem consumir cota) em vez de quebrar a tela; `piece_ids` ausente não derruba mais o `.includes`
- Limites no chat da Mia: `message` até 2000 caracteres (também no textarea) e `history` aparado para as últimas 20 mensagens de até 4000 caracteres (`lib/api-schemas.ts`), contra abuso de tokens

### Fixed
- Boas-vindas agora também disparam no layout do dashboard: o `signUp` não define `emailRedirectTo`, então a confirmação por e-mail nem sempre passava pelo `auth/callback` e o e-mail não saía (`lib/welcome-email.ts`)

### Changed
- Virtual Try-On pausado: `/api/tryon` e `/api/tryon/status` retornam 503 (`FEATURE_DISABLED`) enquanto `TRYON_ENABLED` for `false` (`lib/feature-flags.ts`). Código mantido para retomada futura

### Added
- E-mails transacionais via Resend (`lib/email.ts`, fetch, sem dependência nova): boas-vindas, trial acabando (cron diário `/api/cron/trial-reminder`, 3 dias antes) e falha de cobrança (webhook do Stripe). Envio único garantido por `profiles.welcome_email_sent_at` e `trial_reminder_sent_at` (migration 0006) + Idempotency-Key
- `vercel.json` com o primeiro cron do projeto; `RESEND_API_KEY` e `CRON_SECRET` em `.env.example`
- Apagar conta (LGPD): `DELETE /api/account` e botão "Apagar minha conta" em Perfil. Cancela a assinatura no Stripe, remove fotos do Storage e apaga o usuário no Auth (cascade limpa o banco)
- `lib/supabase/admin.ts` (cliente service role compartilhado com o webhook do Stripe)

### Changed
- Política de privacidade: exclusão de dados agora é feita direto em Perfil

### Planned
- Redesign do Lookbook
- Redesign do Chat Mia
- Histórico de outfits usados com UI (`outfit_history`)
- Notificações push
- Publicação na Play Store via TWA/Capacitor

---

## [1.2.0] — 2026-05-23

### Added
- Foto de estúdio com Remove.bg — remoção de fundo com fidelidade 100% ao produto original
- Análise multi-foto via Mia: nova rota `/api/pieces/describe` envia até 3 fotos para `claude-sonnet-4-6` e retorna descrição técnica visual em inglês
- Galeria de múltiplas fotos (até 6) na página Nova Peça com seleção de capa
- Campos `color_secondary`, `description` e `notes` nas peças (com migration SQL)
- Análise automática ao selecionar foto — sem botão manual, Mia preenche os campos instantaneamente
- Modal de confirmação centralizado para foto de estúdio (saiu do bottom sheet)
- Modal de loading com spinner dourado durante geração de foto de estúdio
- Dica de foto no modal de confirmação ("apoie a peça em superfície lisa...")
- Rate limiting para rota `/api/pieces/studio` (`studio_generate`: 10/mês free, 999/mês pro)
- SSRF protection na rota de estúdio — validação de hostname contra Supabase antes de fetch
- Histórico de implementações comentado no código do estúdio (gpt-image-1 → Photoroom → Fal.ai → Remove.bg)
- `.env.example` com todas as variáveis de ambiente documentadas
- `DECISOES.md` com registro de decisões técnicas (ADR)
- `CHANGELOG.md` (este arquivo)
- `SECURITY.md` com políticas de segurança e reporte de vulnerabilidades

### Fixed
- Hydration mismatch no estado de colunas do closet (`useState` inicializado com valor fixo + `useEffect` para leitura do `localStorage`)
- CSS inline migrado para classes em 6 arquivos (`login`, `cadastro`, `closet`, `lookbook`, `mia`, `perfil`)
- Logs de debug removidos de produção (3 logs em `describe/route.ts`, 1 log de chave API em `tryon/route.ts`)
- Tipos `any` substituídos por interfaces tipadas em `closet/page.tsx`, `perfil/page.tsx`, `mia/chat/route.ts` e `stripe/webhook/route.ts`
- Texto do modal de estúdio atualizado para refletir o novo comportamento (Remove.bg em vez de gpt-image-1)

### Security
- Validação de URLs contra domínio do Supabase antes de qualquer `fetch()` na rota `/api/pieces/studio`
- Rate limiting adicionado em `/api/pieces/studio`

---

## [1.1.0] — 2026-05-22

### Added
- Sistema de trial de 15 dias — coluna `trial_ends_at` no banco, lógica no rate limit, banner no perfil com dias restantes
- Virtual Try-On com FASHN.ai — seleção múltipla e sequencial de peças, polling com limite de 30 tentativas, badge numérico de ordem de aplicação
- Foto de estúdio com `gpt-image-1` (substituído por Remove.bg em 1.2.0): 3 ângulos em paralelo, rate limiting, SSRF protection
- Redesign completo do Dashboard: nova paleta claro/escuro (`--dash-*` CSS vars), Bottom Nav dinâmico, DashboardTopBanner
- Redesign do Closet: grid 1–5 colunas, drawer de filtros dinâmico, chips de grupo (Roupas / Calçados / Acessórios), peça âncora
- Persistência de colunas do grid via `localStorage`
- Página Nova Peça (`/closet/nova-peca`) criada com upload, análise Mia automática, galeria, compressão
- Redesign das páginas de Auth com toggle claro/escuro e fundo DALL-E
- Redesign da Landing page com ilustrações aquarela, ticker animado, IntersectionObserver
- Página `/sobre` com história e missão do produto
- FAQ com accordion, 4 categorias, 12 perguntas

### Fixed
- Contador de Outfits no closet era `0` hardcoded — agora query real na tabela `outfits`
- Contadores compartilhados entre `mia_chat` e `outfit_generate` — colunas separadas
- Bug de closure em `handleGenerate` com `previousOutfits` e `usedPieceIds`

### Security
- Webhook Stripe valida assinatura HMAC antes de processar qualquer evento
- `SUPABASE_SERVICE_ROLE_KEY` usada apenas no webhook (server-side only)

---

## [1.0.0] — 2026-05-01

### Added
- Auth completo: email/senha + Google OAuth, recuperação de senha, confirmação de e-mail
- Closet: CRUD completo de peças com foto, compressão automática, upload para Supabase Storage
- Análise automática de peças com visão computacional (`/api/pieces/analyze`)
- Lookbook: outfits salvos com filtros por período (dia/noite) e ocasião, modal de detalhe, exclusão
- Chat Mia com personalidade carioca, quick actions, cards de outfit inline, typing indicator, peça âncora, suporte a data futura
- Wishlist com sugestões de IA: prioridade alta/média/baixa, salvar, marcar como comprado, pré-preencher Nova Peça
- Geração de outfits com clima via Open-Meteo + Anthropic, bloqueio de peças já usadas entre gerações
- Perfil completo: avatar crop circular (400×400 JPEG), edição de nome/altura/peso/estilo, banner de plano
- Stripe: checkout, webhook com validação HMAC, portal de gerenciamento de assinatura
- Rate limiting por plano em todas as rotas de IA
- PWA: service worker network-first, página offline, manifest completo, botão de instalação Android e instrução iOS
- Google Analytics (G-BE79RBHKKT)
- Páginas legais: Termos de Uso, Política de Privacidade
- Tour guiado do closet (exibido uma vez após onboarding)
- Onboarding modal de perfil dentro do closet
- Deploy em produção: [miaoutfitai.com.br](https://miaoutfitai.com.br)

### Security
- RLS ativo em todas as tabelas do Supabase
- Autenticação verificada no início de todas as rotas de API
- Nenhuma chave de API exposta no client bundle
