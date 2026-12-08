# Security

The detector sends only a read-only GET request to a server address entered by the player. HTTPS is attempted first, HTTP is a fallback for servers without valid HTTPS signaling, redirects are disabled and requests have bounded timeouts. It does not collect Microsoft passwords, account tokens or player credentials.

The future bridge must validate official account tokens, sign client SDP fingerprints, validate server identity assertions, protect private keys and support a clear first-use trust decision. Never ask users to paste passwords or access tokens into Chika.
