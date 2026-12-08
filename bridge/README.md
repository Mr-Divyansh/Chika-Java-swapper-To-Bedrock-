# Java Protocol Frontend Development Component

This isolated component uses `minecraft-protocol` to provide a loopback-only Java
26.1.2 protocol endpoint, `prismarine-auth` for Microsoft device-code authentication,
and `nethernet` for direct HTTP signaling/WebRTC transport. It is a development
milestone, not a playable bridge and not yet launched by the Fabric mod.

The Java endpoint supports protocol-library status handling and local login/config
tests. The auth helper uses Microsoft's device-code flow, never accepts a password,
keeps token caches in memory, and creates a matching P-384 key. It emits the auth
chain and GameServerToken expected by the transport adapter. The session helper wires
device-code auth to the adapter and releases auth state on connection teardown. The
adapter requires HTTPS or an explicit pinned server key for HTTP and delegates
signaling identity/fingerprint verification to `nethernet`. This composition has only
been tested with injected auth/transport fixtures; real account sign-in and live
signaling remain untested. Bedrock packet serialization/login, Java session
association, world initialization, packet translation, and Minecraft client
integration are not present. It does not send a simulated world or report a
successful Bedrock login.

Run its local tests with Node.js 24 or newer:

```powershell
cd bridge
npm ci
npm test
```

The server is restricted to `127.0.0.1` or `::1`; do not expose this development
component on a public interface. Online-mode authentication remains enabled by
default. Tests must use an explicit local-only setup and do not prove Microsoft or
Bedrock authentication. Device-code UI must display the callback data directly to
the user without logging it.
