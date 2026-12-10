import React, { useId } from 'react'
import { LAYERHELLO_CARD_MM, LAYERHELLO_LOGO_MAX_MM } from '../../supabase/functions/_shared/layerhello.js'

// Live SVG preview of a LayerHello card, drawn to scale: 10 units = 1 mm on
// an 85 x 55 mm landscape card. Each layout is traced from the printed cards
// in /public/layerhello (the Wave and Line photos turned to landscape):
// name at the lower left with a short underline, the logo stacked above the
// name, the design artwork in the middle and the contactless TAP mark on the right.

const U = 10 // SVG units per mm
const W = LAYERHELLO_CARD_MM.width * U   // 850
const H = LAYERHELLO_CARD_MM.height * U  // 550
const LOGO_MAX_W = LAYERHELLO_LOGO_MAX_MM.width * U   // 350
const LOGO_MAX_H = LAYERHELLO_LOGO_MAX_MM.height * U  // 250
const MARGIN = 30
const FONT = "'Inter', 'Satoshi', system-ui, sans-serif"
const ADVANCE = 0.74 // average capital width, in em
const TRACKING = 0.1 // letter spacing, in em
const BIG_FIRST = 1.4 // Line design: first letter of each word is larger

/** Estimated width of a line of capitals at font size 1. */
function lineWidth(text, bigFirst) {
  return [...text].reduce((sum, ch, i) => {
    if (ch === ' ') return sum + 0.35
    const first = bigFirst && (i === 0 || text[i - 1] === ' ')
    return sum + (ADVANCE + TRACKING) * (first ? BIG_FIRST : 1)
  }, 0)
}

