package com.chika.javaswapper.net;

import org.junit.jupiter.api.Test;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

class BedrockNetherNetDetectorTest {
    @Test void acceptsValidMetadata() {
        String json = """
                {"name":"Bedrock Dedicated Server","protocol":2177,"version":"1.26.50",
                 "level":"Bedrock level","players":2,"maxPlayers":10,"gameType":0}
                """;
        Optional<BedrockServerInfo> result = BedrockNetherNetDetector.parseResponse(
                200, "application/json", json);
        assertTrue(result.isPresent());
        assertEquals("Bedrock Dedicated Server", result.get().name());
        assertEquals(2177, result.get().protocol());
        assertEquals("1.26.50", result.get().version());
    }

    @Test void rejectsNonSuccess() {
        assertTrue(BedrockNetherNetDetector.parseResponse(404, "application/json", "{}").isEmpty());
    }
    @Test void rejectsHtml() {
        assertTrue(BedrockNetherNetDetector.parseResponse(200, "text/html", "<html/>").isEmpty());
    }
    @Test void rejectsInvalidJson() {
        assertTrue(BedrockNetherNetDetector.parseResponse(200, "application/json", "{invalid").isEmpty());
    }
    @Test void rejectsMissingRequiredFields() {
        assertTrue(BedrockNetherNetDetector.parseResponse(200, "application/json",
                "{\"name\":\"test\",\"version\":\"1.26.50\"}").isEmpty());
    }

    @Test void rejectsAternosUnavailableServerMetadata() {
        String json = """
                {"name":"Server not found.\\nGet this server more RAM for free! > craft.link/ram",
                 "protocol":2225,"version":"26.60","level":"Aternos",
                 "players":0,"maxPlayers":0,"gameType":0}
                """;
        assertTrue(BedrockNetherNetDetector.parseResponse(
                200, "application/json", json).isEmpty());
    }
}
