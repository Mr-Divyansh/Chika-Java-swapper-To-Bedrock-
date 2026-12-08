package com.chika.javaswapper.net;

import com.chika.javaswapper.config.BedrockDetectionConfig;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;

public final class BedrockNetherNetDetector {
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofMillis(450))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
    private BedrockNetherNetDetector() {}

    public static Optional<BedrockServerInfo> detect(String host, int port) {
        if (!BedrockDetectionConfig.shouldProbe(port)) return Optional.empty();
        int timeout = BedrockDetectionConfig.getTimeoutMillis();
        Optional<BedrockServerInfo> secure = request(host, port, "https", timeout);
        return secure.isPresent() ? secure : request(host, port, "http", timeout);
    }

    private static Optional<BedrockServerInfo> request(String host, int port, String scheme, int timeout) {
        try {
            URI endpoint = new URI(scheme, null, host, port, "/v1/join", null, null);
            HttpRequest request = HttpRequest.newBuilder(endpoint)
                    .timeout(Duration.ofMillis(timeout))
                    .header("Accept", "application/json")
                    .header("User-Agent", "ChikaJavaSwapper/0.1.0")
                    .GET().build();
            HttpResponse<String> response = HTTP.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            String type = response.headers().firstValue("content-type").orElse("");
            return parseResponse(response.statusCode(), type, response.body());
        } catch (Exception ignored) {
            return Optional.empty();
        }
    }

    static Optional<BedrockServerInfo> parseResponse(int status, String contentType, String body) {
        if (status < 200 || status >= 300 || contentType == null
                || !contentType.toLowerCase(Locale.ROOT).contains("application/json")
                || body == null || body.isBlank()) return Optional.empty();
        try {
            JsonElement element = JsonParser.parseString(body);
            if (!element.isJsonObject()) return Optional.empty();
            JsonObject json = element.getAsJsonObject();
            String name = stringValue(json, "name");
            String version = stringValue(json, "version");
            int protocol = intValue(json, "protocol");
            if (name.isBlank() || name.strip().toLowerCase(Locale.ROOT).startsWith("server not found")
                    || version.isBlank() || protocol <= 0) return Optional.empty();
            return Optional.of(new BedrockServerInfo(name, version, protocol,
                    stringValue(json, "level"), intValue(json, "players"),
                    intValue(json, "maxPlayers"), intValue(json, "gameType")));
        } catch (RuntimeException ignored) { return Optional.empty(); }
    }

    private static String stringValue(JsonObject json, String key) {
        JsonElement value = json.get(key);
        return value != null && value.isJsonPrimitive() ? value.getAsString() : "";
    }

    private static int intValue(JsonObject json, String key) {
        JsonElement value = json.get(key);
        if (value == null || !value.isJsonPrimitive()) return 0;
        try { return value.getAsInt(); } catch (RuntimeException ignored) { return 0; }
    }
}