/** Two lines split at the space nearest the middle. */
function splitInTwo(name) {
  const mid = name.length / 2
  let best = -1
  for (let i = 0; i < name.length; i++) {
    if (name[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
  }
  return best < 0 ? [name] : [name.slice(0, best), name.slice(best + 1)]
}

/** Lines and font size that fit the design's name column. */
function fitName(name, spec) {
  const fit = (lines) => Math.min(spec.size, spec.column / Math.max(...lines.map(l => lineWidth(l, spec.bigFirst))))
  const one = [name]
  if (fit(one) >= spec.size * 0.8 || !name.includes(' ')) return { lines: one, size: fit(one) }
  const two = splitInTwo(name)
  return { lines: two, size: fit(two) }
}

// Contactless mark: four arcs ")))) " above the word TAP, centred on cx.
function TapMark({ colour, cx, baseline }) {
  const mid = baseline - 88
  const arcs = [[-42, 15], [-20, 27], [2, 37], [28, 49]]
  return (
    <g>
      <g fill="none" stroke={colour} strokeWidth="8" strokeLinecap="round">
        {arcs.map(([dx, half]) => (
          <path key={dx} d={`M ${cx + dx} ${mid - half} Q ${cx + dx + half * 0.75} ${mid} ${cx + dx} ${mid + half}`} />
        ))}
      </g>
      <text x={cx} y={baseline} textAnchor="middle" fill={colour}
        fontFamily={FONT} fontWeight="700" fontSize="38" letterSpacing="6">TAP</text>
    </g>
  )
}

// Customer logo, printed in one colour: the mask's shape filled with colour.logo.
function Logo({ logo, colour, box }) {
  const id = useId().replace(/:/g, '')
  return (
    <g>
      <mask id={id}>
        <image href={logo.maskUrl} x={box.x} y={box.y} width={box.w} height={box.h} preserveAspectRatio="xMinYMax meet" />
      </mask>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={colour.logo} mask={`url(#${id})`} />
    </g>
  )
}

/** Name at the lower left (last line on a fixed baseline), underline below, logo above. */
function NameBlock({ name, colour, logo, spec }) {
  const { lines, size } = fitName(name, spec)
  const gap = size * 1.18 * (spec.bigFirst ? 1.15 : 1)
  const firstBaseline = spec.lastBaseline - (lines.length - 1) * gap
  const capTop = firstBaseline - size * 0.73 * (spec.bigFirst ? BIG_FIRST : 1)

  let box = null
  if (logo?.maskUrl) {
    const aspect = logo.width && logo.height ? logo.width / logo.height : 1
    const bottom = capTop - 24
    const maxH = Math.min(LOGO_MAX_H, bottom - MARGIN)
    const maxW = Math.min(LOGO_MAX_W, spec.logoRight - spec.left)
    const w = Math.min(maxW, maxH * aspect)
    box = { x: spec.left, y: bottom - w / aspect, w, h: w / aspect }
  }

  const textProps = { fill: colour.text, fontFamily: FONT, fontWeight: 700, letterSpacing: size * TRACKING }
  return (
    <>
      {box && <Logo logo={logo} colour={colour} box={box} />}
      {lines.map((line, i) => (
        <text key={i} x={spec.left} y={firstBaseline + i * gap} fontSize={size} {...textProps}>
          {spec.bigFirst
            ? line.split(' ').map((word, j) => (
                <tspan key={j}>
                  {j > 0 && ' '}
                  <tspan fontSize={size * BIG_FIRST}>{word[0]}</tspan>{word.slice(1)}
                </tspan>
              ))
            : line}
        </text>
      ))}
      <rect x={spec.left - 2} y={spec.lastBaseline + spec.underlineGap} width="100" height="6" rx="3" fill={colour.text} />
    </>
  )
}

// Stripes: see-through openings cut through the card, a long one at the left,
// upper slots hanging from the top and lower slots rising from the bottom. [centre x, top, bottom]
const BARS = [
  [417, 98, 457],
  [459, 41, 242], [459, 306, 460],
  [504, 41, 356], [504, 417, 507],
  [550, 41, 166], [550, 379, 507],
  [595, 41, 109], [596, 436, 507],
  [642, 41, 81],
]
const slot = ([cx, top, bottom], props) => (
  <rect key={`${cx}-${top}`} x={cx - 11} y={top} width="22" height={bottom - top} rx="11" {...props} />
)

// The openings themselves are cut by the card mask below; this draws the cut edge
// (the card's thickness) so they read as holes rather than stripes.
function Stripes({ colour }) {
  const edge = colour.base.toLowerCase() === '#f4f3ef' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.28)'
  return <g fill="none" stroke={edge} strokeWidth="5">{BARS.map(b => slot(b))}</g>
}

// Wave: two S-shaped bands from top to bottom and a drop hanging from the top edge.
// Outlines measured from the reference render (NFC tag/product_image/website reference.PNG).
const WAVE_BANDS = [
  'M 393.6 -12.0 C 392.1 -9.4, 387.9 -1.7, 384.9 3.6 C 381.9 8.9, 378.6 14.6, 375.8 20.0 C 373.0 25.4, 370.5 30.9, 368.3 36.3 C 366.1 41.7, 364.3 47.1, 362.5 52.6 C 360.7 58.1, 359.0 63.5, 357.5 69.0 C 356.0 74.5, 354.3 79.8, 353.4 85.3 C 352.4 90.8, 352.1 96.3, 351.8 101.7 C 351.5 107.2, 351.5 112.6, 351.8 118.0 C 352.1 123.4, 352.7 128.9, 353.4 134.3 C 354.1 139.8, 354.9 145.3, 355.9 150.7 C 356.9 156.1, 357.8 161.6, 359.2 167.0 C 360.6 172.4, 362.4 177.9, 364.2 183.3 C 366.0 188.8, 367.9 194.3, 370.0 199.7 C 372.1 205.1, 374.4 210.6, 376.6 216.0 C 378.8 221.4, 381.0 226.9, 383.2 232.3 C 385.4 237.8, 387.7 243.3, 389.8 248.7 C 391.9 254.1, 393.7 259.6, 395.6 265.0 C 397.5 270.4, 399.6 275.9, 401.4 281.4 C 403.2 286.8, 404.9 292.3, 406.4 297.7 C 407.9 303.1, 409.1 308.6, 410.5 314.0 C 411.9 319.4, 413.4 324.9, 414.7 330.4 C 415.9 335.8, 417.2 341.3, 418.0 346.7 C 418.8 352.1, 419.1 357.6, 419.6 363.0 C 420.2 368.4, 421.0 373.9, 421.3 379.4 C 421.6 384.8, 421.6 390.3, 421.3 395.7 C 421.0 401.1, 420.3 406.6, 419.6 412.0 C 418.9 417.4, 418.1 422.9, 417.1 428.4 C 416.1 433.8, 415.2 439.3, 413.8 444.7 C 412.4 450.1, 410.7 455.7, 408.9 461.1 C 407.1 466.6, 405.2 472.0, 403.1 477.4 C 401.0 482.8, 398.9 488.3, 396.4 493.7 C 393.9 499.1, 391.1 504.7, 388.2 510.1 C 385.3 515.6, 382.1 521.0, 379.1 526.4 C 376.1 531.8, 373.3 536.8, 370.0 542.7 C 366.7 548.6, 361.0 558.8, 359.2 562.0 L 422.8 562.0 C 424.7 558.8, 430.9 548.6, 434.5 542.7 C 438.1 536.8, 441.2 531.8, 444.4 526.4 C 447.6 521.0, 450.8 515.6, 453.6 510.1 C 456.4 504.7, 458.9 499.1, 461.0 493.7 C 463.1 488.3, 464.4 482.8, 466.0 477.4 C 467.6 472.0, 469.7 466.6, 470.9 461.1 C 472.1 455.7, 472.7 450.1, 473.4 444.7 C 474.1 439.3, 474.7 433.8, 475.1 428.4 C 475.5 422.9, 475.9 417.4, 475.9 412.0 C 475.9 406.6, 475.5 401.1, 475.1 395.7 C 474.7 390.3, 474.2 384.8, 473.4 379.4 C 472.6 373.9, 471.2 368.4, 470.1 363.0 C 469.0 357.6, 468.0 352.1, 466.8 346.7 C 465.6 341.3, 464.2 335.8, 462.7 330.4 C 461.2 324.9, 459.5 319.4, 457.7 314.0 C 455.9 308.6, 453.7 303.1, 451.9 297.7 C 450.1 292.3, 448.7 286.8, 446.9 281.4 C 445.1 275.9, 443.0 270.4, 441.1 265.0 C 439.2 259.6, 437.1 254.1, 435.3 248.7 C 433.5 243.3, 432.2 237.8, 430.4 232.3 C 428.6 226.9, 426.3 221.4, 424.6 216.0 C 422.9 210.6, 421.8 205.1, 420.4 199.7 C 419.0 194.3, 417.4 188.8, 416.3 183.3 C 415.2 177.9, 414.6 172.4, 413.8 167.0 C 413.0 161.6, 411.7 156.1, 411.3 150.7 C 410.9 145.3, 411.2 139.8, 411.3 134.3 C 411.4 128.9, 411.6 123.4, 412.2 118.0 C 412.8 112.6, 413.7 107.2, 414.7 101.7 C 415.7 96.3, 416.5 90.8, 418.0 85.3 C 419.5 79.8, 421.9 74.5, 423.8 69.0 C 425.7 63.5, 427.3 58.1, 429.6 52.6 C 431.9 47.1, 434.9 41.7, 437.8 36.3 C 440.7 30.9, 443.7 25.4, 446.9 20.0 C 450.1 14.6, 453.6 8.9, 456.9 3.6 C 460.2 -1.7, 464.8 -9.4, 466.4 -12.0 Z',
  'M 534.9 -12.0 C 532.9 -9.4, 527.1 -1.7, 523.1 3.6 C 519.1 8.9, 514.7 14.6, 510.7 20.0 C 506.7 25.4, 502.7 30.9, 499.1 36.3 C 495.5 41.7, 492.3 47.1, 489.1 52.6 C 485.9 58.1, 482.8 63.5, 480.0 69.0 C 477.3 74.5, 474.9 79.8, 472.6 85.3 C 470.3 90.8, 467.8 96.3, 466.0 101.7 C 464.2 107.2, 463.1 112.6, 461.8 118.0 C 460.6 123.4, 459.3 128.9, 458.5 134.3 C 457.7 139.8, 457.2 145.3, 456.9 150.7 C 456.6 156.1, 456.6 161.6, 456.9 167.0 C 457.2 172.4, 457.8 177.9, 458.5 183.3 C 459.2 188.8, 460.0 194.3, 461.0 199.7 C 462.0 205.1, 463.1 210.6, 464.3 216.0 C 465.6 221.4, 467.0 226.9, 468.5 232.3 C 470.0 237.8, 471.8 243.3, 473.4 248.7 C 475.0 254.1, 476.6 259.6, 478.4 265.0 C 480.2 270.4, 482.3 275.9, 484.2 281.4 C 486.1 286.8, 488.2 292.3, 490.0 297.7 C 491.8 303.1, 493.3 308.6, 494.9 314.0 C 496.5 319.4, 498.4 324.9, 499.9 330.4 C 501.4 335.8, 502.6 341.3, 504.0 346.7 C 505.4 352.1, 506.9 357.6, 508.2 363.0 C 509.4 368.4, 510.7 373.9, 511.5 379.4 C 512.3 384.8, 512.7 390.3, 513.1 395.7 C 513.5 401.1, 513.9 406.6, 514.0 412.0 C 514.1 417.4, 514.1 422.9, 514.0 428.4 C 513.9 433.8, 513.6 439.3, 513.1 444.7 C 512.6 450.1, 511.6 455.7, 510.7 461.1 C 509.8 466.6, 508.8 472.0, 507.4 477.4 C 506.0 482.8, 504.2 488.3, 502.4 493.7 C 500.6 499.1, 498.8 504.7, 496.6 510.1 C 494.4 515.6, 491.7 521.0, 489.1 526.4 C 486.5 531.8, 483.9 536.8, 480.9 542.7 C 477.9 548.6, 472.8 558.8, 471.2 562.0 L 523.4 562.0 C 524.9 558.8, 529.5 548.6, 532.2 542.7 C 534.9 536.8, 537.3 531.8, 539.6 526.4 C 542.0 521.0, 544.5 515.6, 546.3 510.1 C 548.1 504.7, 549.0 499.1, 550.4 493.7 C 551.8 488.3, 553.5 482.8, 554.5 477.4 C 555.5 472.0, 555.8 466.6, 556.2 461.1 C 556.6 455.7, 557.0 450.1, 557.0 444.7 C 557.0 439.3, 556.8 433.8, 556.2 428.4 C 555.7 422.9, 554.5 417.4, 553.7 412.0 C 552.9 406.6, 552.3 401.1, 551.2 395.7 C 550.1 390.3, 548.6 384.8, 547.1 379.4 C 545.6 373.9, 543.8 368.4, 542.1 363.0 C 540.4 357.6, 538.8 352.1, 537.1 346.7 C 535.5 341.3, 533.9 335.8, 532.2 330.4 C 530.6 324.9, 528.9 319.4, 527.2 314.0 C 525.5 308.6, 523.9 303.1, 522.2 297.7 C 520.6 292.3, 518.8 286.8, 517.3 281.4 C 515.8 275.9, 514.4 270.4, 513.1 265.0 C 511.9 259.6, 510.9 254.1, 509.8 248.7 C 508.7 243.3, 507.3 237.8, 506.5 232.3 C 505.7 226.9, 505.4 221.4, 504.9 216.0 C 504.3 210.6, 503.5 205.1, 503.2 199.7 C 502.9 194.3, 503.1 188.8, 503.2 183.3 C 503.3 177.9, 503.4 172.4, 504.0 167.0 C 504.6 161.6, 505.5 156.1, 506.5 150.7 C 507.5 145.3, 508.4 139.8, 509.8 134.3 C 511.2 128.9, 512.9 123.4, 514.8 118.0 C 516.7 112.6, 519.0 107.2, 521.4 101.7 C 523.8 96.3, 526.1 90.8, 528.9 85.3 C 531.7 79.8, 534.8 74.5, 538.0 69.0 C 541.2 63.5, 544.4 58.1, 547.9 52.6 C 551.4 47.1, 555.0 41.7, 558.7 36.3 C 562.4 30.9, 566.3 25.4, 570.3 20.0 C 574.3 14.6, 578.7 8.9, 582.7 3.6 C 586.7 -1.7, 592.5 -9.4, 594.5 -12.0 Z',
  'M 635.9 -12.0 C 634.1 -9.4, 628.7 -1.7, 624.9 3.6 C 621.1 8.9, 617.2 14.6, 613.3 20.0 C 609.4 25.4, 605.3 30.9, 601.7 36.3 C 598.1 41.7, 595.1 47.1, 591.8 52.6 C 588.5 58.1, 584.6 63.5, 581.8 69.0 C 579.0 74.5, 577.3 79.8, 575.2 85.3 C 573.1 90.8, 570.4 96.3, 569.4 101.7 A 19.9 19.9 0 0 0 609.2 101.7 C 610.3 96.3, 611.4 90.8, 612.5 85.3 C 613.6 79.8, 614.1 74.5, 615.8 69.0 C 617.4 63.5, 620.1 58.1, 622.4 52.6 C 624.7 47.1, 626.6 41.7, 629.8 36.3 C 633.0 30.9, 637.3 25.4, 641.4 20.0 C 645.5 14.6, 650.4 8.9, 654.7 3.6 C 659.0 -1.7, 665.2 -9.4, 667.4 -12.0 Z',
]
function Wave({ colour }) {
  return <g fill={colour.accent}>{WAVE_BANDS.map(d => <path key={d.slice(0, 12)} d={d} />)}</g>
}

// Line: one long rounded bar along the bottom edge.
function Line({ colour }) {
  return <rect x="83" y="482" width="697" height="26" rx="13" fill={colour.accent} />
}

// Name column, baseline and logo room per design, measured from the photos.
const DESIGNS = {
  stripes: { Artwork: Stripes, holes: BARS, left: 79, lastBaseline: 403, size: 44, column: 315, underlineGap: 29, logoRight: 385, tap: { cx: 712, baseline: 361 } },
  wave:    { Artwork: Wave,    left: 66, lastBaseline: 380, size: 38, column: 330, underlineGap: 30, logoRight: 345, tap: { cx: 758, baseline: 357 } },
  line:    { Artwork: Line,    left: 48, lastBaseline: 395, size: 52, column: 610, underlineGap: 35, logoRight: 680, tap: { cx: 750, baseline: 354 }, bigFirst: true },
}

export default function LayerHelloCard({ design = 'wave', colour, name, logo, style, title }) {
  const sheenId = useId().replace(/:/g, '')
  const spec = DESIGNS[design] ?? DESIGNS.wave
  const { Artwork } = spec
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
        {spec.holes && (
          <mask id={`${sheenId}-holes`}>
            <rect width={W} height={H} fill="#fff" />
            {spec.holes.map(b => slot(b, { fill: '#000' }))}
          </mask>
        )}
      </defs>
      <g clipPath={`url(#${sheenId}-clip)`} mask={spec.holes ? `url(#${sheenId}-holes)` : undefined}>
        <rect width={W} height={H} fill={colour.base} />
        <Artwork colour={colour} />
        <NameBlock name={shown} colour={colour} logo={logo} spec={spec} />
        <TapMark colour={colour.text} {...spec.tap} />
        <rect width={W} height={H} fill={`url(#${sheenId})`} />
      </g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="33" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
    </svg>
  )
}
