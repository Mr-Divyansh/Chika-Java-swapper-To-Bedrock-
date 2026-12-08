# Technical Architecture

## Detection pipeline

```text
ConnectScreen.startConnecting
  -> configured candidate port?
     -> no: vanilla connection
     -> yes: async GET https://host:port/v1/join (HTTP fallback)
        -> valid 2xx application/json metadata: Chika Bedrock screen
        -> anything else: resume vanilla connection through a one-shot bypass
```

All network work runs on a worker. UI changes and vanilla connection resumption are scheduled on Minecraft's client executor. The detector has no authentication credentials and performs only a read-only request.

## Future playable bridge
Implement Microsoft/Xbox authentication, GameServerToken validation, client key storage and identity assertion signing, WebRTC/ICE/DTLS/SCTP channels, NetherNet data-channel semantics, Bedrock login, and bidirectional Java/Bedrock state translation for chunks, entities, movement, inventory, chat and resources.
