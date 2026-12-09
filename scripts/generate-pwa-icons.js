/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const path = require('path')
const fs = require('fs')

const outDir = path.join(__dirname, '../public/favicon')
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

const BG_RGBA = { r: 8, g: 8, b: 8, alpha: 1 }

// Procura imagem fonte raster em public/favicon/source-4b.{png,jpg,jpeg}
const sourceCandidates = ['source-4b.png', 'source-4b.jpg', 'source-4b.jpeg'].map((f) =>
  path.join(outDir, f)
)
const rasterSourcePath = sourceCandidates.find((p) => fs.existsSync(p)) || null

// SVG fallback (4b-favicon Dark Edition — fundo sólido #080808)
const SVG_ANY = `<svg width="1024" height="1024" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="100" height="100" fill="#080808" />
  <path d="M 39.8 11.5 A 37 37 0 0 0 13 47 L 13 90 L 87 90 L 87 47 A 37 37 0 0 0 60.2 11.5" stroke="#B8974A" stroke-width="3.5" />
  <path d="M 0 -8 Q 0 0 6 0 Q 0 0 0 8 Q 0 0 -6 0 Q 0 0 0 -8 Z" transform="translate(50, 10)" fill="#B8974A" />
  <text x="48" y="69" text-anchor="middle" fill="#F0EDE8" font-family="'Cormorant Garamond', Georgia, serif" font-size="50" font-weight="400" font-style="italic">M</text>
</svg>`

const SVG_MASKABLE = `<svg width="1024" height="1024" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="100" height="100" fill="#080808" />
  <g transform="translate(13, 13) scale(0.74)">
    <path d="M 39.8 11.5 A 37 37 0 0 0 13 47 L 13 90 L 87 90 L 87 47 A 37 37 0 0 0 60.2 11.5" stroke="#B8974A" stroke-width="3.8" />
    <path d="M 0 -8 Q 0 0 6 0 Q 0 0 0 8 Q 0 0 -6 0 Q 0 0 0 -8 Z" transform="translate(50, 10)" fill="#B8974A" />
    <text x="48" y="69" text-anchor="middle" fill="#F0EDE8" font-family="'Cormorant Garamond', Georgia, serif" font-size="50" font-weight="400" font-style="italic">M</text>
  </g>
</svg>`

async function renderIcon({ size, innerScale = 1, maskable = false, outputName }) {
  const outPath = path.join(outDir, outputName)

  if (rasterSourcePath) {
    if (innerScale >= 1) {
      await sharp(rasterSourcePath)
        .resize(size, size, { fit: 'contain', background: BG_RGBA })
        .flatten({ background: BG_RGBA })
        .removeAlpha()
        .png()
        .toFile(outPath)
    } else {
      const innerSize = Math.round(size * innerScale)
      const innerBuf = await sharp(rasterSourcePath)
        .resize(innerSize, innerSize, { fit: 'contain', background: BG_RGBA })
        .png()
        .toBuffer()

      await sharp({
        create: {
          width: size,
          height: size,
          channels: 3,
          background: { r: 8, g: 8, b: 8 },
        },
      })
        .composite([{ input: innerBuf, gravity: 'center' }])
        .flatten({ background: BG_RGBA })
        .removeAlpha()
        .png()
        .toFile(outPath)
    }
    console.log(`✓ ${outputName} (${size}x${size}, source: ${path.basename(rasterSourcePath)}, scale: ${innerScale})`)
    return
  }

  const svgStr = maskable ? SVG_MASKABLE : SVG_ANY
  if (!maskable && innerScale < 1) {
    const innerSize = Math.round(size * innerScale)
    const innerBuf = await sharp(Buffer.from(svgStr), { density: 300 })
      .resize(innerSize, innerSize, { fit: 'contain', background: BG_RGBA })
      .png()
      .toBuffer()

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 3,
        background: { r: 8, g: 8, b: 8 },
      },
    })
      .composite([{ input: innerBuf, gravity: 'center' }])
      .flatten({ background: BG_RGBA })
      .removeAlpha()
      .png()
      .toFile(outPath)
  } else {
    await sharp(Buffer.from(svgStr), { density: 300 })
      .resize(size, size, { fit: 'contain', background: BG_RGBA })
      .flatten({ background: BG_RGBA })
      .removeAlpha()
      .png()
      .toFile(outPath)
  }
  console.log(`✓ ${outputName} (${size}x${size}, source: SVG fallback, maskable: ${maskable})`)
}

async function generate() {
  console.log(
    rasterSourcePath
      ? `Usando imagem fonte raster: ${rasterSourcePath}`
      : 'Usando SVG embutido 4b-favicon Dark Edition'
  )

  // 1. Android / PWA 'any' (fundo sólido #080808, sem transparência)
  await renderIcon({ size: 192, innerScale: 1, outputName: 'pwa-icon-192x192.png' })
  await renderIcon({ size: 512, innerScale: 1, outputName: 'pwa-icon-512x512.png' })

  // 2. Android PWA 'maskable' (zona segura central de 74% para recorte circular/squircle)
  await renderIcon({ size: 192, innerScale: 0.74, maskable: true, outputName: 'pwa-maskable-192x192.png' })
  await renderIcon({ size: 512, innerScale: 0.74, maskable: true, outputName: 'pwa-maskable-512x512.png' })

  // 3. iOS Home Screen ('Adicionar à Tela de Início' — 180x180 com leve padding ~8%)
  await renderIcon({ size: 180, innerScale: 0.84, outputName: 'apple-touch-icon-pwa.png' })

  // 4. Google OAuth Console (512x512, pronto para upload manual)
  await renderIcon({ size: 512, innerScale: 1, outputName: 'google-oauth-icon-512.png' })
}

generate().catch((err) => {
  console.error('Erro ao gerar ícones PWA:', err)
  process.exit(1)
})
