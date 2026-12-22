import { useState } from 'react';
import { Download, Copy, Check, AlertCircle, FileCode } from 'lucide-react';
import { serializeProperties, type BedrockDetectionConfig } from '../../shared/bedrockDetector';

interface ModExportPanelProps {
  config: BedrockDetectionConfig;
}

const UPDATED_JAVA_SCREEN = `package com.chika.javaswapper.ui;

import com.chika.javaswapper.net.BedrockServerInfo;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.Checkbox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

public final class BedrockDetectedScreen extends Screen {
    private final Screen parent;
    private final String host;
    private final int port;
    private final BedrockServerInfo info;
    private Checkbox confirmCheckbox;
    private Button joinButton;
    private boolean joinAttempted;

    public BedrockDetectedScreen(Screen parent, String host, int port, BedrockServerInfo info) {
        super(Component.literal("Chika Java-to-Bedrock Swapper"));
        this.parent = parent;
        this.host = host;
        this.port = port;
        this.info = info;
    }

    @Override
    protected void init() {
        int centerX = width / 2;
        Component label = Component.literal("I understand Bedrock server rules apply in this world");
        int checkboxWidth = Math.min(font.width(label) + 24, Math.max(120, width - 32));
        int checkboxY = Math.max(166, height - 96);

        confirmCheckbox = Checkbox.builder(label, font)
                .pos(centerX - checkboxWidth / 2, checkboxY)
                .selected(false)
                .onValueChange((box, checked) -> {
                    if (joinButton != null) joinButton.active = checked;
                    if (!checked) joinAttempted = false;
                })
                .build();
        addRenderableWidget(confirmCheckbox);

        int btnWidth = Math.min(150, (width - 36) / 2);
        joinButton = Button.builder(Component.literal("Join Bedrock world"),
                button -> joinAttempted = true)
                .bounds(centerX - btnWidth - 4, height - 38, btnWidth, 20)
                .build();
        joinButton.active = false;
        addRenderableWidget(joinButton);

        addRenderableWidget(Button.builder(Component.literal("Back to server list"),
                button -> Minecraft.getInstance().setScreen(parent))
                .bounds(centerX + 4, height - 38, btnWidth, 20)
                .build());
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float partialTick) {
        graphics.fill(0, 0, width, height, 0xFF11131C);
        graphics.centeredText(font, "CHIKA JAVA-TO-BEDROCK SWAPPER", width / 2, 26, 0xFFFF78CF);
        graphics.centeredText(font, "Are you sure you want to join this Bedrock world?", width / 2, 50, 0xFF7BE6A2);
        graphics.centeredText(font, info.name(), width / 2, 80, 0xFFFFFFFF);
        graphics.centeredText(font, "Bedrock " + info.version() + " | Protocol " + info.protocol(),
                width / 2, 102, 0xFFD8DCE8);
        graphics.centeredText(font, host + ":" + port, width / 2, 122, 0xFFD8DCE8);
        if (!info.level().isBlank()) {
            graphics.centeredText(font, "World: " + info.level(), width / 2, 142, 0xFFD8DCE8);
        }
        if (joinAttempted) {
            graphics.centeredText(font,
                    "Stopped at authentication: official Xbox auth, WebRTC & packet bridge are not implemented yet.",
                    width / 2, Math.max(196, height - 66), 0xFFFFD27A);
        }
        super.extractRenderState(graphics, mouseX, mouseY, partialTick);
    }

    @Override
    public void onClose() {
        Minecraft.getInstance().setScreen(parent);
    }
}
`;

