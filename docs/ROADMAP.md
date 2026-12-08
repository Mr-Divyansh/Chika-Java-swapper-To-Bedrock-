# Roadmap

Current product state: **1.0.1 detection-only**. The requested 2.0.0 bridge is not
implemented and must not be released as playable.

## Milestone 0: Audit and reproducible target
- [x] Audit active Fabric source, tests, CI, Axiom, and Java2Bedrock
- [x] Research current protocol and transport dependencies
- [x] Set Fabric Loader build/metadata minimum to 0.20.1
- [ ] Repair or remove the unresolved Axiom submodule gitlink
- [ ] Decide and test a cross-platform bridge-runtime packaging strategy
- [x] Run Gradle test/build on this branch

## Milestone 1: Authenticated Bedrock transport
- [ ] Microsoft device-code flow; no password collection
- [ ] GameServerToken and matching client P-384 key
- [ ] Direct HTTP `/v1/join/{networkId}` offer/answer integration
- [ ] Server identity/signature validation and explicit trust/pinning
- [ ] ICE, DTLS, SCTP, reliable data channel, timeout, cancellation, teardown
- [ ] Unit and live-server transport/auth tests

## Milestone 2: Bedrock login and world state
- [ ] Exact-version protocol negotiation and clear incompatibility failures
- [ ] Login/encryption/resource packs and registry/world initialization
- [ ] Real BDS login and world-entry test

## Milestone 3: Java frontend and translation
- [ ] Java handshake, status, login, configuration, play, keep-alive, disconnect
- [ ] Bidirectional world/chunk, movement, block, entity, and chat translation
- [ ] Inventory, items, interactions, commands, and resources by declared scope
- [ ] Vanilla Java server regression and translator packet tests

## Milestone 4: Release gate
- [ ] Pass the documented real-server gameplay acceptance tests
- [ ] Verify reconnect, cancellation, disconnect, and failure handling
- [ ] Pin dependencies, publish licenses, and create reproducible platform artifacts
- [ ] Update user documentation and release 2.0.0 only after verification
