# UX Design

## Normal Java server
- Non-candidate ports use vanilla connection immediately.
- Candidate ports are probed asynchronously.
- If no valid Bedrock metadata is returned, vanilla connection resumes.
- No permanent overlay, chat spam or gameplay UI is added.

## Bedrock server detected
Display server name, Bedrock version, protocol, world name (if supplied), address, port, and a clear detection-only status. Provide a Back to server list button.

## Configuration
Master enable switch, comma-separated candidate ports and bounded request timeout.
