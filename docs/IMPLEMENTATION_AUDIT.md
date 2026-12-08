# Chika Implementation Audit

**Audit date:** 2026-12-09  
**Audited branch:** `feat/bridge-2.0-audit`  
**Release status:** 1.0.1 is detection-only. A playable 2.0.0 bridge is not implemented.

## Summary

The current Fabric mod detects a NetherNet HTTP metadata endpoint and displays its
metadata. It does not open a NetherNet transport, authenticate a player, log into a
Bedrock server, or translate Java gameplay. No existing component provides a working
Java-to-Bedrock bridge.

## Existing working features

- Fabric client entrypoint loads port and timeout configuration.
- `ConnectScreenMixin` leaves non-configured ports on vanilla networking.
- Configured ports are probed asynchronously using HTTPS first and HTTP fallback.
- The probe uses a read-only `GET /v1/join`, disallows redirects, and does not send
  player credentials.
- Valid metadata opens a detection-only screen; a failed/negative probe resumes the
  vanilla connection.
- Metadata parser tests cover valid responses and common invalid responses.
- Gradle has Java 25 compilation, Fabric Loom, JUnit 5, and CI workflows.

## Broken, incomplete, and missing functionality

| Area | Finding |
|---|---|
| Client integration | The screen has only a return action. It cannot initiate a bridge session or cancel one. |
| Authentication | No Microsoft/Xbox device-code flow, GameServerToken, XUID mapping, token expiry handling, or secure credential lifecycle exists. |
| NetherNet | No WebRTC peer, ICE gathering, DTLS/SCTP data channel, authenticated SDP offer, or server identity trust/pinning exists in Chika. |
| Bedrock login | No Bedrock login, encryption handshake, resource-pack flow, registry negotiation, or world initialization exists. |
| Java frontend | No Java protocol server/proxy accepts the client handshake, login, configuration, or play states. |
| Translation | No packet mapping exists for chunks, block states, movement, entities, inventory, chat, interactions, or disconnects. |
| Testing | Five tests exercise detection metadata parsing. `ProtocolTranslationTest` is empty. There are no transport, auth, login, translator, lifecycle, Java regression, or real BDS integration tests. |
| Compatibility | At audit start the source metadata and Gradle dependency declared Fabric Loader 0.19.3; this branch now declares 0.20.1, pending build verification. The exact BDS patch string 1.26.66.1 is not listed by the reviewed Bedrock protocol dataset; protocol 2225 is listed for 1.26.60, which is not proof of patch-level interoperability. |
| Build/repository | `git submodule status` fails because there is no `.gitmodules` mapping for the tracked `Axiom` path. The current checkout contains files, but a clean clone cannot resolve that gitlink reproducibly. |
| CI | Existing workflows run Gradle tests/build only. They do not install or validate a bridge runtime, test Java packet negotiation, or run against a real Bedrock server. |
| Release | The packaged 1.0.1 JAR is detection-only. No 2.0.0 JAR or release should be produced until the gameplay acceptance criteria pass. |

## Existing experimental projects

### Axiom

The local Axiom proxy binds a Java TCP listener and Bedrock UDP socket, but its Java
handler only copies bytes to a configured Java upstream. Its Bedrock datagram handler
logs the packet and returns successfully without processing it. The JWT helper returns
a literal `placeholder_sig`, so it is not valid authentication code and must not be
used for production. Axiom is not a usable bridge as-is.

### Java2Bedrock

Its status file says real runtime development has not started. Java listener,
connection/session management, packet framing, encryption/authentication, packet
serialization, and both translation directions remain unchecked. Its tooling and
mapping generation are not evidence of a working runtime.

## Security findings

- The existing detector sends no credentials and performs no write operation. Its
  configured-port restriction and redirect rejection limit the probe scope.
- The probe's HTTP fallback is acceptable only for public metadata discovery. It must
  not be reused to send authentication tokens or SDP without authenticated server
  identity verification.
- No trust-on-first-use prompt, persistent operator-key pin, identity assertion
  validation, or server-key mismatch handling exists in the mod.
- No credentials are currently stored. A future MSA flow must avoid passwords,
  protect its token cache, redact tokens and private keys from logs, and support
  cancellation and expiry.
- Axiom's placeholder JWT signer is a release blocker, not a component to adapt.

## Build and dependency findings

- Java 25 is the configured compile target.
- The current Gradle project has no Node/JavaScript dependency manifest or runtime
  packaging. The researched NetherNet and Bedrock libraries require Node.js 24+.
- The Gradle CI workflows have no real-server integration environment.
- A clean source checkout needs the broken submodule mapping resolved or the relevant
  projects vendored/removed before their contents can be relied upon by CI.

## Implementation plan

1. **Make the target reproducible:** align loader metadata with 0.20.1+, repair
   dependency/repository provenance, pin bridge dependency versions, and define how
   the runtime will be distributed on supported operating systems.
2. **Implement authenticated NetherNet transport:** acquire a GameServerToken with
   supported device-code auth; sign the client identity assertion; perform direct
   `/v1/join/{networkId}` signaling; verify the server assertion and require
   HTTPS or explicit/persisted operator-key approval for plaintext HTTP. Add timeout,
   cancellation, error, and retry tests.
3. **Implement and test Bedrock login:** negotiate the declared Bedrock protocol,
   complete login/encryption/resource-pack handling, and pass a real-server login
   test before claiming world entry.
4. **Implement the Java frontend:** handle handshake, status, login, configuration,
   play, keep-alive, disconnect, and Java session identity without changing ordinary
   Java-server behavior.
5. **Add versioned translators:** begin with world initialization/chunks, movement,
   blocks, interactions, entities, and chat; add inventory and other features only
   with packet-level tests and explicit compatibility status.
6. **Validate and release:** run Java-server regression tests, transport/auth/login
   suites, and real Bedrock Dedicated Server gameplay acceptance tests. Only then
   bump to 2.0.0, package the JAR/runtime, and consider merging to `main`.

The exact-version real-server test and a Microsoft-authenticated test account are
external prerequisites. No test in this audit claims that either has passed.
