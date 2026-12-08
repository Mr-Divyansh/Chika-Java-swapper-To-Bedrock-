package com.chika.javaswapper.ui;

import com.chika.javaswapper.net.BedrockServerInfo;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

public final class BedrockDetectedScreen extends Screen {
    private final Screen parent;
    private final String host;
    private final int port;
    private final BedrockServerInfo info;

    public BedrockDetectedScreen(Screen parent, String host, int port, BedrockServerInfo info) {
        super(Component.literal("Chika Java-to-Bedrock Swapper"));
        this.parent = parent;
        this.host = host;
        this.port = port;
        this.info = info;
    }

    @Override
    protected void init() {
        addRenderableWidget(Button.builder(Component.literal("Back to server list"),
                button -> Minecraft.getInstance().setScreen(parent))
                .bounds(width / 2 - 100, height - 42, 200, 20).build());
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float partialTick) {
        graphics.fill(0, 0, width, height, 0xFF11131C);
        graphics.centeredText(font, "CHIKA JAVA-TO-BEDROCK SWAPPER", width / 2, 44, 0xFFFF78CF);
        graphics.centeredText(font, "YES! THIS IS A BEDROCK SERVER", width / 2, 78, 0xFF7BE6A2);
        graphics.centeredText(font, info.name(), width / 2, 112, 0xFFFFFFFF);
        graphics.centeredText(font, "Bedrock " + info.version() + " | Protocol " + info.protocol(),
                width / 2, 138, 0xFFD8DCE8);
        graphics.centeredText(font, host + ":" + port, width / 2, 164, 0xFFD8DCE8);
        if (!info.level().isBlank()) graphics.centeredText(font, "World: " + info.level(),
                width / 2, 190, 0xFFD8DCE8);
        graphics.centeredText(font, "NetherNet signaling endpoint detected.", width / 2, 224, 0xFF7BE6A2);
        graphics.centeredText(font, "Detection works; Java-to-Bedrock gameplay is not implemented yet.",
                width / 2, 254, 0xFFFFD27A);
        super.extractRenderState(graphics, mouseX, mouseY, partialTick);
    }

    @Override
    public void onClose() { Minecraft.getInstance().setScreen(parent); }
}
