# Protocol Compatibility

| Component | Target | Current evidence | Chika status |
|---|---|---|---|
| Java Edition | 26.1.2 | `minecraft-data` maps it to protocol 775; `minecraft-protocol` documents the 26.1 line. | No Java proxy or packet translator. |
| Fabric Loader | 0.20.1+ | Build and mod metadata now declare 0.20.1+. | Build-time requirement only; bridge remains incomplete. |
| Java runtime | 25+ | Gradle compiles with Java 25. | Runtime launch not yet tested for the bridge. |
| Bedrock Dedicated Server | 1.26.66.1 | User-provided target. | Exact patch has not been tested; it is not separately listed in current Bedrock protocol metadata. |
| Bedrock protocol | 2225 | `minecraft-data` lists 2225 for Bedrock 1.26.60. | Same protocol number is a compatibility lead, not proof of 1.26.66.1 support. |
| NetherNet signaling | HTTP `/v1/join` | The detector reads metadata only. | SDP signaling, identity assertions, WebRTC, login, and gameplay are not implemented. |

The target server's successful metadata response does not constitute a Bedrock login.
Exact target compatibility requires an authenticated real-server test through world
entry and the gameplay acceptance cases.
