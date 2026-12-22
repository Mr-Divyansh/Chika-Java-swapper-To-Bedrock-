# Chika Java-to-Bedrock Swapper

A React and Express web application rewritten from the Chika Java-to-Bedrock Swapper Fabric mod (`Mr-Divyansh/Chika-Java-swapper-To-Bedrock-`).

## What is included

- **NetherNet Detector (`POST /api/probe`)**: Performs read-only `GET /v1/join` checks using HTTPS first with HTTP fallback, redirects disabled, bounded timeouts (`200–1500 ms`), and strict `application/json` metadata validation (`name`, `version`, and `protocol > 0`).
- **Candidate Port Bypass**: Only ports listed in `probe-ports` are probed when detection is enabled. Other ports (such as standard Java `25565`) immediately return a vanilla Java bypass result.
- **Bedrock Detected Screen**: Displays the detected server name, Bedrock version, protocol number, address/port, world name, players, game type, probe trace, and the detection-only warning.
- **Configuration (`chika-java-swapper.properties`)**: Toggle detection, edit comma-separated candidate ports with validation warnings, adjust the bounded request timeout, import existing `.properties` files, or copy/download the generated file. Settings, saved servers, and recent checks persist in `localStorage`.
- **Parser Verification Suite**: Ports all 5 unit tests from `BedrockNetherNetDetectorTest.java` alongside an interactive sandbox for testing custom HTTP responses.
- **Compatibility & Roadmap**: Documents target versions, detection pipeline, security model, and remaining bridge milestones.

## What is not implemented yet

This release is a **detection prototype only**, matching the original repository. Microsoft/Xbox authentication, `GameServerToken` acquisition, client identity assertions, WebRTC/NetherNet channels, Bedrock login, and Java↔Bedrock gameplay translation are not implemented yet.

## Development

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript type checking (tsc --noEmit)
npm run build    # Builds production frontend assets into dist/
npm start        # Runs the production Express server on port 3000
```

## Security

- Read-only `GET /v1/join` requests only to the host and configured candidate port you enter.
- Blocks link-local metadata addresses, redirects, and oversized response payloads.
- Collects no Microsoft passwords, access tokens, or player credentials.

Original author: DG2BOSS · Repository owner: Mr. Divyansh ([Mr-Divyansh/Chika-Java-swapper-To-Bedrock-](https://github.com/Mr-Divyansh/Chika-Java-swapper-To-Bedrock-)).
