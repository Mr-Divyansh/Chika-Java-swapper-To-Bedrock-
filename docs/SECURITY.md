# Security

The detector sends only a read-only GET request to a server address entered by the player. HTTPS is attempted first, HTTP is a fallback for servers without valid HTTPS signaling, redirects are disabled and requests have bounded timeouts. The development auth helper uses Microsoft's device-code flow, never accepts a password, and keeps token cache data in memory only; no real account flow has been tested. The helper suppresses `prismarine-auth` debug namespaces during authentication because that library can include tokens in debug output.

The future bridge must validate official account tokens, sign client SDP fingerprints, validate server identity assertions, protect private keys and support a clear first-use trust decision. Never ask users to paste passwords or access tokens into Chika. Any device-code callback must display its instructions directly to the user without logging them.
