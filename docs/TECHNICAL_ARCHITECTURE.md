# Technical Architecture

## Implemented detection pipeline

```text
ConnectScreen.startConnecting
  -> configured candidate port?
     -> no: vanilla connection
     -> yes: async GET https://host:port/v1/join (HTTP fallback)
        -> valid 2xx application/json metadata: Chika Bedrock screen
        -> anything else: resume vanilla connection through a one-shot bypass
```

All network work runs on a worker. UI changes and vanilla connection resumption are
scheduled on Minecraft's client executor. The detector has no authentication
credentials and performs only a read-only request. The detection screen is not a
connection screen.

## Required bridge architecture (not implemented)

```text
Java client
  -> Java protocol frontend (handshake, login, configuration, play)
  -> versioned Java-to-Bedrock semantic translators
  -> Bedrock packet/session layer
  -> authenticated NetherNet HTTP signaling + WebRTC data channel
  -> Bedrock Dedicated Server
```

The return path must translate Bedrock login/world/game packets back to Java. The
frontend must preserve ordinary Java-server behavior and handle cancellation,
timeouts, and teardown. No component in this diagram is currently connected to the
detection screen.

The `bridge/` development package now provides an isolated loopback Java protocol
frontend, a Microsoft device-code auth helper with an in-memory cache, and a direct
NetherNet transport adapter. A session helper wires authentication to the transport
and clears auth state during teardown. The auth helper returns an auth chain,
GameServerToken, and matching P-384 key; plaintext HTTP requires a pinned server key.
This composition is not launched by Fabric and is not connected to Bedrock packet
login. No world/login packet is sent by the frontend.

`bedrock-protocol` has a direct-authenticated Bedrock client path but currently does
not forward direct HTTP signaling configuration to its NetherNet transport wrapper.
`nethernet` has the HTTP signaling and trust primitives; an explicit maintained
integration is needed. Neither library supplies Java-to-Bedrock gameplay translation.
See [DEPENDENCY_RESEARCH.md](DEPENDENCY_RESEARCH.md) and
[IMPLEMENTATION_AUDIT.md](IMPLEMENTATION_AUDIT.md).
