'use strict'

const assert = require('node:assert/strict')
const { generateKeyPairSync } = require('node:crypto')
const test = require('node:test')
const { openNethernetConnection, validateNethernetOptions } = require('../src/nethernet-transport')

const keyPair = generateKeyPairSync('ec', { namedCurve: 'secp384r1' })
const baseOptions = {
  url: 'https://bedrock.example.test',
  privateKey: keyPair.privateKey,
  token: 'header.payload.signature'
}

test('validates a direct HTTPS NetherNet origin and authenticated identity', () => {
  const result = validateNethernetOptions(baseOptions)
  assert.equal(result.origin, 'https://bedrock.example.test')
  assert.equal(result.privateKey.asymmetricKeyDetails.namedCurve, 'secp384r1')
  assert.equal(result.token, baseOptions.token)
})

test('requires a pinned operator key for plaintext HTTP signaling', () => {
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, url: 'http://bedrock.example.test' }),
    /requires a pinned sha256 server key/
  )

  const serverKey = `sha256:${'a'.repeat(64)}`
  assert.equal(
    validateNethernetOptions({
      ...baseOptions,
      url: 'http://bedrock.example.test',
      serverKey
    }).serverKey,
    serverKey
  )
})

test('rejects server URLs with paths or embedded credentials', () => {
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, url: 'https://user:pass@server.test' }),
    /must be an HTTP\(S\) origin/
  )
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, url: 'https://server.test/join' }),
    /must be an HTTP\(S\) origin/
  )
})

test('rejects non-P-384 private keys and malformed tokens', () => {
  const p256 = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, privateKey: p256.privateKey }),
    /must use the P-384 curve/
  )
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, token: 'not-a-jwt' }),
    /GameServerToken JWT is required/
  )
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, token: '..' }),
    /GameServerToken JWT is required/
  )
})

test('rejects invalid connection timeouts', () => {
  assert.throws(
    () => validateNethernetOptions({ ...baseOptions, responseTimeoutMs: 100 }),
    /responseTimeoutMs must be between/
  )
})

test('an already-aborted request never starts network negotiation', async () => {
  await assert.rejects(
    openNethernetConnection({ ...baseOptions, signal: AbortSignal.abort() }),
    error => error.name === 'AbortError'
  )
})
