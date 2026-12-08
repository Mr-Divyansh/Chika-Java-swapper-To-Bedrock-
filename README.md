# Chika Java-to-Bedrock Swapper

A client-side Fabric mod for Minecraft Java 26.1.2. Chika detects Bedrock Dedicated Servers exposing the official NetherNet HTTP signaling endpoint. Ordinary Java servers continue through vanilla networking.

## Current release: 1.0.0 - Bedrock detection

This build checks configured candidate ports using `GET /v1/join`. A valid NetherNet metadata response opens a Chika detection screen. A negative, invalid, unavailable or timed-out response resumes vanilla Java connection asynchronously.

**This is not a playable reverse bridge yet.** Microsoft/Xbox authentication, GameServerToken, client identity assertions, WebRTC/NetherNet channels, Bedrock login, and Java↔Bedrock gameplay translation are not implemented. The detection screen says this clearly.

## Target
- Minecraft Java 26.1.2
- Fabric Loader 0.20.1+
- Java 25+
- Bedrock Dedicated Server using NetherNet (initial test target reported as BDS 1.26.66.1)

## Install
1. Install Minecraft Java 26.1.2 with Fabric Loader.
2. Copy `mod/Chika-Java-to-Bedrock-Swapper-1.0.0.jar` into the instance `mods` folder.
3. Start the instance and connect through the normal multiplayer screen.

The supplied logo is packaged as the mod icon for Fabric's mod list.

## Configuration
Chika creates `config/chika-java-swapper.properties` on first launch:

```properties
enabled=true
probe-ports=19132,19151
timeout-millis=700
```

Add any custom Bedrock signaling port to `probe-ports`. Only configured ports are probed. Ordinary Java destinations on other ports are not touched. A non-Bedrock server on a configured candidate port may have a short asynchronous probe delay; the render thread is never blocked.

## Build
Requires JDK 25.

Windows: `gradlew.bat build`

Linux/macOS: `./gradlew build`

The mod JAR is in `mod/` (also generated in `build/libs/`).

## Security
- Read-only GET to the host and configured port entered by the player.
- HTTPS first, HTTP fallback for servers without valid HTTPS signaling.
- Redirects are disabled and requests have bounded timeouts.
- No Microsoft passwords, access tokens, or player credentials are collected by the detector.

See [docs/ROADMAP.md](docs/ROADMAP.md) for bridge milestones.

Source: https://github.com/Mr-Divyansh/Chika-Java-swapper-To-Bedrock-
By DG2BOSS.
