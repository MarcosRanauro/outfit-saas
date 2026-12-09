/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const path = require('path')
const fs = require('fs')

const outDir = path.join(__dirname, '../public/favicon')
const appFaviconPath = path.join(__dirname, '../src/app/favicon.ico')

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

// Dark Edition palette (#080808 bg, #F0EDE8 text, #B8974A gold accent)
const BG = '#080808'
const TEXT = '#F0EDE8'
const ACCENT = '#B8974A'
const FONT_FAMILY = "'Cormorant Garamond', Georgia, serif"

// 4b-favicon: arco reforçado + monograma M itálico (para 16x16, 32x32, 48x48 e favicon.ico)
function buildFavicon4bSvg({ rounded = true } = {}) {
  const rxAttr = rounded ? ' rx="20"' : ''
  return `<svg width="512" height="512" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="100" height="100"${rxAttr} fill="${BG}" />
  <path d="M 39.8 11.5 A 37 37 0 0 0 13 47 L 13 90 L 87 90 L 87 47 A 37 37 0 0 0 60.2 11.5" stroke="${ACCENT}" stroke-width="3.5" stroke-linecap="butt" stroke-linejoin="miter" />
  <path d="M 0 -8 Q 0 0 6 0 Q 0 0 0 8 Q 0 0 -6 0 Q 0 0 0 -8 Z" transform="translate(50, 10)" fill="${ACCENT}" />
  <text x="48" y="69" text-anchor="middle" fill="${TEXT}" font-family="${FONT_FAMILY}" font-size="50" font-weight="400" font-style="italic">M</text>
</svg>`
}

// 4b: arco reforçado + Mia itálico (para ícones de App / PWA 64..512 e Apple Touch 180)
// Quando maskable=true aplica margem de segurança de ~15% (escala 0.72 centralizada)
// para evitar corte do arco no recorte circular/squircle do Android.
function buildAppIcon4bSvg({ maskable = false } = {}) {
  const inner = `
  <path d="M 79.6 22.9 A 74 74 0 0 0 26 94 L 26 180 L 174 180 L 174 94 A 74 74 0 0 0 120.4 22.9" stroke="${ACCENT}" stroke-width="6.5" stroke-linecap="butt" stroke-linejoin="miter" />
  <path d="M 0 -14.5 Q 0 0 11 0 Q 0 0 0 14.5 Q 0 0 -11 0 Q 0 0 0 -14.5 Z" transform="translate(100, 20)" fill="${ACCENT}" />
  <text x="98" y="124" text-anchor="middle" fill="${TEXT}" font-family="${FONT_FAMILY}" font-size="58" font-weight="400" font-style="italic">Mia</text>`

  const content = maskable
    ? `<g transform="translate(100, 100) scale(0.72) translate(-100, -100)">${inner}\n  </g>`
    : inner

  return `<svg width="1024" height="1024" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="200" height="200" fill="${BG}" />${content}
</svg>`
}

// Empacota buffers PNG em um arquivo .ico válido (formato PNG-in-ICO, padrão moderno)
function buildIcoBuffer(entries) {
  const headerSize = 6
  const dirEntrySize = 16
  let offset = headerSize + dirEntrySize * entries.length

  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: 1 = ICO
  header.writeUInt16LE(entries.length, 4)

  const dirBuffers = []
  const dataBuffers = []

  for (const { size, buffer } of entries) {
    const dir = Buffer.alloc(dirEntrySize)
    dir.writeUInt8(size >= 256 ? 0 : size, 0) // width
    dir.writeUInt8(size >= 256 ? 0 : size, 1) // height
    dir.writeUInt8(0, 2) // color palette
    dir.writeUInt8(0, 3) // reserved
    dir.writeUInt16LE(1, 4) // color planes
    dir.writeUInt16LE(32, 6) // bits per pixel
    dir.writeUInt32LE(buffer.length, 8) // image size
    dir.writeUInt32LE(offset, 12) // image offset

    dirBuffers.push(dir)
    dataBuffers.push(buffer)
    offset += buffer.length
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers])
}

async function renderSvgToPng(svgString, size, outputPath) {
  const pngBuffer = await sharp(Buffer.from(svgString), { density: 300 })
    .resize(size, size, { fit: 'contain', background: { r: 8, g: 8, b: 8, alpha: 1 } })
    .png()
    .toBuffer()

  if (outputPath) {
    fs.writeFileSync(outputPath, pngBuffer)
  }
  return pngBuffer
}

async function generate() {
  const smallFaviconSvg = buildFavicon4bSvg({ rounded: true })
  const appIconSvg = buildAppIcon4bSvg({ maskable: false })
  const maskableAppIconSvg = buildAppIcon4bSvg({ maskable: true })

  // Favicons pequenos (4b-favicon)
  const smallSizes = [16, 32, 48]
  const icoEntries = []
  for (const size of smallSizes) {
    const outPath = path.join(outDir, `favicon-${size}x${size}.png`)
    const buffer = await renderSvgToPng(smallFaviconSvg, size, outPath)
    icoEntries.push({ size, buffer })
    console.log(`✓ favicon-${size}x${size}.png (4b-favicon)`)
  }

  // favicon.ico multi-resolução (16, 32, 48) em public/favicon/ e src/app/
  const icoBuffer = buildIcoBuffer(icoEntries)
  fs.writeFileSync(path.join(outDir, 'favicon.ico'), icoBuffer)
  console.log('✓ public/favicon/favicon.ico (16, 32, 48)')
  fs.writeFileSync(appFaviconPath, icoBuffer)
  console.log('✓ src/app/favicon.ico (16, 32, 48)')

  // Ícones de App / PWA (4b dark)
  const appSizes = [64, 128, 180, 192, 512]
  for (const size of appSizes) {
    const outPath = path.join(outDir, `favicon-${size}x${size}.png`)
    await renderSvgToPng(appIconSvg, size, outPath)
    console.log(`✓ favicon-${size}x${size}.png (4b dark)`)
  }

  // Apple Touch Icon 180x180 (4b dark)
  await renderSvgToPng(appIconSvg, 180, path.join(outDir, 'apple-touch-icon.png'))
  console.log('✓ apple-touch-icon.png (180x180, 4b dark)')

  // Ícones PWA maskable com margem de segurança de ~15% (4b dark)
  for (const size of [192, 512]) {
    const outPath = path.join(outDir, `favicon-${size}x${size}-maskable.png`)
    await renderSvgToPng(maskableAppIconSvg, size, outPath)
    console.log(`✓ favicon-${size}x${size}-maskable.png (4b dark maskable)`)
  }
}

generate().catch((err) => {
  console.error('Erro ao gerar favicons:', err)
  process.exit(1)
})
