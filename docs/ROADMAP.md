# Roadmap

## Phase 0: Foundation
- [x] Fabric 26.1.2 split source sets
- [x] Java 25 build configuration and wrapper
- [x] Mod metadata and supplied icon packaging
- [x] CI build workflow

## Phase 1: NetherNet detection
- [x] Candidate port config
- [x] HTTPS-first / HTTP-fallback GET /v1/join
- [x] Async detection away from render thread
- [x] Vanilla fallback for negative results
- [x] Chika detection screen
- [x] Metadata parser unit tests
- [ ] CI build and test pass
- [ ] Manual BDS 1.26.66.1 test
- [ ] Ordinary Java server regression test

## Phase 2: Authenticated NetherNet client
- [ ] GameServerToken acquisition
- [ ] Client key pair and signed identity assertion
- [ ] Full ICE gathering and SDP signaling
- [ ] Server identity validation and key trust
- [ ] Reliable/unreliable WebRTC data channels

## Phase 3: Bedrock login and world entry
- [ ] Exact-version packet codec
- [ ] Login and encryption
- [ ] Registry and world initialization

## Phase 4: Gameplay
- [ ] Movement, chunks and blocks
- [ ] Entities, items and effects
- [ ] Inventory, crafting and containers
- [ ] Chat, commands and resource packs

## Phase 5: Release
- [ ] Interoperability tests
- [ ] Performance profiling
- [ ] Version compatibility matrix
- [ ] Reproducible releases

A detection-only build is not a completed playable bridge.
