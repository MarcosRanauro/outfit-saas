import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { piecesAnalyzeBodySchema } from "@/lib/api-schemas";
import { parseAiJson, pieceAnalysisSchema } from "@/lib/ai-schemas";
import { moderatePhotoBase64 } from "@/lib/moderation-server";
import { parseRequestBody } from "@/lib/parse-request-body";
import { checkRateLimit, incrementUsage, rateLimitResponse } from "@/lib/rate-limit";
import {
  FIT_OPTIONS,
  PIECE_CATEGORIES,
  SEASON_OPTIONS,
  STYLE_TYPE_OPTIONS,
} from "@/config/piece-options";

export const maxDuration = 30

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const VALID_MIME = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type ValidMimeType = typeof VALID_MIME[number];

const ANALYZE_PROMPT = `Analise esta peça de roupa, calçado ou acessório e retorne APENAS um JSON válido:
{
  "name": "nome descritivo da peça (ex: Camiseta Oversized Branca)",
  "category": "uma das categorias permitidas",
  "color": "cor principal em português",
  "color_secondary": "segunda cor predominante se houver estampa ou detalhes coloridos, null se for lisa",
  "brand": "marca se visível na peça, null se não visível",
  "fit": "um de: ${FIT_OPTIONS.join(", ")} (ou null para calçados, bolsas, relógios e acessórios)",
  "style_type": "um de: ${STYLE_TYPE_OPTIONS.join(", ")}",
  "season": "um de: ${SEASON_OPTIONS.join(", ")}",
  "description": "descrição objetiva e rica em português (1-2 frases) incluindo: material/tecido aparente, textura ou estampa, modelagem/comprimento e nível de formalidade/ocasião de uso"
}

Categorias permitidas: ${PIECE_CATEGORIES.join(", ")}

Regras importantes:
- Para calçados, bolsas, relógios e acessórios, retorne "fit": null.
- Seja preciso na cor (ex: 'Azul marinho' não apenas 'Azul').
- Se não conseguir identificar algum campo com segurança, use null.`;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const rateCheck = await checkRateLimit(user.id, 'pieces_analyze')
  if (!rateCheck.allowed) {
    return rateLimitResponse(rateCheck)
  }

  const parsed = await parseRequestBody(request, piecesAnalyzeBodySchema)
  if (!parsed.success) return parsed.response

  try {
    const { imageBase64: rawBase64, mimeType: rawMimeType } = parsed.data

    const imageBase64 = typeof rawBase64 === "string" && rawBase64.includes(",")
      ? rawBase64.split(",")[1]
      : rawBase64;

    const mimeType: ValidMimeType = rawMimeType && (VALID_MIME as readonly string[]).includes(rawMimeType)
      ? rawMimeType as ValidMimeType
      : "image/jpeg";

    // a checagem do navegador é contornável: modera de novo antes de enviar ao Claude
    const moderation = await moderatePhotoBase64(imageBase64, mimeType);
    if (moderation.status === "flagged") {
      return NextResponse.json({ error: "Imagem não permitida", code: "CONTENT_FLAGGED" }, { status: 422 });
    }
    if (moderation.status === "unavailable") {
      return NextResponse.json({ error: "Moderação indisponível", code: "MODERATION_UNAVAILABLE" }, { status: 503 });
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 700,
      temperature: 0.2,
      system: "Você é Mia, stylist profissional. Analise a foto de uma peça de roupa e extraia as informações solicitadas.",
      messages: [{
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mimeType, data: imageBase64 },
          },
          { type: "text", text: ANALYZE_PROMPT },
        ],
      }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      return NextResponse.json({ error: "Erro na análise" }, { status: 500 });
    }

    const analysis = parseAiJson(content.text, pieceAnalysisSchema);
    if (!analysis.success) {
      console.error("Análise: resposta da IA fora do formato");
      return NextResponse.json({ error: "Erro na análise" }, { status: 500 });
    }
    await incrementUsage(user.id, 'pieces_analyze')
    return NextResponse.json({ suggestion: analysis.data });
  } catch (error) {
    console.error("Erro na análise:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
