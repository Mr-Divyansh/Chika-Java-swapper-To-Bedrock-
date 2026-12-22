import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  SkipForward,
  Clock,
} from 'lucide-react';
import {
  DEFAULT_CONFIG,
  MAX_TIMEOUT_MS,
  MIN_TIMEOUT_MS,
  parseServerAddress,
  shouldProbePort,
  type BedrockDetectionConfig,
  type ProbeResult,
  type SavedServerEntry,
} from '../shared/bedrockDetector';
import { BedrockDetectedView } from './components/BedrockDetectedView';
import { ConfigPanel } from './components/ConfigPanel';
import { ParserTestsPanel } from './components/ParserTestsPanel';
import { CompatibilityPanel } from './components/CompatibilityPanel';
import { ModExportPanel } from './components/ModExportPanel';

type ActiveTab = 'detector' | 'config' | 'tests' | 'compatibility' | 'modfiles';

const CONFIG_STORAGE_KEY = 'chika-java-swapper.config';
const SERVERS_STORAGE_KEY = 'chika-java-swapper.servers';
const HISTORY_STORAGE_KEY = 'chika-java-swapper.history';
const MAX_HISTORY_ITEMS = 25;

function loadConfig(): BedrockDetectionConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BedrockDetectionConfig>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CONFIG.enabled,
      probePorts: Array.isArray(parsed.probePorts)
        ? parsed.probePorts.filter(
            (port): port is number =>
              typeof port === 'number' && Number.isInteger(port) && port >= 1 && port <= 65535
          )
        : DEFAULT_CONFIG.probePorts,
      timeoutMillis:
        typeof parsed.timeoutMillis === 'number' && Number.isFinite(parsed.timeoutMillis)
          ? Math.max(MIN_TIMEOUT_MS, Math.min(MAX_TIMEOUT_MS, Math.round(parsed.timeoutMillis)))
          : DEFAULT_CONFIG.timeoutMillis,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadServers(): SavedServerEntry[] {
  try {
    const raw = window.localStorage.getItem(SERVERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedServerEntry[]) : [];
  } catch {
    return [];
  }
}

