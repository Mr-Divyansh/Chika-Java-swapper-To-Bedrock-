import { useState } from 'react';
import { Copy, Check, Download, RotateCcw, Upload } from 'lucide-react';
import {
  DEFAULT_CONFIG,
  MAX_TIMEOUT_MS,
  MIN_TIMEOUT_MS,
  clampTimeoutMillis,
  parseProbePorts,
  parseProperties,
  serializeProperties,
  type BedrockDetectionConfig,
} from '../../shared/bedrockDetector';

interface ConfigPanelProps {
  config: BedrockDetectionConfig;
  onChange: (next: BedrockDetectionConfig) => void;
}

export function ConfigPanel({ config, onChange }: ConfigPanelProps) {
  const [portsInput, setPortsInput] = useState(config.probePorts.join(','));
  const [portWarnings, setPortWarnings] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const propertiesOutput = serializeProperties(config);

  const handlePortsChange = (raw: string) => {
    setPortsInput(raw);
    const parsed = parseProbePorts(raw);
    setPortWarnings(parsed.warnings);
    onChange({
      ...config,
      probePorts: parsed.ports,
    });
  };

  const handleTimeoutChange = (raw: number) => {
    onChange({
      ...config,
      timeoutMillis: clampTimeoutMillis(raw),
    });
  };

  const handleToggleEnabled = () => {
    onChange({
      ...config,
      enabled: !config.enabled,
    });
  };

  const handleReset = () => {
    onChange(DEFAULT_CONFIG);
    setPortsInput(DEFAULT_CONFIG.probePorts.join(','));
    setPortWarnings([]);
    setImportMessage('Restored default settings (19132,19151 · 1500 ms).');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(propertiesOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([propertiesOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'chika-java-swapper.properties';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportApply = () => {
    const { config: imported, warnings } = parseProperties(importText);
    onChange(imported);
    setPortsInput(imported.probePorts.join(','));
    setPortWarnings(warnings);
    setImportMessage(
      warnings.length > 0
        ? `Imported configuration with ${warnings.length} warning${warnings.length > 1 ? 's' : ''}.`
        : 'Imported chika-java-swapper.properties successfully.'
    );
    setImportOpen(false);
  };

  return (
    <section className="mx-auto w-full max-w-4xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FB]">Configuration</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#939BB0]">
          Controls the same rules as{' '}
          <span className="font-mono text-[#D8DCE8]">config/chika-java-swapper.properties</span>.
          Only listed candidate ports are probed; all other Java server destinations bypass
          detection immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 rounded-xl border border-white/[0.08] bg-[#181B27] p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
            <div>
              <h2 className="text-base font-semibold text-[#F4F6FB]">Master detection switch</h2>
              <p className="mt-1 text-sm text-[#939BB0]">
                When disabled, no NetherNet signaling requests are sent on any port.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.enabled}
              aria-label="Enable Bedrock NetherNet detection"
              onClick={handleToggleEnabled}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF78CF] ${
                config.enabled ? 'bg-[#FF78CF]' : 'bg-white/15'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-[#11131C] transition-transform ${
                  config.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="border-b border-white/[0.08] pb-6">
            <label
              htmlFor="probe-ports-input"
              className="block text-base font-semibold text-[#F4F6FB]"
            >
              Candidate probe ports
            </label>
            <p className="mt-1 text-sm text-[#939BB0]">
              Comma-separated TCP/HTTP signaling ports (valid range 1–65535). Defaults match BDS
              NetherNet setups: 19132 and 19151.
            </p>
            <input
              id="probe-ports-input"
              type="text"
              value={portsInput}
              onChange={(event) => handlePortsChange(event.target.value)}
              placeholder="19132,19151"
              className="mt-3 w-full rounded-lg border border-white/10 bg-[#11131C] px-3.5 py-2.5 font-mono text-sm text-[#F4F6FB] placeholder:text-[#939BB0]/60 focus:border-[#FF78CF] focus:outline-none tabular-nums"
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#939BB0]">
              <span>Active ports:</span>
              {config.probePorts.length > 0 ? (
                <span className="font-mono text-[#7BE6A2] tabular-nums">
                  {config.probePorts.join(' · ')}
                </span>
              ) : (
                <span className="text-[#FFD27A]">None configured (all connections bypass)</span>
              )}
            </div>
            {portWarnings.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-[#FFD27A]">
                {portWarnings.map((warning, idx) => (
                  <li key={`${warning}-${idx}`}>{warning}</li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="timeout-slider"
                className="text-base font-semibold text-[#F4F6FB]"
              >
                Request timeout
              </label>
              <span className="font-mono text-sm font-medium text-[#FF78CF] tabular-nums">
                {config.timeoutMillis} ms
              </span>
            </div>
            <p className="mt-1 text-sm text-[#939BB0]">
              Bounded between {MIN_TIMEOUT_MS} ms and {MAX_TIMEOUT_MS} ms per scheme attempt
              (matching <span className="font-mono text-[#D8DCE8]">BedrockDetectionConfig</span>).
            </p>
            <div className="mt-4 flex items-center gap-4">
              <input
                id="timeout-slider"
                type="range"
                min={MIN_TIMEOUT_MS}
                max={MAX_TIMEOUT_MS}
                step={50}
                value={config.timeoutMillis}
                onChange={(event) => handleTimeoutChange(Number(event.target.value))}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#FF78CF]"
              />
              <input
                aria-label="Timeout in milliseconds"
                type="number"
                min={MIN_TIMEOUT_MS}
                max={MAX_TIMEOUT_MS}
                value={config.timeoutMillis}
                onChange={(event) => handleTimeoutChange(Number(event.target.value))}
                className="w-24 rounded-lg border border-white/10 bg-[#11131C] px-3 py-1.5 text-right font-mono text-sm text-[#F4F6FB] focus:border-[#FF78CF] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset defaults</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Import properties</span>
            </button>
          </div>

          {importOpen && (
            <div className="space-y-3 border-t border-white/[0.08] pt-4">
              <label
                htmlFor="import-properties-area"
                className="block text-sm font-medium text-[#F4F6FB]"
              >
                Paste chika-java-swapper.properties
              </label>
              <textarea
                id="import-properties-area"
                rows={4}
                value={importText}
                onChange={(event) => setImportText(event.target.value)}
                placeholder={'enabled=true\nprobe-ports=19132,19151\ntimeout-millis=700'}
                className="w-full rounded-lg border border-white/10 bg-[#11131C] p-3 font-mono text-xs text-[#F4F6FB] focus:border-[#FF78CF] focus:outline-none"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleImportApply}
                  className="cursor-pointer rounded-lg bg-[#FF78CF] px-4 py-2 text-xs font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Apply file
                </button>
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-[#939BB0] hover:text-[#F4F6FB] whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {importMessage && (
            <p className="text-xs text-[#7BE6A2]" role="status">
              {importMessage}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#181B27] p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-[#F4F6FB]">Generated properties file</h2>
          <p className="mt-1 text-xs text-[#939BB0]">config/chika-java-swapper.properties</p>

          <pre className="mt-4 overflow-x-auto rounded-lg bg-[#11131C] p-4 font-mono text-xs leading-relaxed text-[#D8DCE8]">
            {propertiesOutput}
          </pre>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#FF78CF] px-4 py-2 text-xs font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download file</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
