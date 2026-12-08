# Protocol Compatibility

Java target: Minecraft 26.1.2, Fabric Loader 0.20.1+, Java 25+.

Bedrock target: BDS with NetherNet HTTP signaling. The user's initial test server was reported as 1.26.66.1. The detector does not yet decode Bedrock gameplay packets.

Mojang's NetherNet guide documents GET /v1/join as a capability check. A successful 2xx application/json response contains metadata such as name, protocol, version, level, players, maxPlayers and gameType. A successful capability check does not mean authentication or game login has completed.
