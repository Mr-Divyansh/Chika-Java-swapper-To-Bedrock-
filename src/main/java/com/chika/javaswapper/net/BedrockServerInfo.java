package com.chika.javaswapper.net;

public record BedrockServerInfo(String name, String version, int protocol, String level,
                                int players, int maxPlayers, int gameType) {}
