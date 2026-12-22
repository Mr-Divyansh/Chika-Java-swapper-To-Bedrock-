import { Check, Circle, ArrowRight, ShieldCheck } from 'lucide-react';

interface RoadmapPhase {
  title: string;
  items: { label: string; done: boolean }[];
}

const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    title: 'Phase 0. Foundation',
    items: [
      { label: 'Fabric 26.1.2 split source sets', done: true },
      { label: 'Java 25 build configuration and wrapper', done: true },
      { label: 'Mod metadata and supplied icon packaging', done: true },
      { label: 'CI build workflow', done: true },
    ],
  },
  {
    title: 'Phase 1. NetherNet detection',
    items: [
      { label: 'Candidate port configuration', done: true },
      { label: 'HTTPS-first and HTTP-fallback GET /v1/join', done: true },
      { label: 'Async detection away from the UI/render thread', done: true },
      { label: 'Vanilla fallback for negative results', done: true },
      { label: 'Chika detection screen', done: true },
      { label: 'Metadata parser unit tests', done: true },
      { label: 'CI build and test pass', done: false },
      { label: 'Manual BDS 1.26.66.1 test', done: false },
      { label: 'Ordinary Java server regression test', done: false },
    ],
  },
  {
    title: 'Phase 2. Authenticated NetherNet client',
    items: [
      { label: 'GameServerToken acquisition', done: false },
      { label: 'Client key pair and signed identity assertion', done: false },
      { label: 'Full ICE gathering and SDP signaling', done: false },
      { label: 'Server identity validation and key trust', done: false },
      { label: 'Reliable and unreliable WebRTC data channels', done: false },
    ],
  },
  {
    title: 'Phase 3. Bedrock login and world entry',
    items: [
      { label: 'Exact-version packet codec', done: false },
      { label: 'Login and encryption', done: false },
      { label: 'Registry and world initialization', done: false },
    ],
  },
  {
    title: 'Phase 4. Gameplay translation',
    items: [
      { label: 'Movement, chunks, and blocks', done: false },
      { label: 'Entities, items, and effects', done: false },
      { label: 'Inventory, crafting, and containers', done: false },
      { label: 'Chat, commands, and resource packs', done: false },
    ],
  },
  {
    title: 'Phase 5. Release readiness',
    items: [
      { label: 'Interoperability tests and performance profiling', done: false },
      { label: 'Version compatibility matrix', done: false },
      { label: 'Reproducible releases', done: false },
    ],
  },
];

const SECURITY_GUARANTEES = [
  'Read-only GET /v1/join request sent only to the host and configured candidate port you enter.',
  'HTTPS is attempted first, with HTTP fallback for servers without valid HTTPS signaling.',
  'Redirects are disabled and every attempt enforces a bounded timeout (200–1500 ms).',
  'No Microsoft passwords, access tokens, or player credentials are collected.',
];

export function CompatibilityPanel() {
  return (
    <section className="mx-auto w-full max-w-5xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FB]">
          Protocol compatibility &amp; roadmap
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#939BB0]">
          Current build is a detection prototype only. A detection-only build is not a completed
          playable reverse bridge.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 border-y border-white/[0.08] py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#939BB0]">Java edition target</p>
          <p className="mt-1 font-mono text-base font-medium text-[#F4F6FB] tabular-nums">
            Minecraft 26.1.2
          </p>
        </div>
        <div>
          <p className="text-xs text-[#939BB0]">Original mod loader</p>
          <p className="mt-1 font-mono text-base font-medium text-[#F4F6FB] tabular-nums">
            Fabric 0.20.1+
          </p>
        </div>
        <div>
          <p className="text-xs text-[#939BB0]">Original runtime</p>
          <p className="mt-1 font-mono text-base font-medium text-[#F4F6FB] tabular-nums">
            Java 25+
          </p>
        </div>
        <div>
          <p className="text-xs text-[#939BB0]">Bedrock test target</p>
          <p className="mt-1 font-mono text-base font-medium text-[#F4F6FB] tabular-nums">
            BDS 1.26.66.1
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <h2 className="text-base font-semibold text-[#F4F6FB]">Detection pipeline</h2>
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
          <div className="rounded-lg bg-[#11131C] p-4">
            <p className="text-xs text-[#939BB0]">Step 1</p>
            <p className="mt-1 text-sm font-medium text-[#F4F6FB]">Check candidate port</p>
            <p className="mt-1 text-xs text-[#939BB0]">
              Non-configured ports skip probing and continue straight to vanilla Java.
            </p>
          </div>
          <ArrowRight
            className="hidden h-4 w-4 text-[#939BB0] md:block"
            aria-hidden="true"
          />
          <div className="rounded-lg bg-[#11131C] p-4">
            <p className="text-xs text-[#939BB0]">Step 2</p>
            <p className="mt-1 text-sm font-medium text-[#F4F6FB]">
              GET /v1/join (HTTPS then HTTP)
            </p>
            <p className="mt-1 text-xs text-[#939BB0]">
              Async read-only request with redirects disabled and bounded timeout.
            </p>
          </div>
          <ArrowRight
            className="hidden h-4 w-4 text-[#939BB0] md:block"
            aria-hidden="true"
          />
          <div className="rounded-lg bg-[#11131C] p-4">
            <p className="text-xs text-[#939BB0]">Step 3</p>
            <p className="mt-1 text-sm font-medium text-[#F4F6FB]">Route outcome</p>
            <p className="mt-1 text-xs text-[#939BB0]">
              Valid JSON shows the Bedrock detected screen; anything else resumes vanilla Java.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {ROADMAP_PHASES.map((phase) => (
          <div
            key={phase.title}
            className="rounded-xl border border-white/[0.08] bg-[#181B27] p-6"
          >
            <h3 className="text-base font-semibold text-[#F4F6FB]">{phase.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {phase.items.map((item) => (
                <li key={item.label} className="flex items-start gap-2.5 text-sm">
                  {item.done ? (
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE6A2]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="mt-1 h-3 w-3 shrink-0 text-[#939BB0]/60"
                      aria-hidden="true"
                    />
                  )}
                  <span className={item.done ? 'text-[#F4F6FB]' : 'text-[#939BB0]'}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#7BE6A2]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#F4F6FB]">Security model</h2>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-[#D8DCE8]">
          {SECURITY_GUARANTEES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
