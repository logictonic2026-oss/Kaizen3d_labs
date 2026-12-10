import React, { useId } from 'react'
import { LAYERHELLO_CARD_MM, LAYERHELLO_LOGO_MAX_MM } from '../../supabase/functions/_shared/layerhello.js'

// Live SVG preview of a LayerHello card, drawn to scale: 10 units = 1 mm
// on an 85 x 55 mm landscape card. Every design keeps the same left column
// (logo on top, name below) and puts its own artwork and the TAP mark on the right.

const U = 10 // SVG units per mm
const W = LAYERHELLO_CARD_MM.width * U   // 850
const H = LAYERHELLO_CARD_MM.height * U  // 550
const LOGO_W = LAYERHELLO_LOGO_MAX_MM.width * U   // 350
const LOGO_H = LAYERHELLO_LOGO_MAX_MM.height * U  // 250
const LEFT = 60
const TOP = 45
const COLUMN = 350 // room for the name, left of the artwork
const FONT = "'Inter', 'Satoshi', system-ui, sans-serif"

/** Splits a long name over two lines at the space nearest the middle. */
function splitName(name, maxPerLine) {
  if (name.length <= maxPerLine || !name.includes(' ')) return [name]
  const mid = name.length / 2
  let best = -1
  for (let i = 0; i < name.length; i++) {
    if (name[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
  }
  return [name.slice(0, best), name.slice(best + 1)]
}

/** Logo size inside the 35 x 25 mm box, keeping its proportions. */
function logoSize(logo) {
  if (!logo?.maskUrl) return null
  const aspect = logo.width && logo.height ? logo.width / logo.height : LOGO_W / LOGO_H
  const w = Math.min(LOGO_W, LOGO_H * aspect)
  return { w, h: w / aspect }
}

// Customer logo, printed in one colour: the mask's shape filled with colour.logo.
function Logo({ logo, colour, size }) {
  const id = useId().replace(/:/g, '')
  return (
    <g>
      <mask id={id}>
        <image href={logo.maskUrl} x={LEFT} y={TOP} width={size.w} height={size.h} preserveAspectRatio="xMinYMin meet" />
      </mask>
      <rect x={LEFT} y={TOP} width={size.w} height={size.h} fill={colour.logo} mask={`url(#${id})`} />
    </g>
  )
}

/** Logo (if any) at the top left, the name below it, then a short underline. */
function NameBlock({ name, colour, logo, bottom = H - 50 }) {
  const lines = splitName(name, 12)
  const longest = Math.max(...lines.map(l => l.length), 1)
  const size0 = Math.min(46, COLUMN / (longest * 0.74))
  const logoBox = logoSize(logo)
  const blockHeight = (s) => lines.length * s * 1.15 + 30 // text + underline
  let size = size0
  let top
  if (logoBox) {
    top = TOP + logoBox.h + 36
    // Shrink the name if a tall logo leaves too little room below it.
    size = Math.max(22, Math.min(size0, (bottom - top) / (lines.length * 1.15 + 0.7)))
  } else {
    top = (H - blockHeight(size)) / 2
  }
  const firstBaseline = top + size * 0.8
  const lastBaseline = firstBaseline + (lines.length - 1) * size * 1.15
  return (
    <>
      {logoBox && <Logo logo={logo} colour={colour} size={logoBox} />}
      {lines.map((line, i) => (
        <text key={i} x={LEFT} y={firstBaseline + i * size * 1.15} fill={colour.text}
          fontFamily={FONT} fontWeight="700" fontSize={size} letterSpacing="3">{line}</text>
      ))}
      <rect x={LEFT} y={lastBaseline + 20} width="90" height="7" rx="3.5" fill={colour.text} />
    </>
  )
}

// "TAP" with signal arcs above it, centred on (0,0).
function TapMark({ colour }) {
  return (
    <g fill="none" stroke={colour} strokeWidth="7" strokeLinecap="round">
      <path d="M -14 -58 A 22 22 0 0 1 14 -58" />
      <path d="M -24 -72 A 36 36 0 0 1 24 -72" />
      <path d="M -34 -86 A 50 50 0 0 1 34 -86" />
      <text x="0" y="0" textAnchor="middle" fill={colour} stroke="none"
        fontFamily={FONT} fontWeight="700" fontSize="34" letterSpacing="6">TAP</text>
    </g>
  )
}

function Stripes({ colour }) {
  const bars = [
    [450, 230, 70], [482, 70, 160], [514, 180, 90], [546, 110, 210],
    [578, 50, 130], [610, 160, 50], [642, 35, 180], [674, 95, 100],
  ]
  return bars.map(([x, upper, lower]) => (
    <g key={x} fill={colour.accent}>
      <rect x={x} y="44" width="12" height={upper} rx="6" />
      <rect x={x} y={506 - lower} width="12" height={lower} rx="6" />
    </g>
  ))
}

function Wave({ colour }) {
  return (
    <g fill="none" stroke={colour.accent} strokeWidth="34" strokeLinecap="round">
      <path d="M 480 570 C 410 400, 570 240, 470 -20" />
      <path d="M 575 570 C 505 400, 665 240, 565 -20" />
      <path d="M 640 -20 C 642 70, 670 110, 710 108" />
    </g>
  )
}

function Line({ colour }) {
  return <rect x={LEFT} y="482" width="600" height="16" rx="8" fill={colour.accent} />
}

const ARTWORK = { stripes: Stripes, wave: Wave, line: Line }

export default function LayerHelloCard({ design = 'wave', colour, name, logo, style, title }) {
  const sheenId = useId().replace(/:/g, '')
  const Artwork = ARTWORK[design] ?? Wave
  const shown = name?.trim() ? name : 'YOUR NAME'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title ?? `LayerHello card preview: ${shown}`}
      style={{ display: 'block', width: '100%', height: 'auto', filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.45))', ...style }}>
      <defs>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.10" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
        <clipPath id={`${sheenId}-clip`}><rect width={W} height={H} rx="34" /></clipPath>
      </defs>
      <g clipPath={`url(#${sheenId}-clip)`}>
        <rect width={W} height={H} fill={colour.base} />
        <Artwork colour={colour} />
        <NameBlock name={shown} colour={colour} logo={logo} bottom={design === 'line' ? 455 : H - 50} />
        <g transform="translate(770 330) scale(0.9)"><TapMark colour={colour.text} /></g>
        <rect width={W} height={H} fill={`url(#${sheenId})`} />
      </g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="33" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
    </svg>
  )
}
