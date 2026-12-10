// LayerHello personalisation options.
// Shared by the storefront (src/pages/LayerHello.jsx) and the
// razorpay-create-order Edge Function, so the server accepts exactly the
// choices the page offers. Plain JS so both Vite and Deno can import it.

export const LAYERHELLO_SLUG = 'layer-hello'
export const LAYERHELLO_LOGO_PRICE = 189 // ₹ per card, added on top of the card price
export const LAYERHELLO_LOGO_BUCKET = 'card-logos'

// All cards are landscape. The logo sits above the name and fits inside 35 x 25 mm.
export const LAYERHELLO_CARD_MM = { width: 85, height: 55 }
export const LAYERHELLO_LOGO_MAX_MM = { width: 35, height: 25 }

export const LAYERHELLO_DESIGNS = [
  // groups = the colour groups a design comes in; groupNote explains a limited choice.
  // Stripes are see-through openings cut through the card, so they have no colour of their own.
  { id: 'stripes', label: 'Stripes', photo: '/layerhello/design-stripes.jpg', cutout: true, groups: ['single'],
    groupNote: 'Stripes are see-through openings cut through the card, so Stripes cards come in a single colour.' },
  { id: 'wave',    label: 'Wave',    photo: '/layerhello/design-wave.jpg', groups: ['multi'],
    groupNote: 'The wave is printed in a second colour, so Wave cards come in multi-colour only.' },
  { id: 'line',    label: 'Line',    photo: '/layerhello/design-line.jpg', groups: ['single', 'multi'] },
]

// The only filament colours we print with.
export const LAYERHELLO_COLOURS = [
  { id: 'red',   label: 'Red',   hex: '#C8202B' },
  { id: 'black', label: 'Black', hex: '#141414' },
  { id: 'white', label: 'White', hex: '#F4F3EF' },
  { id: 'blue',  label: 'Blue',  hex: '#1F4FD8' },
]

// Card colour styles. base = card body, accent = stripes / waves / line.
// Single colour: the design is raised in the card's own colour.
// Multi-colour: the 4 combinations on offer.
export const LAYERHELLO_STYLES = [
  { id: 'red',        group: 'single', label: 'Red',          base: 'red',   accent: 'red' },
  { id: 'black',      group: 'single', label: 'Black',        base: 'black', accent: 'black' },
  { id: 'white',      group: 'single', label: 'White',        base: 'white', accent: 'white' },
  { id: 'blue',       group: 'single', label: 'Blue',         base: 'blue',  accent: 'blue' },
  { id: 'black-red',  group: 'multi',  label: 'Black + Red',  base: 'black', accent: 'red' },
  { id: 'black-blue', group: 'multi',  label: 'Black + Blue', base: 'black', accent: 'blue' },
  { id: 'white-blue', group: 'multi',  label: 'White + Blue', base: 'white', accent: 'blue' },
  { id: 'blue-white', group: 'multi',  label: 'Blue + White', base: 'blue',  accent: 'white' },
]

export const LAYERHELLO_NAME_MAX = 22
const NAME_PATTERN = /^[A-Z][A-Z ]*$/
const LOGO_PATH = /^logos\/[0-9a-f-]{36}\.(png|jpg|webp)$/

const colourById = (id) => LAYERHELLO_COLOURS.find(c => c.id === id)
export const styleById = (id) => LAYERHELLO_STYLES.find(s => s.id === id)
const designById = (id) => LAYERHELLO_DESIGNS.find(d => d.id === id)

/** Whether a design is made in a colour style. */
export function styleFitsDesign(designId, styleId) {
  const design = designById(designId)
  const style = styleById(styleId)
  return Boolean(design && style && design.groups.includes(style.group))
}

// Closest multi-colour style for each card colour (there is no red-based combination).
const MULTI_FOR_BASE = { red: 'black-red', black: 'black-red', white: 'white-blue', blue: 'blue-white' }

/** The style itself if the design is made in it, otherwise the closest style that is. */
export function styleForDesign(designId, styleId) {
  if (styleFitsDesign(designId, styleId)) return styleId
  const style = styleById(styleId) ?? styleById('black-red')
  return designById(designId)?.groups.includes('single') ? style.base : MULTI_FOR_BASE[style.base]
}

/** Colours a customer may pick for letters or a logo on this style (not the card's own colour). */
export function contrastColours(styleId) {
  const base = styleById(styleId)?.base
  return LAYERHELLO_COLOURS.filter(c => c.id !== base)
}

/** Default letter colour for a style: white, or black on a white card. */
export function defaultLetterColour(styleId) {
  return styleById(styleId)?.base === 'white' ? 'black' : 'white'
}

// Raised same-colour details read as a lighter / darker tone in the preview.
function tone(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c) => Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount))
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/** Hex colours for the live preview. */
export function cardPalette(styleId, letterId, logoId) {
  const style = styleById(styleId) ?? LAYERHELLO_STYLES[1]
  const base = colourById(style.base).hex
  const accent = style.accent === style.base
    ? tone(base, style.base === 'white' ? -0.12 : 0.22)
    : colourById(style.accent).hex
  return {
    base,
    accent,
    text: colourById(letterId)?.hex ?? colourById(defaultLetterColour(style.id)).hex,
    logo: colourById(logoId)?.hex ?? colourById(letterId)?.hex ?? '#F7F6F2',
  }
}

/** Uppercases and collapses spaces, the way the name is printed. */
export function normaliseCardName(raw) {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().toUpperCase()
}

/** Returns an error message, or '' when the name can be printed. */
export function cardNameError(raw) {
  const name = normaliseCardName(raw)
  if (!name) return 'Enter the name to print on your card.'
  if (name.length > LAYERHELLO_NAME_MAX) return `Keep it to ${LAYERHELLO_NAME_MAX} characters or fewer.`
  if (!NAME_PATTERN.test(name)) return 'Use capital letters A to Z and spaces only.'
  return ''
}

/**
 * Validates a cart line's options. Returns { options, summary, extra } with
 * clean values (extra = add-on price per card), or { error }.
 */
export function parseLayerHelloOptions(input) {
  const design = designById(input?.design)
  const style = styleById(input?.style)
  if (!design) return { error: 'Choose a card design.' }
  if (!style) return { error: 'Choose the card colours.' }
  if (!design.groups.includes(style.group)) return { error: design.groupNote }
  const letters = contrastColours(style.id).find(c => c.id === input?.letters)
  if (!letters) return { error: 'Choose a letter colour that differs from the card.' }
  const nameError = cardNameError(input?.name)
  if (nameError) return { error: nameError }
  const name = normaliseCardName(input.name)

  const options = { design: design.id, style: style.id, letters: letters.id, name }
  let summary = `${design.label} design · ${style.label} · Letters: ${letters.label} · Name: ${name}`
  let extra = 0
  if (input.logo) {
    const logoColour = contrastColours(style.id).find(c => c.id === input.logo.colour)
    if (!LOGO_PATH.test(String(input.logo.path ?? ''))) return { error: 'Upload your logo again.' }
    if (!logoColour) return { error: 'Choose a logo colour that differs from the card.' }
    options.logo = { path: input.logo.path, colour: logoColour.id }
    summary += ` · Logo in ${logoColour.label} (+₹${LAYERHELLO_LOGO_PRICE})`
    extra = LAYERHELLO_LOGO_PRICE
  }
  return { options, summary, extra }
}
