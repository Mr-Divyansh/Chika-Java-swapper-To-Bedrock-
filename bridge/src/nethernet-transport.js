'use strict'

const { createPrivateKey } = require('node:crypto')
const { EventEmitter } = require('node:events')
const { Client } = require('nethernet')

const DEFAULT_TIMEOUT_MS = 15000
const MAX_TIMEOUT_MS = 60000
const SERVER_KEY_PATTERN = /^sha256:[a-f0-9]{64}$/

function validateNethernetDestination (url, serverKey) {
  if (typeof url !== 'string') throw new TypeError('A NetherNet server URL is required')

  let origin
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:'].includes(parsed.protocol) ||
        parsed.username || parsed.password || parsed.pathname !== '/' ||
        parsed.search || parsed.hash) {
      throw new Error()
    }
    origin = parsed.origin
  } catch {
    throw new TypeError('NetherNet URL must be an HTTP(S) origin without credentials or a path')
  }

  if (origin.startsWith('http:') && !SERVER_KEY_PATTERN.test(serverKey || '')) {
    throw new Error('Plain HTTP signaling requires a pinned sha256 server key')
  }
  if (serverKey !== undefined && !SERVER_KEY_PATTERN.test(serverKey)) {
    throw new TypeError('serverKey must be a sha256 fingerprint in lowercase hex')
  }

  return { origin, serverKey }
}

function validateNethernetOptions ({
  url,
  serverKey,
  privateKey,
  token,
  responseTimeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  const { origin } = validateNethernetDestination(url, serverKey)

  const tokenSegments = typeof token === 'string' ? token.split('.') : []
  if (tokenSegments.length !== 3 || tokenSegments.some(segment => segment.length === 0)) {
    throw new TypeError('A GameServerToken JWT is required')
  }
  if (!Number.isInteger(responseTimeoutMs) ||
      responseTimeoutMs < 1000 || responseTimeoutMs > MAX_TIMEOUT_MS) {
    throw new RangeError(`responseTimeoutMs must be between 1000 and ${MAX_TIMEOUT_MS}`)
  }

  let key
  try {
    key = privateKey?.type === 'private' ? privateKey : createPrivateKey(privateKey)
  } catch {
    throw new TypeError('A valid P-384 client private key is required')
  }
  if (key.type !== 'private' || key.asymmetricKeyType !== 'ec' ||
      key.asymmetricKeyDetails?.namedCurve !== 'secp384r1') {
    throw new TypeError('The client private key must use the P-384 curve')
  }

  return { origin, serverKey, privateKey: key, token, responseTimeoutMs }
}

function openNethernetConnection (options) {
  const config = validateNethernetOptions(options)
  const abortSignal = options.signal
  if (abortSignal !== undefined &&
      (typeof abortSignal.aborted !== 'boolean' ||
        typeof abortSignal.addEventListener !== 'function' ||
        typeof abortSignal.removeEventListener !== 'function')) {
    throw new TypeError('signal must be an AbortSignal')
  }
  if (abortSignal?.aborted) {
    const error = new Error('NetherNet connection cancelled')
    error.name = 'AbortError'
    return Promise.reject(error)
  }

  const client = new Client(0n, undefined, {
    http: {
      url: config.origin,
      ...(config.serverKey ? { serverKey: config.serverKey } : {})
    },
    identity: { privateKey: config.privateKey, token: config.token },
    responseTimeoutMs: config.responseTimeoutMs,
    webrtcBackend: 'werift'
  })

  return new Promise((resolve, reject) => {
    let settled = false
    let timeout

    const cleanup = () => {
      clearTimeout(timeout)
      abortSignal?.removeEventListener('abort', onAbort)
      client.removeListener('error', onError)
      client.removeListener('disconnect', onDisconnect)
      client.removeListener('connected', onConnected)
    }

    const fail = error => {
      if (settled) return
      settled = true
      cleanup()
      client.close('Connection failed')
      reject(error)
    }

    const onError = error => fail(error)
    const onDisconnect = (connectionId, reason) => {
      fail(new Error(`NetherNet connection failed: ${String(reason)}`))
    }
    const onAbort = () => {
      const error = new Error('NetherNet connection cancelled')
      error.name = 'AbortError'
      fail(error)
    }
    const onConnected = connection => {
      if (settled) {
        client.close('Connection cancelled')
        return
      }
      settled = true
      cleanup()

      const session = new EventEmitter()
      session.sendReliable = buffer => {
        if (!Buffer.isBuffer(buffer)) throw new TypeError('NetherNet payload must be a Buffer')
        if (session.closed) throw new Error('NetherNet session is closed')
        connection.send(buffer)
      }
      session.close = reason => {
        if (session.closed) return
        session.closed = true
        client.close(reason)
      }
      session.closed = false

      client.on('encapsulated', (buffer, connectionId) => {
        if (!session.closed) session.emit('packet', buffer, connectionId)
      })
      client.once('disconnect', (connectionId, reason) => {
        if (session.closed) return
        session.closed = true
        session.emit('disconnect', reason)
      })
      client.once('error', error => {
        if (session.closed) return
        session.closed = true
        session.emit('transportError', error)
      })
      resolve(session)
    }

    client.on('error', onError)
    client.once('disconnect', onDisconnect)
    client.once('connected', onConnected)
    abortSignal?.addEventListener('abort', onAbort, { once: true })
    timeout = setTimeout(
      () => fail(new Error('NetherNet connection timed out')),
      config.responseTimeoutMs + 1000
    )

    try {
      client.connect()
    } catch (error) {
      fail(error)
    }
  })
}

module.exports = {
  openNethernetConnection,
  validateNethernetDestination,
  validateNethernetOptions
}