function buildGuideText(config: BedrockDetectionConfig): string {
  return [
    'Chika Java-to-Bedrock Swapper — Fabric Mod Build Instructions',
    '=============================================================',
    '',
    'Important status note:',
    'This build is a detection + confirmation prototype only.',
    'Microsoft/Xbox auth, GameServerToken, WebRTC/NetherNet data channels,',
    'Bedrock login, and Java<->Bedrock gameplay translation are NOT implemented yet.',
    '',
    'Requirements to compile the real .jar:',
    '- JDK 25+',
    '- Original repository: https://github.com/Mr-Divyansh/Chika-Java-swapper-To-Bedrock-',
    '- Minecraft Java 26.1.2 with Fabric Loader 0.19.3+ (compatible with 0.20.1+)',
    '',
    'Fix for "requires version 0.20.1 or later of mod Fabric Loader, found 0.19.3":',
    '- In src/main/resources/fabric.mod.json, change "fabricloader": ">=0.20.1" to ">=0.19.3".',
    '- In gradle.properties, set loader_version=0.19.3 if building against 0.19.3.',
    '  (The build-and-install.ps1 script applies the fabric.mod.json patch automatically.)',
    '',
    'Steps:',
    '1. Replace src/client/java/com/chika/javaswapper/ui/BedrockDetectedScreen.java',
    '   with the downloaded BedrockDetectedScreen.java file.',
    '2. Run in the repo folder:',
    '   - Windows: gradlew.bat build',
    '   - Linux/macOS: ./gradlew build',
    '3. Copy the compiled JAR from build/libs/ into your Minecraft mods folder:',
    '   C:\\Users\\divy1\\AppData\\Roaming\\.fastclient\\profiles\\26-1-2\\mods',
    '   (Your fabric.mod.json has no extra mod JAR dependencies beyond Fabric Loader;',
    '    if you also run other Java mods, keep their required fabric-api JAR in mods/.)',
    '4. Optional: place the downloaded chika-java-swapper.properties into that profile config folder.',
    '',
    'Current exported configuration:',
    serializeProperties(config).trim(),
    '',
  ].join('\n');
}

function buildVsCodePrompt(config: BedrockDetectionConfig): string {
  return [
    'In my local repo `Chika-Java-swapper-To-Bedrock-` (Minecraft Java 26.1.2, JDK 25):',
    '',
    '1. Fix the Fabric Loader version mismatch crash:',
    '   Error: "Mod chika_java_swapper requires version 0.20.1 or later of mod fabricloader, but only 0.19.3 is present!"',
    '   - In `src/main/resources/fabric.mod.json`, change `"fabricloader": ">=0.20.1"` to `"fabricloader": ">=0.19.3"`.',
    '   - In `gradle.properties`, set `loader_version=0.19.3` (verify there are no 0.20.x-only API calls).',
    '   - Remove any stale duplicate Chika JARs from the mods folder before copying the new build.',
    '',
    '2. Update `src/client/java/com/chika/javaswapper/ui/BedrockDetectedScreen.java` so it:',
    '   - Stays dormant on ordinary Java servers and only opens on detected Bedrock endpoints.',
    '   - Asks "Are you sure you want to join this Bedrock world?" and displays server name, Bedrock version, protocol, host:port, and world name.',
    '   - Includes a centered checkbox ("I understand Bedrock server rules apply in this world") that must be ticked before enabling the "Join Bedrock world" button.',
    '   - Keeps layout safe for 854x480 windows (no overlapping text or clipped controls).',
    '   - Clearly states when clicked that entering live gameplay stops at authentication until official Xbox auth, GameServerToken, WebRTC/NetherNet channels, and packet translation are implemented. Do not add cracked or unofficial authentication bypasses.',
    '',
    `3. Update \`BedrockDetectionConfig.java\` default \`timeout-millis\` to \`${config.timeoutMillis}\` (clamped \`200..3000\`) so HTTPS \`/v1/join\` probes on servers like Aternos finish cleanly on the first try.`,
    '',
    '4. Run `.\\gradlew.bat test` and `.\\gradlew.bat build`, fix any compile or test errors, then copy the built JAR (excluding `*-sources.jar`) to:',
    '   `C:\\Users\\divy1\\AppData\\Roaming\\.fastclient\\profiles\\26-1-2\\mods`',
    '   and write `chika-java-swapper.properties` to:',
    '   `C:\\Users\\divy1\\AppData\\Roaming\\.fastclient\\profiles\\26-1-2\\config`',
    `   with: enabled=${String(config.enabled)}, probe-ports=${config.probePorts.join(',') || '19132,19151'}, timeout-millis=${config.timeoutMillis}`,
    '',
    '5. Confirm the exact JAR filename copied and verify no duplicate chika_java_swapper JARs remain in mods.',
    '',
  ].join('\n');
}

