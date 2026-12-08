'use strict'

const { createBedrockAuthSession } = require('./bedrock-auth')
const {
  openNethernetConnection,
  validateNethernetDestination
} = require('./nethernet-transport')

function createAbortError () {
  const error = new Error('NetherNet connection cancelled')
  error.name = 'AbortError'
  return error
}

function validateSignal (signal) {
  if (signal !== undefined &&
      (typeof signal.aborted !== 'boolean' ||
        typeof signal.addEventListener !== 'function' ||
        typeof signal.removeEventListener !== 'function')) {
    throw new TypeError('signal must be an AbortSignal')
  }
}

async function createAuthenticatedNethernetSession ({
  url,
  serverKey,
  onDeviceCode,
  bedrockVersion,
  responseTimeoutMs,
  signal,
  authenticate = createBedrockAuthSession,
  connect = openNethernetConnection
} = {}) {
  const destination = validateNethernetDestination(url, serverKey)
  validateSignal(signal)
  if (signal?.aborted) throw createAbortError()
  if (typeof authenticate !== 'function' || typeof connect !== 'function') {
    throw new TypeError('authenticate and connect must be functions')
  }

  const authSession = await authenticate({ onDeviceCode, bedrockVersion })
  let activeAuthSession = authSession
  let transport

  try {
    if (signal?.aborted) throw createAbortError()
    transport = await connect({
      url: destination.origin,
      serverKey: destination.serverKey,
      privateKey: authSession.privateKey,
      token: authSession.gameServerToken,
      responseTimeoutMs,
      signal
    })
  } catch (error) {
    activeAuthSession.close()
    throw error
  }

  let closed = false
  const releaseAuth = () => {
    if (!activeAuthSession) return
    activeAuthSession.close()
    activeAuthSession = null
  }
  const onTransportEnd = () => {
    if (closed) return
    closed = true
    signal?.removeEventListener('abort', onAbort)
    transport.removeListener('disconnect', onTransportEnd)
    transport.removeListener('transportError', onTransportEnd)
    releaseAuth()
  }
  const onAbort = () => session.close('Connection cancelled')
  const session = {
    transport,
    get authChain () {
      return activeAuthSession?.chain || []
    },
    get closed () {
      return closed
    },
    close (reason = 'Connection closed') {
      if (closed) return
      closed = true
      signal?.removeEventListener('abort', onAbort)
      transport.removeListener('disconnect', onTransportEnd)
      transport.removeListener('transportError', onTransportEnd)
      releaseAuth()
      transport.close(reason)
    }
  }

  transport.once('disconnect', onTransportEnd)
  transport.once('transportError', onTransportEnd)
  signal?.addEventListener('abort', onAbort, { once: true })
  return session
}

module.exports = { createAuthenticatedNethernetSession }
