'use strict'

const assert = require('node:assert/strict')
const { once } = require('node:events')
const net = require('node:net')
const test = require('node:test')
const minecraftData = require('minecraft-data')
const minecraftProtocol = require('minecraft-protocol')
const { TARGET_VERSION, createJavaFrontend } = require('../src/java-frontend')

function listen (server) {
  return new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
}

function close (server) {
  return new Promise((resolve, reject) => {
    server.once('close', resolve)
    try {
      for (const client of Object.values(server.clients)) {
        client.socket.destroy()
      }
      server.close()
    } catch (error) {
      reject(error)
    }
  })
}

function writeVarInt (value) {
  const bytes = []
  do {
    let byte = value & 0x7f
    value >>>= 7
    if (value !== 0) byte |= 0x80
    bytes.push(byte)
  } while (value !== 0)
  return Buffer.from(bytes)
}

function readVarInt (buffer, offset = 0) {
  let value = 0
  let position = offset
  let byte
  do {
    if (position >= buffer.length || position - offset >= 5) return null
    byte = buffer[position++]
    value |= (byte & 0x7f) << (7 * (position - offset - 1))
  } while ((byte & 0x80) !== 0)
  return { value, bytes: position - offset }
}

function encodePacket (payload) {
  return Buffer.concat([writeVarInt(payload.length), payload])
}

function readStatusPacket (frame) {
  const packetId = readVarInt(frame)
  if (!packetId || packetId.value !== 0) throw new Error('Unexpected Java status packet')
  const jsonLength = readVarInt(frame, packetId.bytes)
  if (!jsonLength) throw new Error('Incomplete Java status JSON length')
  const start = packetId.bytes + jsonLength.bytes
  if (frame.length < start + jsonLength.value) throw new Error('Incomplete Java status JSON')
  return JSON.parse(frame.subarray(start, start + jsonLength.value).toString('utf8'))
}

function requestStatus (host, port) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port })
    let received = Buffer.alloc(0)
    let settled = false
    socket.setTimeout(3000)
    const finish = (error, value) => {
      if (settled) return
      settled = true
      socket.destroy()
      if (error) reject(error)
      else resolve(value)
    }

    socket.once('error', error => finish(error))
    socket.once('timeout', () => finish(new Error('Timed out waiting for Java status')))
    socket.once('connect', () => {
      const hostBytes = Buffer.from(host, 'utf8')
      const portBytes = Buffer.alloc(2)
      portBytes.writeUInt16BE(port)
      const handshake = Buffer.concat([
        writeVarInt(0),
        writeVarInt(775),
        writeVarInt(hostBytes.length),
        hostBytes,
        portBytes,
        writeVarInt(1)
      ])
      socket.write(encodePacket(handshake))
      socket.write(encodePacket(writeVarInt(0)))
    })
    socket.on('data', data => {
      received = Buffer.concat([received, data])
      const frameLength = readVarInt(received)
      if (!frameLength || received.length < frameLength.bytes + frameLength.value) return
      try {
        finish(null, readStatusPacket(received.subarray(frameLength.bytes, frameLength.bytes + frameLength.value)))
      } catch (error) {
        finish(error)
      }
    })
  })
}

test('the target Java version has protocol data', () => {
  const data = minecraftData(TARGET_VERSION)
  assert.ok(data, `Missing Minecraft data for ${TARGET_VERSION}`)
  assert.equal(data.version.majorVersion, '26.1')
  assert.equal(data.version.version, 775)
})

test('the frontend refuses non-loopback bind addresses', () => {
  assert.throws(
    () => createJavaFrontend({ host: '0.0.0.0' }),
    /only bind to loopback/
  )
})

test('the frontend answers a Java status ping on an ephemeral loopback port', async () => {
  const server = createJavaFrontend()
  await listen(server)

  try {
    const address = server.socketServer.address()
    assert.equal(address.address, '127.0.0.1')
    assert.ok(address.port > 0)

    const status = await requestStatus(address.address, address.port)

    assert.equal(status.version.protocol, 775)
    assert.equal(status.description.text, 'Chika Java protocol frontend')
  } finally {
    await close(server)
  }
})

test('a Java client completes login and configuration before a backend is attached', async () => {
  const server = createJavaFrontend({ onlineMode: false })
  await listen(server)
  let client

  try {
    const address = server.socketServer.address()
    const playerJoined = once(server, 'playerJoin', { signal: AbortSignal.timeout(5000) })
    client = minecraftProtocol.createClient({
      host: address.address,
      port: address.port,
      username: 'ChikaProtocolTest',
      auth: 'offline',
      version: TARGET_VERSION
    })
    client.on('error', () => {})

    const [session] = await playerJoined
    assert.equal(session.username, 'ChikaProtocolTest')
    assert.equal(session.state, 'play')

    session.socket.destroy()
    client.socket.destroy()
  } finally {
    client?.socket?.destroy()
    await close(server)
  }
})
