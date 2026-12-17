import test from 'node:test'
import assert from 'node:assert/strict'
import { amountInWords } from '../src/lib/orderText.js'

test('invoice amounts read out in Indian-system words', () => {
  assert.equal(amountInWords(375), 'Indian Rupees Three Hundred Seventy-Five Only')
  assert.equal(amountInWords(0), 'Indian Rupees Zero Only')
  assert.equal(amountInWords(1089), 'Indian Rupees One Thousand Eighty-Nine Only')
  assert.equal(amountInWords('489.50'), 'Indian Rupees Four Hundred Eighty-Nine and Fifty Paise Only')
  assert.equal(amountInWords(100000), 'Indian Rupees One Lakh Only')
  assert.equal(amountInWords(12345678), 'Indian Rupees One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight Only')
  assert.equal(amountInWords(19.999), 'Indian Rupees Twenty Only')
})
