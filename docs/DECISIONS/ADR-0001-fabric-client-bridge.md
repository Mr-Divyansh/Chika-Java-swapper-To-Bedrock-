# ADR-0001: Client-side Fabric mod

Status: Accepted.

Start as a client-only Fabric mod for Java 26.1.2. Intercept only the connection attempt to configured candidate ports, probe the official NetherNet capability endpoint asynchronously, and resume the normal Java path if detection is negative. Keep the full authenticated WebRTC bridge as a separately tested milestone.
