import React, { useId } from 'react'

// Live SVG preview of a LayerHello card. Layouts follow the three printed
// designs in /public/layerhello: Stripes (landscape), Wave and Line (portrait,
// name reads top to bottom).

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

/** Largest font size (up to max) that fits the longest line into `room` px. */
function fitSize(lines, room, max) {
  const longest = Math.max(...lines.map(l => l.length), 1)
  return Math.min(max, room / (longest * 0.74))
}

// "TAP" with signal arcs above it, drawn around (0,0) in the unrotated frame.
function TapMark({ colour, scale = 1 }) {
  return (
    <g transform={`scale(${scale})`} fill="none" stroke={colour} strokeWidth="7" strokeLinecap="round">
      <path d="M -14 -58 A 22 22 0 0 1 14 -58" />
      <path d="M -24 -72 A 36 36 0 0 1 24 -72" />
      <path d="M -34 -86 A 50 50 0 0 1 34 -86" />
      <text x="0" y="0" textAnchor="middle" fill={colour} stroke="none"
        fontFamily={FONT} fontWeight="700" fontSize="34" letterSpacing="6">TAP</text>
    </g>
  )
}

// Customer logo, printed in one colour: the mask's shape filled with colour.logo.
// Drawn upright in a box centred on (cx, cy); rotate 90 matches the portrait cards' text.
function Logo({ logo, colour, cx, cy, w, h, rotate = 0 }) {
  const id = useId().replace(/:/g, '')
  if (!logo?.maskUrl) return null
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate})`}>
      <mask id={id}>
        <image href={logo.maskUrl} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
      </mask>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={colour.logo} mask={`url(#${id})`} />
    </g>
  )
}

function Stripes({ colour, name, logo }) {
  const lines = splitName(name, 12)
  const size = fitSize(lines, 330, 46)
  const top = (logo?.maskUrl ? 360 : 270) - ((lines.length - 1) * size * 1.15) / 2
  const bars = [
    [430, 230, 70], [462, 70, 160], [494, 180, 90], [526, 110, 210],
    [558, 50, 130], [590, 160, 50], [622, 35, 180], [654, 95, 100],
  ]
  return (
    <>
      {lines.map((line, i) => (
        <text key={i} x="76" y={top + i * size * 1.15} fill={colour.text}
          fontFamily={FONT} fontWeight="700" fontSize={size} letterSpacing="3">{line}</text>
      ))}
      <rect x="76" y={top + (lines.length - 1) * size * 1.15 + 24} width="90" height="7" rx="3.5" fill={colour.text} />
      {bars.map(([x, upper, lower]) => (
        <g key={x} fill={colour.accent}>
          <rect x={x} y="44" width="12" height={upper} rx="6" />
          <rect x={x} y={496 - lower} width="12" height={lower} rx="6" />
        </g>
      ))}
      <g transform="translate(762 330)"><TapMark colour={colour.text} scale={0.9} /></g>
      <Logo logo={logo} colour={colour} cx={171} cy={130} w={190} h={110} />
    </>
  )
}

function Wave({ colour, name, logo }) {
  const lines = splitName(name, 12)
  const size = fitSize(lines, 380, 46)
  return (
    <>
      <rect x="128" y="64" width="8" height="96" rx="4" fill={colour.text} />
      <g transform="translate(214 70) rotate(90)">
        {lines.map((line, i) => (
          <text key={i} x="0" y={i * size * 1.15} fill={colour.text}
            fontFamily={FONT} fontWeight="700" fontSize={size} letterSpacing="4">{line}</text>
        ))}
      </g>
      <g fill="none" stroke={colour.accent} strokeWidth="34" strokeLinecap="round">
        <path d="M -20 450 C 140 380, 300 540, 560 440" />
        <path d="M -20 545 C 140 475, 300 635, 560 535" />
        <path d="M 560 610 C 470 612, 430 640, 432 680" />
      </g>
      <g transform="translate(200 762) rotate(90)"><TapMark colour={colour.text} scale={0.95} /></g>
      <Logo logo={logo} colour={colour} cx={100} cy={712} w={180} h={100} rotate={90} />
    </>
  )
}

function Line({ colour, name, logo }) {
  const size = fitSize([name], 600, 48)
  return (
    <>
      <rect x="44" y="92" width="16" height="560" rx="8" fill={colour.accent} />
      <rect x="124" y="52" width="8" height="96" rx="4" fill={colour.text} />
      <g transform="translate(160 62) rotate(90)">
        <text x="0" y="0" fill={colour.text} fontFamily={FONT} fontWeight="700"
          fontSize={size} letterSpacing="4">{name}</text>
      </g>
      <g transform="translate(200 762) rotate(90)"><TapMark colour={colour.text} scale={0.95} /></g>
      <Logo logo={logo} colour={colour} cx={405} cy={210} w={230} h={140} rotate={90} />
    </>
  )
}

const LAYOUTS = {
  stripes: { Body: Stripes, width: 856, height: 540 },
  wave:    { Body: Wave,    width: 540, height: 856 },
  line:    { Body: Line,    width: 540, height: 856 },
}

export default function LayerHelloCard({ design = 'wave', colour, name, logo, style, title }) {
  const sheenId = useId().replace(/:/g, '')
  const { Body, width, height } = LAYOUTS[design] ?? LAYOUTS.wave
  const shown = name?.trim() ? name : 'YOUR NAME'
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title ?? `LayerHello card preview: ${shown}`}
      style={{ display: 'block', width: '100%', height: 'auto', filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.45))', ...style }}>
      <defs>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.10" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
        <clipPath id={`${sheenId}-clip`}><rect width={width} height={height} rx="34" /></clipPath>
      </defs>
      <g clipPath={`url(#${sheenId}-clip)`}>
        <rect width={width} height={height} fill={colour.base} />
        <Body colour={colour} name={shown} logo={logo} />
        <rect width={width} height={height} fill={`url(#${sheenId})`} />
      </g>
      <rect x="1" y="1" width={width - 2} height={height - 2} rx="33" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
    </svg>
  )
}
