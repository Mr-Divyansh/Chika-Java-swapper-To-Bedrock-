package com.chika.javaswapper;

import com.chika.javaswapper.config.BedrockDetectionConfig;
import net.fabricmc.api.ClientModInitializer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class ChikaJavaSwapperClient implements ClientModInitializer {
    public static final String MOD_ID = "chika_java_swapper";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        BedrockDetectionConfig.load();
        LOGGER.info("Chika Java-to-Bedrock Swapper loaded for Minecraft 26.1.2.");
        LOGGER.info("Configured Bedrock signaling ports: {}", BedrockDetectionConfig.getProbePorts());
    }
}
