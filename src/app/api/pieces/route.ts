import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { TRIAL_LIMITS, PRO_LIMITS } from '@/config/plan-limits'
import { piecesCreateBodySchema } from '@/lib/api-schemas'
import { parseRequestBody } from '@/lib/parse-request-body'
import { isOwnedStorageUrl } from '@/lib/storage-url'

function hasActiveTrial(trialEndsAtRaw?: string | null): boolean {
  if (!trialEndsAtRaw) return false
  const trialEndsAt = new Date(trialEndsAtRaw)
  return !Number.isNaN(trialEndsAt.getTime()) && trialEndsAt.getTime() > Date.now()
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const [{ data: profile }, { count, data: pieces, error }] = await Promise.all([
      supabase.from('profiles').select('plan, trial_ends_at').eq('id', user.id).single(),
      supabase
        .from('pieces')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ])

    if (error) {
      console.error('Erro ao buscar peças:', error)
      return NextResponse.json({ error: 'Erro ao buscar peças' }, { status: 500 })
    }

    const isPro = profile?.plan === 'pro'
    const isTrialActive = hasActiveTrial(profile?.trial_ends_at)
    const currentCount = count ?? 0
    const maxPieces = isPro ? PRO_LIMITS.max_pieces : TRIAL_LIMITS.max_pieces

    return NextResponse.json({
      pieces,
      count: currentCount,
      is_pro: isPro,
      max_pieces: maxPieces,
      can_add_more: isPro || (isTrialActive && currentCount < TRIAL_LIMITS.max_pieces),
    })
  } catch (error) {
    console.error('Erro no GET /api/pieces:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // 1) Verificar se o usuário está no plano Pro ou no Trial
    const { data: profile } = await supabase
      .from('profiles')
      .select('plan, trial_ends_at')
      .eq('id', user.id)
      .single()

    const isPro = profile?.plan === 'pro'

    // 2) Se não for Pro, validar trial ativo e o teto de 20 peças
    if (!isPro) {
      if (!hasActiveTrial(profile?.trial_ends_at)) {
        return NextResponse.json(
          {
            error: 'Seu período de teste de 15 dias encerrou. Assine o Plano Pro para continuar cadastrando peças no seu closet.',
            code: 'TRIAL_EXPIRED',
            upgrade_url: '/perfil',
          },
          { status: 403 }
        )
      }

      const { count, error: countError } = await supabase
        .from('pieces')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      if (countError) {
        console.error('Erro ao contar peças:', countError)
        return NextResponse.json({ error: 'Erro ao validar limite de peças' }, { status: 500 })
      }

      const currentCount = count ?? 0

      // Bloqueia a partir da 21ª peça (já possui 20 cadastradas)
      if (currentCount >= TRIAL_LIMITS.max_pieces) {
        return NextResponse.json(
          {
            error: `Você atingiu o limite de ${TRIAL_LIMITS.max_pieces} peças do período de teste. Faça upgrade para o plano Pro para cadastrar peças ilimitadas.`,
            code: 'TRIAL_PIECES_LIMIT_REACHED',
            current_count: currentCount,
            max_pieces: TRIAL_LIMITS.max_pieces,
            upgrade_url: '/perfil',
          },
          { status: 403 }
        )
      }
    }

    // 3) Validar e processar os dados da peça para cadastro
    const parsed = await parseRequestBody(request, piecesCreateBodySchema)
    if (!parsed.success) return parsed.response

    const {
      name,
      category,
      color,
      color_secondary,
      brand,
      photo_url,
      fit,
      style_type,
      season,
      description,
      notes,
      photos,
    } = parsed.data

    if (photo_url && !isOwnedStorageUrl(photo_url, user.id)) {
      return NextResponse.json({ error: 'URL de foto inválida' }, { status: 400 })
    }

    const normalizedPhotos = (photos ?? []).map((p, i) => {
      const url = typeof p === 'string' ? p : p.url
      return {
        url,
        is_cover: typeof p === 'string' ? i === 0 : (p.isCover ?? i === 0),
        is_studio: typeof p === 'string' ? false : (p.isStudio ?? false),
        sort_order: i,
      }
    })

    if (normalizedPhotos.some((p) => !isOwnedStorageUrl(p.url, user.id))) {
      return NextResponse.json({ error: 'URL de foto inválida' }, { status: 400 })
    }

    const code = `P${Date.now()}`

    const { data: piece, error: pieceError } = await supabase
      .from('pieces')
      .insert({
        user_id: user.id,
        code,
        name,
        category,
        color,
        color_secondary,
        brand,
        photo_url,
        fit,
        style_type,
        season,
        description,
        notes,
      })
      .select()
      .single()

    if (pieceError || !piece) {
      console.error('Erro ao cadastrar peça:', pieceError)
      return NextResponse.json({ error: 'Erro ao cadastrar peça' }, { status: 500 })
    }

    // 4) Se foram enviadas fotos adicionais, grava na tabela piece_photos (com rollback se falhar)
    if (normalizedPhotos.length > 0) {
      const photoRows = normalizedPhotos.map((p) => ({
        piece_id: piece.id,
        user_id: user.id,
        url: p.url,
        is_cover: p.is_cover,
        is_studio: p.is_studio,
        sort_order: p.sort_order,
      }))

      const { error: photosError } = await supabase.from('piece_photos').insert(photoRows)
      if (photosError) {
        console.error('Erro ao cadastrar fotos adicionais da peça:', photosError)
        await supabase.from('pieces').delete().eq('id', piece.id).eq('user_id', user.id)
        return NextResponse.json({ error: 'Erro ao cadastrar fotos da peça' }, { status: 500 })
      }
    }

    return NextResponse.json({ piece }, { status: 201 })
  } catch (error) {
    console.error('Erro no POST /api/pieces:', error)
    return NextResponse.json({ error: 'Erro interno ao processar cadastro' }, { status: 500 })
  }
}
