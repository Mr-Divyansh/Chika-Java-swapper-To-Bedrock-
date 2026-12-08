'use strict'

const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { generateKeyPairSync } = require('node:crypto')
const test = require('node:test')
const { createAuthenticatedNethernetSession } = require('../src/bedrock-session')

function createAuthFixture () {
  const keyPair = generateKeyPairSync('ec', { namedCurve: 'secp384r1' })
  let closed = false
  return {
    session: {
      privateKey: keyPair.privateKey,
      gameServerToken: 'header.payload.signature',
      chain: ['signed-chain-entry'],
      close () {
        closed = true
      }
    },
    isClosed: () => closed
  }
}

function createTransportFixture () {
  const transport = new EventEmitter()
  let closeReason
  transport.close = reason => {
    closeReason = reason
  }
  return {
    transport,
    getCloseReason: () => closeReason
  }
}

test('authenticates before connecting and releases both sessions on close', async () => {
  const auth = createAuthFixture()
  const network = createTransportFixture()
  let connectOptions
  const session = await createAuthenticatedNethernetSession({
    url: 'https://server.example.test/',
    onDeviceCode: () => {},
    authenticate: async () => auth.session,
    connect: async options => {
      connectOptions = options
      return network.transport
    }
  })

  assert.equal(connectOptions.url, 'https://server.example.test')
  assert.equal(connectOptions.privateKey, auth.session.privateKey)
  assert.equal(connectOptions.token, auth.session.gameServerToken)
  assert.deepEqual(session.authChain, ['signed-chain-entry'])
  assert.equal(session.closed, false)

  session.close('test complete')
  session.close()
  assert.equal(auth.isClosed(), true)
  assert.equal(network.getCloseReason(), 'test complete')
  assert.equal(session.closed, true)
  assert.deepEqual(session.authChain, [])
})

test('transport disconnect clears auth state', async () => {
  const auth = createAuthFixture()
  const network = createTransportFixture()
  const session = await createAuthenticatedNethernetSession({
    url: 'https://server.example.test',
    onDeviceCode: () => {},
    authenticate: async () => auth.session,
    connect: async () => network.transport
  })

  network.transport.emit('disconnect', 'remote closed')

  assert.equal(auth.isClosed(), true)
  assert.equal(session.closed, true)
})

test('failed transport setup clears auth state and preserves the failure', async () => {
  const auth = createAuthFixture()
  const failure = new Error('signaling failed')

  await assert.rejects(
    createAuthenticatedNethernetSession({
      url: 'https://server.example.test',
      onDeviceCode: () => {},
      authenticate: async () => auth.session,
      connect: async () => { throw failure }
    }),
    error => error === failure
  )

  assert.equal(auth.isClosed(), true)
})

test('invalid destinations and already-aborted signals do not start authentication', async () => {
  let authStarted = false
  const authenticate = async () => {
    authStarted = true
    return createAuthFixture().session
  }
  const options = {
    onDeviceCode: () => {},
    authenticate,
    connect: async () => createTransportFixture().transport
  }

  await assert.rejects(
    createAuthenticatedNethernetSession({ ...options, url: 'https://server.example.test/path' }),
    /without credentials or a path/
  )
  await assert.rejects(
    createAuthenticatedNethernetSession({
      ...options,
      url: 'https://server.example.test',
      signal: AbortSignal.abort()
    }),
    error => error.name === 'AbortError'
  )
  assert.equal(authStarted, false)
})

test('an abort signal closes an established transport and its auth session', async () => {
  const auth = createAuthFixture()
  const network = createTransportFixture()
  const controller = new AbortController()
  const session = await createAuthenticatedNethernetSession({
    url: 'https://server.example.test',
    onDeviceCode: () => {},
    signal: controller.signal,
    authenticate: async () => auth.session,
    connect: async () => network.transport
  })

  controller.abort()

  assert.equal(auth.isClosed(), true)
  assert.equal(network.getCloseReason(), 'Connection cancelled')
  assert.equal(session.closed, true)
})
