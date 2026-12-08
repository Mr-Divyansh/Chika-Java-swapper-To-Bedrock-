'use strict'

const { generateKeyPairSync, randomUUID } = require('node:crypto')
const path = require('node:path')

const DEFAULT_BEDROCK_VERSION = '1.26.66.1'
const BEDROCK_VERSION_PATTERN = /^1\.\d+(?:\.\d+){0,2}$/
let authDebugQueue = Promise.resolve()

function createEphemeralAuthCache () {
  const entries = new Map()

  return {
    factory: ({ username, cacheName }) => {
      const key = `${username}:${cacheName}`
      return {
        async getCached () {
          return entries.get(key) || {}
        },
        async setCached (value) {
          entries.set(key, value)
        },
        async setCachedPartial (value) {
          entries.set(key, { ...(entries.get(key) || {}), ...value })
        },
        async reset () {
          entries.delete(key)
        }
      }
    },
    clear () {
      entries.clear()
    }
  }
}

function withPrismarineAuthDebugRedacted (operation) {
  const run = authDebugQueue.then(async () => {
    const authEntry = require.resolve('prismarine-auth')
    const debugPath = require.resolve('debug', { paths: [path.dirname(authEntry)] })
    const debug = require(debugPath)
    const previousNamespaces = debug.disable()
    debug.enable(previousNamespaces
      ? `${previousNamespaces},-prismarine-auth`
      : '-prismarine-auth')

    try {
      return await operation()
    } finally {
      debug.enable(previousNamespaces)
    }
  })
  authDebugQueue = run.then(() => undefined, () => undefined)
  return run
}

async function createBedrockAuthSession ({
  onDeviceCode,
  bedrockVersion = DEFAULT_BEDROCK_VERSION,
  authflowFactory
} = {}) {
  if (typeof onDeviceCode !== 'function') {
    throw new TypeError('An onDeviceCode callback is required for Microsoft device-code sign-in')
  }
  if (typeof bedrockVersion !== 'string' || !BEDROCK_VERSION_PATTERN.test(bedrockVersion)) {
    throw new TypeError('bedrockVersion must be a version in the 1.x format')
  }

  const cache = createEphemeralAuthCache()
  const username = randomUUID()
  const keyPair = generateKeyPairSync('ec', { namedCurve: 'secp384r1' })
  const publicKey = keyPair.publicKey.export({ format: 'der', type: 'spki' }).toString('base64')

  try {
    const result = await withPrismarineAuthDebugRedacted(async () => {
      const { Authflow, Titles } = require('prismarine-auth')
      let createFlow = authflowFactory
      if (!createFlow) {
        createFlow = (...args) => new Authflow(...args)
      }

      const authflow = createFlow(
        username,
        cache.factory,
        { flow: 'live', authTitle: Titles.MinecraftNintendoSwitch, deviceType: 'Nintendo' },
        onDeviceCode
      )
      return authflow.getMinecraftBedrockToken(publicKey, { version: bedrockVersion })
    })

    if (!Array.isArray(result?.chain) || result.chain.length === 0 ||
        typeof result.token !== 'string' || result.token.length === 0) {
      throw new Error('Microsoft authentication returned an incomplete Bedrock identity')
    }

    let closed = false
    return {
      privateKey: keyPair.privateKey,
      gameServerToken: result.token,
      chain: result.chain,
      close () {
        if (closed) return
        closed = true
        cache.clear()
      }
    }
  } catch (error) {
    cache.clear()
    throw error
  }
}

module.exports = {
  createBedrockAuthSession,
  createEphemeralAuthCache
}