function loadHistory(): ProbeResult[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProbeResult[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('detector');
  const [config, setConfig] = useState<BedrockDetectionConfig>(loadConfig);
  const [servers, setServers] = useState<SavedServerEntry[]>(loadServers);
  const [history, setHistory] = useState<ProbeResult[]>(loadHistory);

  const [addressInput, setAddressInput] = useState('');
  const [addressError, setAddressError] = useState<string | null>(null);
  const [probing, setProbing] = useState(false);
  const [latestResult, setLatestResult] = useState<ProbeResult | null>(null);
  const [detectedScreenResult, setDetectedScreenResult] = useState<{
    result: ProbeResult;
    isPreview: boolean;
  } | null>(null);

  const [showAddServer, setShowAddServer] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newServerError, setNewServerError] = useState<string | null>(null);

  const addressInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SERVERS_STORAGE_KEY, JSON.stringify(servers));
    } catch {
      // Ignore storage quota errors
    }
  }, [servers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const parsedPreview = addressInput.trim() ? parseServerAddress(addressInput) : null;
  const previewWillProbe =
    parsedPreview?.address !== null && parsedPreview?.address !== undefined
      ? shouldProbePort(config, parsedPreview.address.port)
      : null;

  const runProbe = async (rawAddress: string, timeoutOverride?: number) => {
    const parsed = parseServerAddress(rawAddress);
    if (parsed.error || !parsed.address) {
      setAddressError(parsed.error ?? 'Invalid server address.');
      return;
    }

    setAddressError(null);
    setAddressInput(rawAddress.trim());
    setActiveTab('detector');
    setDetectedScreenResult(null);

    const { host, port } = parsed.address;
    const effectiveTimeout = timeoutOverride ?? config.timeoutMillis;
    setProbing(true);
    try {
      const response = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host,
          port,
          enabled: config.enabled,
          probePorts: config.probePorts,
          timeoutMillis: effectiveTimeout,
        }),
      });

      const rawText = await response.text();
      let payload: (ProbeResult & { error?: string }) | null = null;
      try {
        payload = JSON.parse(rawText) as ProbeResult & { error?: string };
      } catch {
        payload = null;
      }

      if (!response.ok || !payload) {
        setAddressError(
          payload?.error ?? 'Server probe request failed. Please try again.'
        );
        return;
      }

      setLatestResult(payload);
      setHistory((prev) => [payload, ...prev].slice(0, MAX_HISTORY_ITEMS));

      if (payload.status === 'bedrock_detected' && payload.info) {
        setDetectedScreenResult({ result: payload, isPreview: false });
      }
    } catch {
      setAddressError('Could not reach the detector service. Please try again.');
    } finally {
      setProbing(false);
    }
  };

  const handleSubmitProbe = (event: React.FormEvent) => {
    event.preventDefault();
    void runProbe(addressInput);
  };

  const handleAddServer = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseServerAddress(newAddress);
    if (parsed.error || !parsed.address) {
      setNewServerError(parsed.error ?? 'Enter a valid host or host:port.');
      return;
    }
    const label = newLabel.trim() || `${parsed.address.host}:${parsed.address.port}`;
    const entry: SavedServerEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label,
      address: parsed.address.raw,
      note: newNote.trim(),
    };
    setServers((prev) => [entry, ...prev]);
    setNewLabel('');
    setNewAddress('');
    setNewNote('');
    setNewServerError(null);
    setShowAddServer(false);
  };

  const handleDeleteServer = (id: string) => {
    setServers((prev) => prev.filter((item) => item.id !== id));
  };

  const handleFocusProbe = () => {
    setDetectedScreenResult(null);
    setActiveTab('detector');
    window.setTimeout(() => {
      addressInputRef.current?.focus();
    }, 0);
  };

  const handleOpenPreview = (result: ProbeResult) => {
    setDetectedScreenResult({ result, isPreview: true });
    setActiveTab('detector');
  };

  const handleAddProbePort = (port: number) => {
    setConfig((prev) => {
      if (prev.probePorts.includes(port)) return prev;
      return {
        ...prev,
        enabled: true,
        probePorts: [...prev.probePorts, port],
      };
    });
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'detector', label: 'Detector' },
    { id: 'config', label: 'Configuration' },
    { id: 'tests', label: 'Parser tests' },
    { id: 'compatibility', label: 'Compatibility' },
    { id: 'modfiles', label: 'Mod files' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#11131C] text-[#D8DCE8]">
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#11131C]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              setDetectedScreenResult(null);
              setActiveTab('detector');
            }}
            className="cursor-pointer font-display text-lg font-bold tracking-tight text-[#F4F6FB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF78CF]"
          >
            Chika Swapper
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDetectedScreenResult(null);
                    setActiveTab(item.id);
                  }}
                  className={`cursor-pointer border-b-2 pb-0.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#FF78CF] text-[#F4F6FB]'
                      : 'border-transparent text-[#939BB0] hover:text-[#F4F6FB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleFocusProbe}
            className="cursor-pointer rounded-lg bg-[#FF78CF] px-4 py-2 text-xs font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            Check server
          </button>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-5 overflow-x-auto border-t border-white/[0.06] px-6 py-2.5 md:hidden"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDetectedScreenResult(null);
                  setActiveTab(item.id);
                }}
                className={`cursor-pointer border-b-2 pb-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#FF78CF] text-[#F4F6FB]'
                    : 'border-transparent text-[#939BB0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16">
        {activeTab === 'detector' && detectedScreenResult && (
          <BedrockDetectedView
            key={`${detectedScreenResult.result.host}:${detectedScreenResult.result.port}:${detectedScreenResult.result.checkedAt}`}
            result={detectedScreenResult.result}
            isPreview={detectedScreenResult.isPreview}
            onBack={() => setDetectedScreenResult(null)}
            onOpenModFiles={() => {
              setDetectedScreenResult(null);
              setActiveTab('modfiles');
            }}
          />
        )}

        {activeTab === 'detector' && !detectedScreenResult && (
          <div className="py-8 md:py-12">
            <section className="grid grid-cols-1 gap-8 border-b border-white/[0.08] pb-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FB] md:text-5xl">
                  Chika Java-to-Bedrock Swapper
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#D8DCE8]">
                  Stays dormant on ordinary Minecraft Java servers so your Java mods and gameplay
                  are untouched. On configured Bedrock candidate ports, Chika runs a read-only{' '}
                  <span className="font-mono text-sm text-[#FF78CF]">GET /v1/join</span> check and
                  asks for confirmation before proceeding under Bedrock server rules.
                </p>

                <form
                  onSubmit={handleSubmitProbe}
                  className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-stretch"
                >
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939BB0]"
                      aria-hidden="true"
                    />
                    <input
                      ref={addressInputRef}
                      type="text"
                      value={addressInput}
                      onChange={(event) => {
                        setAddressInput(event.target.value);
                        if (addressError) setAddressError(null);
                      }}
                      placeholder="Server address (e.g. play.example.net:19132)"
                      aria-label="Server address"
                      className="w-full rounded-lg border border-white/15 bg-[#181B27] py-3 pl-10 pr-4 font-mono text-sm text-[#F4F6FB] placeholder:font-sans placeholder:text-[#939BB0]/70 focus:border-[#FF78CF] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={probing}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#FF78CF] px-6 py-3 text-sm font-semibold text-[#11131C] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {probing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Checking…</span>
                      </>
                    ) : (
                      <>
                        <span>Connect &amp; probe</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>

                {addressError && (
                  <p className="mt-2.5 text-sm text-rose-400" role="alert">
                    {addressError}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#939BB0]">
                  <span>
                    Detection: {config.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Ports: {config.probePorts.length > 0 ? config.probePorts.join(', ') : 'none'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Timeout: {config.timeoutMillis} ms
                  </span>
                  {previewWillProbe !== null && parsedPreview?.address && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          previewWillProbe ? 'text-[#7BE6A2]' : 'text-[#D8DCE8]'
                        }
                      >
                        {previewWillProbe
                          ? `Port ${parsedPreview.address.port} will be probed`
                          : `Port ${parsedPreview.address.port} bypasses to vanilla Java`}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="hidden justify-end lg:col-span-4 lg:flex">
                <div className="h-56 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#181B27]">
                  <img
                    src="/chika-icon.png"
                    alt="Chika Java-to-Bedrock Swapper artwork"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </section>

            {latestResult && latestResult.status !== 'bedrock_detected' && (
              <section
                aria-label="Latest probe result"
                className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    {latestResult.status === 'bypassed' ? (
                      <SkipForward
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#939BB0]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD27A]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <h2 className="text-base font-semibold text-[#F4F6FB]">
                        {latestResult.status === 'bypassed'
                          ? 'Vanilla Java connection proceeds directly'
                          : 'No Bedrock endpoint confirmed — vanilla Java fallback'}
                      </h2>
                      <p className="mt-1 text-sm text-[#D8DCE8]">{latestResult.summary}</p>
                      <p className="mt-1 font-mono text-xs text-[#939BB0] tabular-nums">
                        {latestResult.host}:{latestResult.port} · {latestResult.elapsedMs} ms
                      </p>
                      {latestResult.status === 'bypassed' && (
                        <button
                          type="button"
                          onClick={() => {
                            handleAddProbePort(latestResult.port);
                          }}
                          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#7BE6A2] transition-colors hover:bg-white/[0.06] whitespace-nowrap"
                        >
                          Add port {latestResult.port} to probe-ports
                        </button>
                      )}
                      {latestResult.status === 'vanilla_fallback' &&
                        latestResult.attempts.some((item) => item.outcome === 'timeout') && (
                          <button
                            type="button"
                            disabled={probing}
                            onClick={() =>
                              void runProbe(`${latestResult.host}:${latestResult.port}`, 2000)
                            }
                            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FF78CF] transition-colors hover:bg-white/[0.06] disabled:opacity-50 whitespace-nowrap"
                          >
                            Retry with 2000 ms timeout
                          </button>
                        )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLatestResult(null)}
                    className="self-start cursor-pointer text-xs font-medium text-[#939BB0] hover:text-[#F4F6FB] whitespace-nowrap shrink-0"
                  >
                    Dismiss
                  </button>
                </div>

                {latestResult.attempts.length > 0 && (
                  <div className="mt-5 divide-y divide-white/[0.06] border-t border-white/[0.08]">
                    {latestResult.attempts.map((attempt, idx) => (
                      <div
                        key={`${attempt.scheme}-${idx}`}
                        className="flex flex-col gap-1 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="font-mono text-[#D8DCE8] break-all">
                          {attempt.url}
                        </span>
                        <span className="text-[#939BB0] tabular-nums sm:text-right">
                          {attempt.status !== null
                            ? attempt.scheme === 'raknet'
                              ? 'UDP PONG'
                              : `HTTP ${attempt.status}`
                            : 'No response'}{' '}
                          · {attempt.elapsedMs} ms · {attempt.reason}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <section className="rounded-xl border border-white/[0.08] bg-[#181B27] p-6 lg:col-span-6">
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#F4F6FB]">Saved server list</h2>
                    <p className="mt-0.5 text-xs text-[#939BB0]">
                      Stored locally in this browser.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddServer((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add server</span>
                  </button>
                </div>

                {showAddServer && (
                  <form
                    onSubmit={handleAddServer}
                    className="mt-4 space-y-3 border-b border-white/[0.08] pb-5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={newLabel}
                        onChange={(event) => setNewLabel(event.target.value)}
                        placeholder="Label (optional)"
                        className="rounded-lg border border-white/10 bg-[#11131C] px-3 py-2 text-sm text-[#F4F6FB] placeholder:text-[#939BB0]/70 focus:border-[#FF78CF] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newAddress}
                        onChange={(event) => {
                          setNewAddress(event.target.value);
                          if (newServerError) setNewServerError(null);
                        }}
                        placeholder="host:port (required)"
                        className="rounded-lg border border-white/10 bg-[#11131C] px-3 py-2 font-mono text-sm text-[#F4F6FB] placeholder:font-sans placeholder:text-[#939BB0]/70 focus:border-[#FF78CF] focus:outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={newNote}
                      onChange={(event) => setNewNote(event.target.value)}
                      placeholder="Note (optional)"
                      className="w-full rounded-lg border border-white/10 bg-[#11131C] px-3 py-2 text-sm text-[#F4F6FB] placeholder:text-[#939BB0]/70 focus:border-[#FF78CF] focus:outline-none"
                    />
                    {newServerError && (
                      <p className="text-xs text-rose-400" role="alert">
                        {newServerError}
                      </p>
                    )}
                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        className="cursor-pointer rounded-lg bg-[#FF78CF] px-4 py-1.5 text-xs font-semibold text-[#11131C] hover:opacity-90 whitespace-nowrap shrink-0"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddServer(false);
                          setNewServerError(null);
                        }}
                        className="cursor-pointer px-2 py-1.5 text-xs text-[#939BB0] hover:text-[#F4F6FB] whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {servers.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-[#D8DCE8]">No saved servers yet.</p>
                    <p className="mt-1 text-xs text-[#939BB0]">
                      Add a Java or Bedrock Dedicated Server address to probe it quickly.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {servers.map((entry) => {
                      const parsed = parseServerAddress(entry.address);
                      const candidate =
                        parsed.address !== null && shouldProbePort(config, parsed.address.port);
                      return (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between gap-4 py-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#F4F6FB]">
                              {entry.label}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-xs text-[#939BB0] tabular-nums">
                              {entry.address} · {candidate ? 'Probed port' : 'Vanilla bypass'}
                            </p>
                            {entry.note && (
                              <p className="mt-0.5 truncate text-xs text-[#939BB0]">
                                {entry.note}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={probing}
                              onClick={() => void runProbe(entry.address)}
                              className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] disabled:opacity-50 whitespace-nowrap"
                            >
                              Probe
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${entry.label}`}
                              onClick={() => handleDeleteServer(entry.id)}
                              className="cursor-pointer rounded-lg p-1.5 text-[#939BB0] transition-colors hover:bg-white/[0.06] hover:text-rose-400"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-white/[0.08] bg-[#181B27] p-6 lg:col-span-6">
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#F4F6FB]">Recent checks</h2>
                    <p className="mt-0.5 text-xs text-[#939BB0]">
                      Click a detected entry to reopen its screen.
                    </p>
                  </div>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistory([])}
                      className="cursor-pointer text-xs font-medium text-[#939BB0] hover:text-[#F4F6FB] whitespace-nowrap shrink-0"
                    >
                      Clear history
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="py-10 text-center">
                    <Clock
                      className="mx-auto mb-2 h-5 w-5 text-[#939BB0]/70"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[#D8DCE8]">No checks recorded yet.</p>
                    <p className="mt-1 text-xs text-[#939BB0]">
                      Enter a server address above to run a live NetherNet check.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {history.map((item, idx) => (
                      <li
                        key={`${item.checkedAt}-${item.host}-${item.port}-${idx}`}
                        className="flex items-center justify-between gap-4 py-3.5"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          {item.status === 'bedrock_detected' ? (
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE6A2]"
                              aria-hidden="true"
                            />
                          ) : item.status === 'bypassed' ? (
                            <SkipForward
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#939BB0]"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertCircle
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD27A]"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-mono text-sm text-[#F4F6FB] tabular-nums">
                              {item.host}:{item.port}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#939BB0] tabular-nums">
                              {item.status === 'bedrock_detected' && item.info
                                ? `Bedrock ${item.info.version} · Protocol ${item.info.protocol} · ${item.elapsedMs} ms`
                                : item.status === 'bypassed'
                                  ? `Bypassed to vanilla · ${item.elapsedMs} ms`
                                  : `Vanilla fallback · ${item.elapsedMs} ms`}
                            </p>
                          </div>
                        </div>

                        {item.status === 'bedrock_detected' && item.info ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDetectedScreenResult({ result: item, isPreview: false })
                            }
                            className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#7BE6A2] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
                          >
                            View
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={probing}
                            onClick={() => void runProbe(`${item.host}:${item.port}`)}
                            className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            Retry
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'config' && (
          <ConfigPanel config={config} onChange={setConfig} />
        )}

        {activeTab === 'tests' && (
          <ParserTestsPanel onPreviewDetected={handleOpenPreview} />
        )}

        {activeTab === 'compatibility' && <CompatibilityPanel />}

        {activeTab === 'modfiles' && <ModExportPanel config={config} />}
      </main>

      <footer className="border-t border-white/[0.08] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-xs text-[#939BB0] sm:flex-row">
          <span>Chika Java-to-Bedrock Swapper · Detection prototype by DG2BOSS</span>
          <span>Read-only NetherNet /v1/join detector · No credentials collected</span>
        </div>
      </footer>
    </div>
  );
}
