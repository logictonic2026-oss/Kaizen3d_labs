import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAYERHELLO_COLOURS, LAYERHELLO_DESIGNS, LAYERHELLO_STYLES, cardNameError, cardPalette, contrastColours,
  defaultLetterColour, normaliseCardName, parseLayerHelloOptions, styleFitsDesign, styleForDesign,
} from '../supabase/functions/_shared/layerhello.js'

const LOGO = 'logos/0f8fad5b-d9cb-469f-a165-70867728950e.png'
const base = { design: 'wave', style: 'black-red', letters: 'white', name: 'SANJAY PRASATH M' }

test('only red, black, white and blue are printed', () => {
  assert.deepEqual(LAYERHELLO_COLOURS.map(c => c.id), ['red', 'black', 'white', 'blue'])
  const used = new Set(LAYERHELLO_STYLES.flatMap(s => [s.base, s.accent]))
  for (const id of used) assert.ok(LAYERHELLO_COLOURS.some(c => c.id === id), `${id} is not a print colour`)
})

test('offers 3 designs, 4 single-colour cards and 4 multi-colour combinations', () => {
  assert.deepEqual(LAYERHELLO_DESIGNS.map(d => d.id), ['stripes', 'wave', 'line'])
  const single = LAYERHELLO_STYLES.filter(s => s.group === 'single')
  assert.deepEqual(single.map(s => s.label), ['Red', 'Black', 'White', 'Blue'])
  assert.ok(single.every(s => s.base === s.accent))
  const multi = LAYERHELLO_STYLES.filter(s => s.group === 'multi')
  assert.equal(multi.length, 4)
  assert.ok(multi.every(s => s.base !== s.accent))
})

test('letters and logo cannot match the card colour', () => {
  assert.deepEqual(contrastColours('white-blue').map(c => c.id), ['red', 'black', 'blue'])
  assert.equal(defaultLetterColour('white'), 'black')
  assert.equal(defaultLetterColour('blue-white'), 'white')
  assert.match(parseLayerHelloOptions({ ...base, letters: 'black' }).error, /letter colour/)
  assert.match(parseLayerHelloOptions({ ...base, logo: { path: LOGO, colour: 'black' } }).error, /logo colour/)
})

test('preview palette uses the chosen letter and logo colours', () => {
  const p = cardPalette('black-red', 'blue', 'white')
  assert.equal(p.base, '#141414')
  assert.equal(p.accent, '#C8202B')
  assert.equal(p.text, '#1F4FD8')
  assert.equal(p.logo, '#F4F3EF')
  assert.notEqual(cardPalette('black', 'white').accent, '#141414', 'single colour shows a tonal design')
})

test('names are capital letters and spaces only', () => {
  assert.equal(normaliseCardName('  sanjay   prasath m '), 'SANJAY PRASATH M')
  assert.match(cardNameError('   '), /Enter the name/)
  assert.match(cardNameError('A'.repeat(23)), /22 characters/)
  for (const bad of ["D'SOUZA", 'K.R', 'RAVI-K', 'RAVI 2', 'रवि']) {
    assert.match(cardNameError(bad), /capital letters/, bad)
  }
  assert.equal(cardNameError('NAVEEN KUMAR D'), '')
})

test('valid options produce the order line summary, without a logo', () => {
  const result = parseLayerHelloOptions({ ...base, name: 'sanjay prasath m' })
  assert.deepEqual(result.options, base)
  assert.equal(result.summary, 'Wave design · Black + Red · Letters: White · Name: SANJAY PRASATH M')
  assert.equal(result.extra, 0)
})

test('a logo adds ₹189 and its colour to the order line', () => {
  const result = parseLayerHelloOptions({ ...base, logo: { path: LOGO, colour: 'red' } })
  assert.equal(result.extra, 189)
  assert.deepEqual(result.options.logo, { path: LOGO, colour: 'red' })
  assert.match(result.summary, /Logo in Red \(\+₹189\)$/)
})

test('logo paths outside the upload folder are refused', () => {
  for (const path of ['../secret.png', 'logos/x.png', 'logos/0f8fad5b-d9cb-469f-a165-70867728950e.svg', '']) {
    assert.match(parseLayerHelloOptions({ ...base, logo: { path, colour: 'red' } }).error, /Upload your logo/, path)
  }
})

test('stripes are see-through, so only single-colour cards are allowed', () => {
  assert.match(parseLayerHelloOptions({ ...base, design: 'stripes' }).error, /single colour/)
  assert.equal(parseLayerHelloOptions({ ...base, design: 'stripes', style: 'black' }).error, undefined)
})

test('wave cards come in multi-colour only', () => {
  for (const style of ['red', 'black', 'white', 'blue']) {
    assert.match(parseLayerHelloOptions({ ...base, design: 'wave', style, letters: style === 'white' ? 'black' : 'white' }).error, /multi-colour only/, style)
  }
  assert.equal(parseLayerHelloOptions({ ...base, design: 'wave', style: 'white-blue', letters: 'black' }).error, undefined)
})

test('switching design moves to the closest style that design is made in', () => {
  assert.equal(styleForDesign('wave', 'black'), 'black-red')
  assert.equal(styleForDesign('wave', 'white'), 'white-blue')
  assert.equal(styleForDesign('wave', 'blue'), 'blue-white')
  assert.equal(styleForDesign('wave', 'red'), 'black-red')
  assert.equal(styleForDesign('stripes', 'blue-white'), 'blue')
  assert.equal(styleForDesign('line', 'red'), 'red')
  assert.equal(styleForDesign('line', 'black-blue'), 'black-blue')
  for (const d of LAYERHELLO_DESIGNS) for (const s of LAYERHELLO_STYLES) {
    assert.ok(styleFitsDesign(d.id, styleForDesign(d.id, s.id)), `${d.id} / ${s.id}`)
  }
})

test('unknown or missing options are refused', () => {
  assert.match(parseLayerHelloOptions(undefined).error, /design/)
  assert.match(parseLayerHelloOptions({ ...base, style: 'black-orange' }).error, /colours/)
  assert.match(parseLayerHelloOptions({ ...base, letters: 'gold' }).error, /letter colour/)
  assert.match(parseLayerHelloOptions({ ...base, name: '' }).error, /name/)
})

test('cards are 85 x 55 mm landscape and logos fit in 35 x 25 mm', async () => {
  const { LAYERHELLO_CARD_MM, LAYERHELLO_LOGO_MAX_MM } = await import('../supabase/functions/_shared/layerhello.js')
  assert.deepEqual(LAYERHELLO_CARD_MM, { width: 85, height: 55 })
  assert.deepEqual(LAYERHELLO_LOGO_MAX_MM, { width: 35, height: 25 })
  assert.ok(LAYERHELLO_CARD_MM.width > LAYERHELLO_CARD_MM.height)
})
