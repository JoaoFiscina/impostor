// Refaz os ícones em PNG: node scripts/icones.mjs
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'

const rosto = `
  <path d="M116 150 372 118l34 232-256 44z" fill="#ffc83d"/>
  <path d="M132 134 392 150l-20 246-250-26z" fill="#fff3dc"/>
  <path d="M392 150l-4 52-56-56z" fill="#ff5d4a"/>
  <circle cx="204" cy="246" r="25" fill="#17204a"/>
  <path d="M278 254q28-30 56 2" fill="none" stroke="#17204a" stroke-width="18" stroke-linecap="round"/>
  <path d="M202 318q56 40 116-6" fill="none" stroke="#17204a" stroke-width="18" stroke-linecap="round"/>`
const svg = (fundo, escala) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${fundo}<g transform="translate(256 256) scale(${escala}) translate(-259 -258)">${rosto}</g></svg>`
const cheio = '<path d="M0 0h512v512H0z" fill="#17204a"/>'
const redondo = '<rect width="512" height="512" rx="112" fill="#17204a"/>'

writeFileSync('public/icone.svg', svg(redondo, 1.2))
const png = (fonte, lado, nome) => sharp(Buffer.from(fonte)).resize(lado, lado).png().toFile(`public/${nome}.png`)
await png(svg(redondo, 1.2), 192, 'icone-192')
await png(svg(redondo, 1.2), 512, 'icone-512')
await png(svg(cheio, 1), 512, 'icone-adaptavel-512')
await png(svg(cheio, 1.15), 180, 'icone-apple')
