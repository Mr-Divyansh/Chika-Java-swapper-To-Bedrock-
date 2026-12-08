# Roadmap

Current product state: **1.0.1 detection-only**. The requested 2.0.0 bridge is not
implemented and must not be released as playable.

## Milestone 0: Audit and reproducible target
- [x] Audit active Fabric source, tests, CI, Axiom, and Java2Bedrock
- [x] Research current protocol and transport dependencies
- [x] Set Fabric Loader build/metadata minimum to 0.20.1
- [x] Restore `.gitmodules` mappings and verify both submodule gitlinks
- [ ] Decide and test a cross-platform bridge-runtime packaging strategy
- [x] Run Gradle test/build on this branch

## Milestone 1: Java protocol frontend
- [x] Add an isolated loopback Java protocol endpoint for Java 26.1.2 status
- [ ] Integrate Java login/configuration sessions with the Fabric multiplayer flow

## Milestone 2: Bedrock authentication and NetherNet transport
- [x] Add Microsoft device-code auth helper; no password collection or disk token cache
- [ ] Resolve approved/reproducible source for `prismarine-xbox-services`
- [x] Obtain auth chain, GameServerToken, and matching client P-384 key from the auth helper
- [x] Wire authentication to NetherNet setup and clear auth state on teardown
- [x] Add direct HTTP `/v1/join/{networkId}` transport adapter with pin validation
- [x] Delegate server identity/signature verification to `nethernet`; require HTTPS or a configured pin
- [ ] Persistent operator-key storage and user trust UI
- [ ] Live ICE/DTLS/SCTP negotiation and reliable data channel verification
- [x] Add timeout, cancellation, and cleanup handling to the transport adapter
- [x] Transport input validation and pre-cancel tests
- [ ] Microsoft device-code sign-in, auth-token issuance, and live transport tests
- [ ] Live-server transport/auth tests

## Milestone 3: Successful Bedrock login
- [ ] Exact-version protocol negotiation and clear incompatibility failures
- [ ] Login/encryption/resource packs and registry/world initialization
- [ ] Real BDS login and world-entry test

## Milestone 4: World and chunk translation
- [ ] Bedrock world bootstrap and Java registry translation
- [ ] Bidirectional chunk and block-state translation with packet tests

## Milestone 5: Movement and basic gameplay
- [ ] Player position, rotation, jump, and keep-alive synchronization
- [ ] Block breaking, placement, and interaction round trips

## Milestone 6: Blocks, entities, inventory, and chat
- [ ] Entity metadata, spawn, movement, and removal translation
- [ ] Inventory, items, containers, and resource-pack scope
- [ ] Bidirectional chat and command behavior
- [ ] Vanilla Java server regression and translator packet tests

## Milestone 7: Stability and recovery
- [ ] Connection timeout, cancellation, clean disconnect, reconnect, and cleanup tests
- [ ] Real BDS gameplay acceptance tests; record unsupported features

## Milestone 8: Release gate
- [ ] Pass the documented real-server gameplay acceptance tests
- [ ] Verify reconnect, cancellation, disconnect, and failure handling
- [ ] Pin dependencies, publish licenses, and create reproducible platform artifacts
- [ ] Update user documentation and release 2.0.0 only after verification
