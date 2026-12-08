'use strict'

const assert = require('node:assert/strict')
const { createPublicKey } = require('node:crypto')
const test = require('node:test')
const { createBedrockAuthSession, createEphemeralAuthCache } = require('../src/bedrock-auth')

test('ephemeral auth cache supports isolated partial updates and reset', async () => {
  const cache = createEphemeralAuthCache()
  const first = cache.factory({ username: 'session-one', cacheName: 'xbl' })
  const second = cache.factory({ username: 'session-two', cacheName: 'xbl' })

  await first.setCached({ token: 'first-token' })
  await first.setCachedPartial({ refreshed: true })

  assert.deepEqual(await first.getCached(), { token: 'first-token', refreshed: true })
  assert.deepEqual(await second.getCached(), {})

  await first.reset()
  assert.deepEqual(await first.getCached(), {})
})

test('device-code auth creates a matching P-384 identity and clears its cache on close', async () => {
  let observed
  let authCache
  const session = await createBedrockAuthSession({
    onDeviceCode: () => {},
    authflowFactory: (username, cacheFactory, options, callback) => {
      observed = { username, options, callback }
      authCache = cacheFactory({ username, cacheName: 'bed' })
      return {
        async getMinecraftBedrockToken (publicKey, config) {
          observed.publicKey = publicKey
          observed.config = config
          await authCache.setCached({ refreshToken: 'memory-only' })
          return { chain: ['signed-chain-entry'], token: 'header.payload.signature' }
        }
      }
    }
  })

  assert.equal(observed.options.flow, 'live')
  assert.equal(observed.options.deviceType, 'Nintendo')
  assert.equal(observed.options.authTitle, '00000000441cc96b')
  assert.equal(Object.prototype.hasOwnProperty.call(observed.options, 'password'), false)
  assert.deepEqual(observed.config, { version: '1.26.66.1' })
  assert.equal(typeof observed.callback, 'function')
  assert.equal(
    createPublicKey(session.privateKey).export({ format: 'der', type: 'spki' }).toString('base64'),
    observed.publicKey
  )
  assert.equal(session.privateKey.asymmetricKeyDetails.namedCurve, 'secp384r1')
  assert.equal(session.gameServerToken, 'header.payload.signature')
  assert.deepEqual(session.chain, ['signed-chain-entry'])

  session.close()
  session.close()
  assert.deepEqual(await authCache.getCached(), {})
})

test('device-code auth rejects missing callback and malformed version without network access', async () => {
  await assert.rejects(
    createBedrockAuthSession(),
    /onDeviceCode callback is required/
  )
  await assert.rejects(
    createBedrockAuthSession({ onDeviceCode: () => {}, bedrockVersion: 'latest' }),
    /version in the 1\.x format/
  )
})

test('incomplete authentication results are rejected and temporary cache is cleared', async () => {
  let authCache
  await assert.rejects(
    createBedrockAuthSession({
      onDeviceCode: () => {},
      authflowFactory: (username, cacheFactory) => {
        authCache = cacheFactory({ username, cacheName: 'bed' })
        return {
          async getMinecraftBedrockToken () {
            await authCache.setCached({ refreshToken: 'memory-only' })
            return { chain: [], token: '' }
          }
        }
      }
    }),
    /incomplete Bedrock identity/
  )
  assert.deepEqual(await authCache.getCached(), {})
})

test('prismarine-auth debug output is suppressed during auth and restored afterward', async () => {
  const debug = require('debug')
  const authDebug = debug('prismarine-auth')
  const previousNamespaces = debug.disable()
  const previousLog = debug.log
  const output = []
  debug.enable('prismarine-auth')
  debug.log = (...args) => output.push(args.join(' '))

  try {
    await createBedrockAuthSession({
      onDeviceCode: () => {},
      authflowFactory: () => ({
        async getMinecraftBedrockToken () {
          authDebug('sensitive-token')
          return { chain: ['signed-chain-entry'], token: 'header.payload.signature' }
        }
      })
    })
    authDebug('debug-restored')
    assert.equal(output.length, 1)
    assert.match(output[0], /prismarine-auth debug-restored$/)
  } finally {
    debug.log = previousLog
    debug.enable(previousNamespaces)
  }
})
