package com.chika.javaswapper.mixin;

import com.chika.javaswapper.config.BedrockDetectionConfig;
import com.chika.javaswapper.net.BedrockNetherNetDetector;
import com.chika.javaswapper.net.BedrockServerInfo;
import com.chika.javaswapper.ui.BedrockDetectedScreen;
import com.chika.javaswapper.mixin.MinecraftAccessor;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.TransferState;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import java.util.concurrent.CompletableFuture;

@Mixin(ConnectScreen.class)
public abstract class ConnectScreenMixin {
    private static final ThreadLocal<Boolean> CHIKA_BYPASS = ThreadLocal.withInitial(() -> false);

    @Inject(method = "startConnecting", at = @At("HEAD"), cancellable = true)
    private static void chika$detectBedrock(Screen parent, Minecraft minecraft,
            ServerAddress address, ServerData serverData, boolean isQuickPlay,
            TransferState transferState, CallbackInfo callback) {
        if (CHIKA_BYPASS.get() || !BedrockDetectionConfig.shouldProbe(address.getPort())) return;

        callback.cancel();
        CompletableFuture.supplyAsync(() ->
                BedrockNetherNetDetector.detect(address.getHost(), address.getPort())
        ).whenComplete((detected, error) -> minecraft.execute(() -> {
            if (((MinecraftAccessor) (Object) minecraft).chika$getScreen() != parent) return;
            if (error == null && detected != null && detected.isPresent()) {
                BedrockServerInfo info = detected.get();
                minecraft.setScreen(new BedrockDetectedScreen(parent,
                        address.getHost(), address.getPort(), info));
                return;
            }
            try {
                CHIKA_BYPASS.set(true);
                ConnectScreen.startConnecting(parent, minecraft, address, serverData,
                        isQuickPlay, transferState);
            } finally {
                CHIKA_BYPASS.remove();
            }
        }));
    }
}
