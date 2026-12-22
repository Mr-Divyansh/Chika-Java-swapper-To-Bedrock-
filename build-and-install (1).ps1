# Run from the root of your Chika-Java-swapper-To-Bedrock- clone (requires JDK 25+)
$ErrorActionPreference = "Stop"

# Fix Fabric Loader 0.19.3 compatibility mismatch in fabric.mod.json
$modJsonPath = "src\main\resources\fabric.mod.json"
if (Test-Path $modJsonPath) {
  $modJson = Get-Content -Raw -Path $modJsonPath
  if ($modJson -match '"fabricloader"\s*:\s*">=0\.20\.1"') {
    $modJson = $modJson -replace '"fabricloader"\s*:\s*">=0\.20\.1"', '"fabricloader": ">=0.19.3"'
    Set-Content -Encoding UTF8 -Path $modJsonPath -Value $modJson -NoNewline
    Write-Host "Updated fabric.mod.json to accept Fabric Loader >=0.19.3"
  }
}

if (Test-Path "build\libs") {
  Get-ChildItem -Path "build\libs" -Filter "*.jar" -ErrorAction SilentlyContinue | Remove-Item -Force
}
.\gradlew.bat build
if ($LASTEXITCODE -ne 0) {
  throw "Gradle build failed (exit code $LASTEXITCODE). Do NOT copy stale JARs. If you see kotlin-compiler-embeddable missing, delete $env:USERPROFILE\.gradle\wrapper\dists and re-run."
}
$jar = Get-ChildItem -Path "build\libs" -Filter "*.jar" | Where-Object { $_.Name -notlike "*-sources.jar" } | Select-Object -First 1
if (-not $jar) { throw "Built JAR not found in build\libs" }
$modsDir = "C:\Users\divy1\AppData\Roaming\.fastclient\profiles\26-1-2\mods"
$configDir = "C:\Users\divy1\AppData\Roaming\.fastclient\profiles\26-1-2\config"
New-Item -ItemType Directory -Force -Path $modsDir, $configDir | Out-Null
Get-ChildItem -Path $modsDir -Filter "*chika*java*swapper*.jar" -ErrorAction SilentlyContinue | Remove-Item -Force
Copy-Item -Force $jar.FullName (Join-Path $modsDir $jar.Name)
@"
# Chika Java-to-Bedrock Swapper
enabled=true
probe-ports=19132,19151
timeout-millis=700
"@ | Set-Content -Encoding UTF8 (Join-Path $configDir "chika-java-swapper.properties")
Write-Host "Copied $($jar.Name) and chika-java-swapper.properties successfully."