function buildWindowsScript(config: BedrockDetectionConfig): string {
  return [
    '# Run from the root of your Chika-Java-swapper-To-Bedrock- clone (requires JDK 25+)',
    '$ErrorActionPreference = "Stop"',
    '',
    '# Fix Fabric Loader 0.19.3 compatibility mismatch in fabric.mod.json',
    '$modJsonPath = "src\\main\\resources\\fabric.mod.json"',
    'if (Test-Path $modJsonPath) {',
    '  $modJson = Get-Content -Raw -Path $modJsonPath',
    '  if ($modJson -match \'"fabricloader"\\s*:\\s*">=0\\.20\\.1"\') {',
    '    $modJson = $modJson -replace \'"fabricloader"\\s*:\\s*">=0\\.20\\.1"\', \'"fabricloader": ">=0.19.3"\'',
    '    Set-Content -Encoding UTF8 -Path $modJsonPath -Value $modJson -NoNewline',
    '    Write-Host "Updated fabric.mod.json to accept Fabric Loader >=0.19.3"',
    '  }',
    '}',
    '',
    'if (Test-Path "build\\libs") {',
    '  Get-ChildItem -Path "build\\libs" -Filter "*.jar" -ErrorAction SilentlyContinue | Remove-Item -Force',
    '}',
    '.\\gradlew.bat build',
    'if ($LASTEXITCODE -ne 0) {',
    '  throw "Gradle build failed (exit code $LASTEXITCODE). Do NOT copy stale JARs. If you see kotlin-compiler-embeddable missing, delete $env:USERPROFILE\\.gradle\\wrapper\\dists and re-run."',
    '}',
    '$jar = Get-ChildItem -Path "build\\libs" -Filter "*.jar" | Where-Object { $_.Name -notlike "*-sources.jar" } | Select-Object -First 1',
    'if (-not $jar) { throw "Built JAR not found in build\\libs" }',
    '$modsDir = "C:\\Users\\divy1\\AppData\\Roaming\\.fastclient\\profiles\\26-1-2\\mods"',
    '$configDir = "C:\\Users\\divy1\\AppData\\Roaming\\.fastclient\\profiles\\26-1-2\\config"',
    'New-Item -ItemType Directory -Force -Path $modsDir, $configDir | Out-Null',
    'Get-ChildItem -Path $modsDir -Filter "*chika*java*swapper*.jar" -ErrorAction SilentlyContinue | Remove-Item -Force',
    'Copy-Item -Force $jar.FullName (Join-Path $modsDir $jar.Name)',
    `@"`,
    serializeProperties(config).trim(),
    `"@ | Set-Content -Encoding UTF8 (Join-Path $configDir "chika-java-swapper.properties")`,
    'Write-Host "Copied $($jar.Name) and chika-java-swapper.properties successfully."',
    '',
  ].join('\r\n');
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function ModExportPanel({ config }: ModExportPanelProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyBuildCmd = async () => {
    try {
      await navigator.clipboard.writeText('./gradlew build');
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-5xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FB]">
          Fabric mod files &amp; build guide
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#939BB0]">
          Download the updated confirmation-screen Java source and config file to compile the real{' '}
          <span className="font-mono text-[#D8DCE8]">.jar</span> on your PC using JDK 25 and Fabric
          Loom.
        </p>
      </div>

      <div className="mb-8 flex items-start gap-3 rounded-xl border border-[#FFD27A]/30 bg-[#FFD27A]/[0.06] p-5 text-sm text-[#FFD27A]">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            No compiled playable .jar button — honest status
          </p>
          <p className="text-xs leading-relaxed text-[#D8DCE8]">
            (1) This browser container has no JDK 25, Gradle, or Fabric Loom to compile a real
            Minecraft <span className="font-mono">.jar</span>. (2) The full Java↔Bedrock reverse
            bridge (official Xbox auth, GameServerToken, WebRTC/NetherNet channels, Bedrock login,
            and packet/combat translation) is not implemented in the repo yet. (3) The unrelated
            file name <span className="font-mono">D-Web-Studio-Chika-Replay-Helper-5.5.1+mc26.1.2.jar</span>{' '}
            does not exist here. Below you can download the real updated detection-prototype source
            files and a Windows build-and-copy script instead.
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#181B27] p-6 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F6FB]">
            Build &amp; copy helper for Windows (Fabric Loader 0.19.3+ fixed)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#939BB0]">
            Automatically updates <span className="font-mono text-[#D8DCE8]">fabric.mod.json</span>{' '}
            to accept Fabric Loader <span className="font-mono text-[#7BE6A2]">0.19.3+</span>, builds
            your JAR with JDK 25, removes old duplicates, and copies the JAR + config into your
            profile folder.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => downloadTextFile('build-and-install.ps1', buildWindowsScript(config))}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#FF78CF] px-5 py-2.5 text-sm font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download build script</span>
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('VSCODE_PROMPT.txt', buildVsCodePrompt(config))}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download VS Code prompt</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
          <div>
            <FileCode className="h-5 w-5 text-[#FF78CF]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#F4F6FB]">
              BedrockDetectedScreen.java
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#939BB0]">
              Updated Fabric screen with the “Are you sure you want to join this Bedrock world?”
              prompt, Bedrock-rules confirmation checkbox, and honest authentication stop message.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadTextFile('BedrockDetectedScreen.java', UPDATED_JAVA_SCREEN)}
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#FF78CF] px-4 py-2 text-xs font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Java file</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
          <div>
            <FileCode className="h-5 w-5 text-[#7BE6A2]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#F4F6FB]">
              chika-java-swapper.properties
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#939BB0]">
              Synced from your current Configuration tab (enabled={String(config.enabled)}, ports=
              {config.probePorts.join(',') || 'none'}, timeout={config.timeoutMillis} ms). Put this
              in <span className="font-mono text-[#D8DCE8]">.minecraft/config/</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadTextFile('chika-java-swapper.properties', serializeProperties(config))
            }
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download properties</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
          <div>
            <FileCode className="h-5 w-5 text-[#FFD27A]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#F4F6FB]">BUILD_INSTRUCTIONS.txt</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#939BB0]">
              Step-by-step JDK 25 build commands, exact output path in{' '}
              <span className="font-mono text-[#D8DCE8]">build/libs/</span>, and what goes into{' '}
              <span className="font-mono text-[#D8DCE8]">.minecraft/mods/</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadTextFile('BUILD_INSTRUCTIONS.txt', buildGuideText(config))}
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download guide</span>
          </button>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <h2 className="text-base font-semibold text-[#F4F6FB]">
          Which JAR files go in your mods folder
        </h2>
        <div className="mt-4 divide-y divide-white/[0.06] border-y border-white/[0.08] text-sm">
          <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono text-[#F4F6FB]">chika-java-swapper-0.1.0-dev.jar</span>
            <span className="text-xs text-[#939BB0]">
              Built from the Fabric repository with JDK 25 (required)
            </span>
          </div>
          <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono text-[#F4F6FB]">fabric-api (optional companion JAR)</span>
            <span className="text-xs text-[#939BB0]">
              Not required by Chika itself, commonly installed alongside other Java mods
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#11131C] px-4 py-3">
          <code className="font-mono text-xs text-[#D8DCE8]">
            ./gradlew build <span className="text-[#939BB0]">(Windows: gradlew.bat build)</span>
          </code>
          <button
            type="button"
            onClick={handleCopyBuildCmd}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#FF78CF] hover:underline whitespace-nowrap shrink-0"
          >
            {copiedCmd ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy command</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <h2 className="text-base font-semibold text-[#F4F6FB]">
          Updated BedrockDetectedScreen.java preview
        </h2>
        <pre className="mt-4 max-h-96 overflow-auto rounded-lg bg-[#11131C] p-4 font-mono text-xs leading-relaxed text-[#D8DCE8]">
          {UPDATED_JAVA_SCREEN}
        </pre>
      </div>
    </section>
  );
}
