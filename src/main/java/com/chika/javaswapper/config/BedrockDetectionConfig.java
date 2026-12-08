package com.chika.javaswapper.config;

import net.fabricmc.loader.api.FabricLoader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.Properties;
import java.util.Set;

public final class BedrockDetectionConfig {
    private static final Logger LOGGER = LoggerFactory.getLogger("chika_java_swapper");
    private static final String FILE_NAME = "chika-java-swapper.properties";
    private static volatile boolean enabled = true;
    private static volatile Set<Integer> probePorts = Set.of(19132, 19151);
    private static volatile int timeoutMillis = 700;

    private BedrockDetectionConfig() {}

    public static void load() {
        Path file = FabricLoader.getInstance().getConfigDir().resolve(FILE_NAME);
        Properties properties = new Properties();
        try {
            Files.createDirectories(file.getParent());
            if (Files.notExists(file)) {
                properties.setProperty("enabled", "true");
                properties.setProperty("probe-ports", "19132,19151");
                properties.setProperty("timeout-millis", "700");
                try (Writer writer = Files.newBufferedWriter(file)) {
                    properties.store(writer, "Chika Java-to-Bedrock Swapper");
                }
            }
            try (Reader reader = Files.newBufferedReader(file)) { properties.load(reader); }
            enabled = Boolean.parseBoolean(properties.getProperty("enabled", "true"));
            probePorts = parsePorts(properties.getProperty("probe-ports", "19132,19151"));
            timeoutMillis = Math.max(200, Math.min(1500,
                    Integer.parseInt(properties.getProperty("timeout-millis", "700").trim())));
        } catch (Exception exception) {
            enabled = true;
            probePorts = Set.of(19132, 19151);
            timeoutMillis = 700;
            LOGGER.warn("Could not read Chika configuration; safe defaults are active.", exception);
        }
    }

    private static Set<Integer> parsePorts(String raw) {
        Set<Integer> ports = new LinkedHashSet<>();
        for (String part : raw.split(",")) {
            try {
                int port = Integer.parseInt(part.trim());
                if (port >= 1 && port <= 65535) ports.add(port);
            } catch (NumberFormatException ignored) {
                LOGGER.warn("Ignoring invalid Chika port: {}", part);
            }
        }
        return Set.copyOf(ports);
    }

    public static boolean shouldProbe(int port) { return enabled && probePorts.contains(port); }
    public static Set<Integer> getProbePorts() { return probePorts; }
    public static int getTimeoutMillis() { return timeoutMillis; }
}
