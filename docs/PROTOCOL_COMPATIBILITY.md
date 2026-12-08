# Protocol Compatibility

| Component | Target | Current evidence | Chika status |
|---|---|---|---|
| Java Edition | 26.1.2 | `minecraft-data` maps it to protocol 775; `minecraft-protocol` documents the 26.1 line. | Isolated loopback frontend answers status and completes a local offline login/configuration handshake; not connected to Bedrock or Fabric. |
| Fabric Loader | 0.20.1+ | Build and mod metadata now declare 0.20.1+. | Build-time requirement only; bridge remains incomplete. |
| Java runtime | 25+ | Gradle compiles with Java 25. | Runtime launch not yet tested for the bridge. |
| Bedrock Dedicated Server | 1.26.66.1 | User-provided target. On 2026-12-08, the specified Aternos `/v1/join` endpoint returned HTTP 200 with `Server not found` and metadata version `26.60`/protocol `2225`. | The actual BDS was unavailable; exact patch and login have not been tested. |
| Bedrock protocol | 2225 | `minecraft-data` lists 2225 for Bedrock 1.26.60. | Same protocol number is a compatibility lead, not proof of 1.26.66.1 support. |
| Microsoft/Xbox auth | Device code | A development helper uses `prismarine-auth` 3.1.1, an in-memory cache, and a generated matching P-384 key; it requests auth using the target version string. | Unit tested with a fake authflow only; no real Microsoft sign-in or token issuance test. |
| NetherNet signaling | HTTP `/v1/join` | A development session helper wires device-code auth to a `nethernet` transport adapter and requires HTTPS or a pinned HTTP server key. | Lifecycle tests use injected fixtures only; live signaling/transport and server interoperability are untested. |
| Alternative Java bridge | ViaProxy + ViaBedrock | Upstream lists Java clients through 26.3 and Bedrock 1.26.60 WIP; Cloudburst codec maps protocol 2225 to 1.26.60. | Not integrated; GPL-3.0 distribution obligations, incomplete inventory support, and exact 1.26.66.1 compatibility remain unresolved. |

The target server's successful metadata response does not constitute a Bedrock login.
Exact target compatibility requires an authenticated real-server test through world
entry and the gameplay acceptance cases.
