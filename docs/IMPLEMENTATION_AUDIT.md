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
| Authentication | A development helper now requests Microsoft device-code auth, creates a Bedrock auth chain and multiplayer token, and generates a matching P-384 key. It uses an in-memory cache and does not request passwords. No real sign-in/token issuance, XUID/session mapping, refresh/expiry behavior, cancellation, or Fabric integration has been tested. |
| NetherNet | A Node transport adapter now wraps `nethernet` direct HTTP signaling with a supplied P-384 key/GameServerToken and requires HTTPS or a pinned key for HTTP. It has not connected to a live server and is not integrated with Bedrock login or Fabric. |
| Bedrock login | No Bedrock login, encryption handshake, resource-pack flow, registry negotiation, or world initialization exists. |
| Java frontend | An isolated loopback-only Node protocol endpoint now answers status pings. It is not launched by Fabric, does not yet authenticate and hand off a Java session to Bedrock, and does not provide a playable login/world path. |
| Translation | No packet mapping exists for chunks, block states, movement, entities, inventory, chat, interactions, or disconnects. |
| Testing | Five tests cover detection metadata; Node tests cover Java protocol metadata, loopback binding, status, a local offline login/configuration handshake, auth-cache/session behavior with a fake authflow, and transport input validation. `ProtocolTranslationTest` remains empty. There are no live Microsoft authentication, authenticated transport, Bedrock login, translator, real Java-client, or real BDS gameplay tests. |
| Compatibility | At audit start the source metadata and Gradle dependency declared Fabric Loader 0.19.3; this branch now declares 0.20.1 and its Gradle test/build passed. The exact BDS patch string 1.26.66.1 is not listed by the reviewed Bedrock protocol dataset; protocol 2225 is listed for 1.26.60, which is not proof of patch-level interoperability. |
| Build/repository | The tracked `Axiom` and `Java2Bedrock` gitlinks had no `.gitmodules` mapping. This branch now records their existing public remotes; `git submodule status` confirms both checked-out commits match their recorded gitlinks. |
| CI | Workflows now run the isolated Node frontend tests and Gradle tests/build. They do not validate Fabric integration, Bedrock transport, or a real Bedrock server. |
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
- Auth tokens are held only in the new helper's process-local cache and can be
  cleared when the returned session closes. No password is accepted. Authentication
  still needs a user-facing device-code screen, cancellation, expiry/re-auth handling,
  secure key lifetime management, and real account tests.
- Axiom's placeholder JWT signer is a release blocker, not a component to adapt.

## Build and dependency findings

- Java 25 is the configured compile target.
- A separate Node.js 24+ development package now provides the loopback Java
  protocol frontend and direct NetherNet transport adapter, but neither is launched
  by Fabric and no distributable runtime packaging exists. Bedrock packet login is
  not installed because the upstream package has an unresolved Git-only dependency.
- CI has no real-server integration environment or Fabric-to-Node runtime integration.
- The submodule mappings are now restored from the existing local repository
  remotes. CI still does not fetch or build these submodules.

## Implementation plan

1. **Make the target reproducible:** align loader metadata with 0.20.1+, repair
   dependency/repository provenance, pin bridge dependency versions, and define how
   the runtime will be distributed on supported operating systems.
2. **Implement authenticated NetherNet transport:** integrate the device-code
   auth helper with the transport; sign the client identity assertion; perform direct
   `/v1/join/{networkId}` signaling; verify the server assertion and require HTTPS or
   explicit/persisted operator-key approval for plaintext HTTP. Add live auth,
   timeout, cancellation, error, and retry tests.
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
external prerequisites. On 2026-12-08, the requested Aternos endpoint returned
`Server not found`, so no live BDS session was available. No test in this audit
claims that real Microsoft authentication or Bedrock gameplay has passed.
