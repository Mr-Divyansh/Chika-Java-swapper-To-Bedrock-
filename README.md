# Chika Java-to-Bedrock Swapper

A client-side Fabric mod for Minecraft Java 26.1.2. Chika detects Bedrock Dedicated Servers exposing the official NetherNet HTTP signaling endpoint. Ordinary Java servers continue through vanilla networking.

## Current release: 1.0.1 - Bedrock detection

This build checks configured candidate ports using `GET /v1/join`. A valid NetherNet metadata response opens a Chika detection screen. A negative, invalid, unavailable or timed-out response resumes vanilla Java connection asynchronously.

**This is not a playable reverse bridge yet.** The Fabric mod does not integrate Microsoft/Xbox authentication, GameServerToken identity assertions, WebRTC/NetherNet channels, Bedrock login, or Java↔Bedrock gameplay translation. The separate `bridge/` development package has an isolated device-code auth helper, but it has not been tested with a real account or connected to the mod. The detection screen says this clearly.

## Target
- Minecraft Java 26.1.2
- Fabric Loader 0.20.1+
- Java 25+
- Bedrock Dedicated Server using NetherNet (initial test target reported as BDS 1.26.66.1)

## Install
1. Install Minecraft Java 26.1.2 with Fabric Loader.
2. Copy `mod/Chika-Java-to-Bedrock-Swapper-1.0.1.jar` into the instance `mods` folder.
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
The Fabric mod build requires JDK 25. The experimental Java protocol frontend tests
require Node.js 24+.

Windows: `gradlew.bat build`

Linux/macOS: `./gradlew build`

The mod JAR is in `mod/` (also generated in `build/libs/`).

Run frontend checks separately from the repository root:

```sh
cd bridge
npm ci
npm test
```

## Security
- Read-only GET to the host and configured port entered by the player.
- HTTPS first, HTTP fallback for servers without valid HTTPS signaling.
- Redirects are disabled and requests have bounded timeouts.
- No Microsoft passwords, access tokens, or player credentials are collected by the detector.

See [docs/ROADMAP.md](docs/ROADMAP.md) for bridge milestones.

Source: https://github.com/Mr-Divyansh/Chika-Java-swapper-To-Bedrock-
By DG2BOSS.
