# Dependency and Protocol Research

**Research date:** 2026-12-09  
**Scope:** Candidate Java and Bedrock protocol components for the requested Java
26.1.2 ↔ Bedrock Dedicated Server 1.26.66.1 bridge.

## Findings

PrismarineJS has maintained protocol codecs and an actively maintained NetherNet
transport. These are useful implementation components, but none is a complete
Java-to-Bedrock gameplay translator. The bridge still needs a Java frontend, a
Bedrock session, and explicit bidirectional packet/state conversion.

## Candidate dependencies

| Package | Version checked | License | Runtime | Relevant capability | Gap for Chika |
|---|---:|---|---|---|---|
| [`bedrock-protocol`](https://github.com/PrismarineJS/bedrock-protocol) | 3.61.0 | MIT | Node.js >=24 | Bedrock packet schemas/serialization, login/encryption, Microsoft auth integration, RakNet and NetherNet options. Current package metadata depends on `nethernet` `^1.1.2`. | It is not a Java translator. Its NetherNet wrapper currently passes network ID, host, and WebRTC backend, but does not pass the direct HTTP signaling options exposed by `nethernet`; the BDS `/v1/join` route therefore needs an adapter or upstream/package change. |
| [`CloudburstMC/Protocol`](https://github.com/CloudburstMC/Protocol) | `3.0.0.Beta14-SNAPSHOT` | Apache-2.0 | Java | Maintained Bedrock codec; source includes protocol 2225 mapped to Bedrock 1.26.60. Its connection module documents RakNet client/server sessions. | Codec/connection library only: no Java protocol translation or NetherNet client signaling in this artifact. |
| [`nethernet`](https://github.com/PrismarineJS/node-nethernet) | 1.1.2 | MIT | Node.js >=24 | WebRTC NetherNet transport, direct HTTP(S) signaling, client identity assertion signing, server assertion/fingerprint verification, and explicit trust pin/approval hooks. Uses Werift 0.24.4 by default. | Does not obtain Microsoft credentials or interpret Bedrock packets. The caller must supply the authenticated token and matching P-384 key. |
| [`prismarine-auth`](https://github.com/PrismarineJS/prismarine-auth) | 3.1.1 | MIT | Node.js package | Microsoft device-code flow, Xbox/XSTS authentication, Bedrock auth chain, and multiplayer token generation. | Chika's helper uses an in-memory cache and does not request passwords. No real Microsoft account/token issuance test has been run; this is not a Bedrock protocol translator. |
| [`minecraft-protocol`](https://github.com/PrismarineJS/node-minecraft-protocol) | 1.68.0 | BSD-3-Clause | Node.js >=22 | Java protocol client/server packet parsing and serialization, login/encryption and status support. Its documentation lists Java 26.1 support. | It does not translate Java packets to Bedrock packets or provide a tested Chika proxy. Exact Java 26.1.2 client/proxy interoperation still needs tests. |
| [`minecraft-data`](https://github.com/PrismarineJS/minecraft-data) | 3.119.0 | MIT | Node.js package | Protocol/version metadata and generated packet schemas used by the above libraries. Its current Java protocol data maps 26.1.2 to protocol 775; Bedrock protocol data maps 1.26.60 to protocol 2225. | Data availability is not proof of a functioning connection or complete gameplay translation. |
| [`ViaProxy` + `ViaBedrock`](https://github.com/ViaVersion/ViaProxy) | ViaProxy source references `ViaBedrock 0.0.32-20261030.114258-1` | GPL-3.0 | Java | Explicit Java-client-to-Bedrock proxy; ViaProxy's README lists Java clients through 26.3, Bedrock 1.26.60 (WIP), and its `BedrockProxyConnection` uses Java NetherNet HTTP client signaling plus Xbox account tokens. | ViaBedrock calls itself early-stage/not for regular use; its feature list leaves inventory translation incomplete. Target 1.26.66.1 is not verified. GPL distribution obligations also conflict with shipping it inside the current MIT Chika artifact without a deliberate licensing plan. |

Versions, licenses, and engine requirements above were checked against npm package
metadata on the research date. Pin exact versions and commit the lockfile before
integrating; do not depend on floating `latest` tags.

## NetherNet authentication and signaling

Mojang's [NetherNet HTTP signaling guide](https://github.com/Mojang/bedrock-protocol-docs/blob/main/additional_docs/NetherNetOnboardingGuide.md)
defines a metadata `GET /v1/join` and an SDP offer `POST /v1/join/{networkId}`.
The authenticated offer includes a `GameServerToken` and a detached signature that
binds the player identity to the WebRTC DTLS fingerprint. The server answer must also
contain a verifiable operator identity and signed fingerprint.

The `nethernet` 1.1.2 HTTP client supports HTTPS certificate validation and server-key
pinning. For plaintext HTTP, it requires a configured server key or an explicit
application approval callback; it does not silently trust an unknown key. Chika must
provide a user-visible trust decision and secure pin storage before enabling that
route. The token and private key are supplied by an authentication layer and must not
be logged.

The current `bedrock-protocol` wrapper supports LAN and Minecraft-services signaling,
but its `NethernetClient` construction does not forward the `http` option needed for
the direct BDS HTTP mode. Passing `signalling: "services"` is not a replacement for a
known server's `/v1/join` HTTP exchange: it requires a services session and network
ID. Chika now has a separate direct `nethernet` adapter that accepts an authenticated
token and key; Bedrock packet serialization/login is still not wired to that
connection. Runtime monkey-patching of an installed dependency remains unacceptable.

An installation attempt for `bedrock-protocol` 3.61.0 also failed because its npm
metadata pins `prismarine-xbox-services` to a GitHub commit rather than a registry
release, while this environment disables Git-based package fetching. No workaround or
substitute was used. This is a dependency reproducibility blocker that must be resolved
through an approved, maintained dependency source before the Bedrock layer can be
integrated. The npm registry currently returns 404 for `prismarine-xbox-services`,
and `bedrock-protocol` 3.61.0 remains the published latest package with the same
GitHub commit dependency. No approved registry release was found.

The separately pinned `prismarine-auth` 3.1.1 dependency is available from the npm
registry. Chika's development helper now prepares device-code authentication, an
in-memory token cache, the Bedrock auth chain, a multiplayer token, and a matching
P-384 client key. A session wrapper wires those outputs into the NetherNet adapter
and clears its cache at teardown. Its real account flow, token issuance, and server
connection have not been tested; it does not unblock installation of
`bedrock-protocol` or establish server compatibility.

## Java-native alternative

ViaProxy is the strongest maintained reverse-bridge candidate found: it explicitly
connects Java clients to Bedrock servers, and its current Bedrock backend uses
`NetherNetHTTPClientSignaling`, `MinecraftAuth`, and `ViaBedrock`. ViaProxy's README
lists Java 26.1.2 within its supported client range and Bedrock 1.26.60 as work in
progress. Cloudburst's `Bedrock_v2225` source maps protocol 2225 to 1.26.60, but that
does not prove compatibility with the user's 1.26.66.1 server.

It is not a drop-in Chika dependency: ViaProxy is a standalone GPL-3.0 application,
ViaBedrock is explicitly early-stage, client/server-authoritative inventory support
is unchecked, and Chika is currently MIT. Embedding it would require a deliberate
GPL-compatible distribution plan and a new Fabric integration layer. ViaFabricPlus
is a Fabric client mod for Java 26.1.2, but its current README lists Bedrock 1.26.20
with missing features, so it does not establish support for this target either.

## Compatibility matrix

| Side | Requested target | Research evidence | Status |
|---|---|---|---|
| Java client | 26.1.2 | `minecraft-data` lists protocol 775 for 26.1.2; `minecraft-protocol` documents support for Java 26.1. | Candidate schema/protocol support; not tested with a real Java 26.1.2 client through Chika. |
| Fabric Loader | 0.20.1+ | Project files initially specified 0.19.3; this branch now declares 0.20.1. | Build verification pending. |
| Java runtime | 25+ | Gradle compile target is Java 25. | Build configuration target; game launch still needs runtime verification. |
| Bedrock server | 1.26.66.1 | This is the user's requested server version. It is not a distinct entry in the reviewed current `minecraft-data` Bedrock protocol list. | Exact server patch not verified. |
| Bedrock wire protocol | 2225 | Current `minecraft-data` maps protocol 2225 to Bedrock 1.26.60. User-provided server information has reported protocol 2225. | Matching protocol is promising but does not establish exact patch/server interoperability. |
| NetherNet | HTTP `/v1/join` | Mojang guide specifies HTTP metadata and SDP signaling; `nethernet` 1.1.2 implements the client HTTP signaling/trust path. | Not integrated into Chika or wired through current `bedrock-protocol` wrapper. |

**No exact-version end-to-end compatibility is claimed.** In particular, a protocol
number match does not prove that the target server's authentication policy, packet
schemas, or gameplay behavior are compatible.

## Java-to-Bedrock translation

`bedrock-protocol` and `minecraft-protocol` parse and serialize their respective
protocols. They do not provide cross-edition semantic translation. Chika must map
different login/configuration models, world registries, block-state palettes, chunk
formats, entity metadata, item/inventory models, interactions, movement, chat, and
resource packs. Unsupported or lossy mappings need explicit behavior and tests; a
successful socket or login event is not gameplay acceptance.

## Licensing and packaging

The listed candidates are MIT or BSD-3-Clause. Preserve notices and review transitive
licenses before distribution. The Node runtime requirement is a material packaging
decision: the current Fabric mod has no Node runtime, subprocess lifecycle, signed
platform binaries, or cross-platform bundle. Do not make installation depend on a
developer having Node installed. Decide whether to embed/package the runtime or select
a JVM implementation before promising a distributable mod JAR.

## References

- [bedrock-protocol](https://github.com/PrismarineJS/bedrock-protocol)
- [node-nethernet](https://github.com/PrismarineJS/node-nethernet)
- [minecraft-protocol](https://github.com/PrismarineJS/node-minecraft-protocol)
- [minecraft-data Java protocol versions](https://github.com/PrismarineJS/minecraft-data/blob/master/data/pc/common/protocolVersions.json)
- [minecraft-data Bedrock protocol versions](https://github.com/PrismarineJS/minecraft-data/blob/master/data/bedrock/common/protocolVersions.json)
- [Mojang NetherNet HTTP signaling guide](https://github.com/Mojang/bedrock-protocol-docs/blob/main/additional_docs/NetherNetOnboardingGuide.md)
- [CloudburstMC Bedrock Protocol](https://github.com/CloudburstMC/Protocol)
- [ViaProxy](https://github.com/ViaVersion/ViaProxy)
- [ViaBedrock](https://github.com/RaphiMC/ViaBedrock)
- [ViaFabricPlus](https://github.com/ViaVersion/ViaFabricPlus)
