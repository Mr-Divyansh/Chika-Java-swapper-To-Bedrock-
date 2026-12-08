# Product Requirements Document

## Goal
Build a client-side Fabric mod for Java 26.1.2 that identifies Bedrock NetherNet destinations and ultimately allows Java players to join Bedrock Dedicated Servers.

## Current release acceptance
- Client-only Fabric mod loads on Java 25 / Minecraft 26.1.2.
- Logo is packaged as the mod icon.
- Only configured candidate ports are checked.
- Valid GET /v1/join JSON is identified as a NetherNet server.
- Invalid or unavailable endpoints resume vanilla Java connection.
- Detection runs off the render thread.
- Ordinary Java gameplay has no permanent HUD, chat, settings or world changes.

## Not yet implemented
Microsoft/Xbox authentication, GameServerToken, client identity assertions, WebRTC channels, Bedrock login, and bidirectional gameplay translation.

## Definition of playable
The mod is only playable when an authenticated Java client can enter a Bedrock world, play, and disconnect reliably, while normal Java servers continue to work.
