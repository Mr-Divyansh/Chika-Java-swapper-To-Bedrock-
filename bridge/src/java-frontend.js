'use strict'

const minecraftProtocol = require('minecraft-protocol')

const TARGET_VERSION = '26.1.2'
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1'])

function createJavaFrontend ({
  host = '127.0.0.1',
  port = 0,
  onlineMode = true,
  maxPlayers = 1
} = {}) {
  if (!LOOPBACK_HOSTS.has(host)) {
    throw new Error('The development Java frontend may only bind to loopback')
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('port must be an integer from 0 to 65535')
  }
  if (typeof onlineMode !== 'boolean') {
    throw new TypeError('onlineMode must be a boolean')
  }
  if (!Number.isInteger(maxPlayers) || maxPlayers < 1) {
    throw new RangeError('maxPlayers must be a positive integer')
  }

  return minecraftProtocol.createServer({
    host,
    port,
    version: TARGET_VERSION,
    'online-mode': onlineMode,
    maxPlayers,
    motd: 'Chika Java protocol frontend'
  })
}

module.exports = { TARGET_VERSION, createJavaFrontend }
