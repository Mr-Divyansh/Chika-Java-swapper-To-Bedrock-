import { useState } from 'react';
import {
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Globe,
  Server,
  Radio,
  Circle,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  formatGameType,
  stripMinecraftFormatting,
  type ProbeResult,
} from '../../shared/bedrockDetector';
import { MinecraftText } from './MinecraftText';

interface BedrockDetectedViewProps {
  result: ProbeResult;
  onBack: () => void;
  onOpenModFiles: () => void;
  isPreview?: boolean;
}

interface JoinStage {
  id: string;
  label: string;
  detail: string;
  state: 'done' | 'blocked' | 'pending';
}

export function BedrockDetectedView({
  result,
  onBack,
  onOpenModFiles,
  isPreview = false,
}: BedrockDetectedViewProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [joinRequested, setJoinRequested] = useState(false);

  const info = result.info;
  if (!info) return null;

  const hasPlayers = info.maxPlayers > 0 || info.players > 0;

  const schemeLabel =
    result.schemeUsed === 'https'
      ? 'HTTPS NetherNet'
      : result.schemeUsed === 'http'
        ? 'HTTP fallback'
        : result.schemeUsed === 'raknet'
          ? 'UDP RakNet'
          : '';

  const cleanName = stripMinecraftFormatting(info.name);

  const joinStages: JoinStage[] = [
    {
      id: 'detect',
      label:
        result.schemeUsed === 'raknet'
          ? 'Bedrock RakNet UDP ping check'
          : 'NetherNet /v1/join signaling check',
      detail: isPreview
        ? `Validated test fixture metadata for ${cleanName} (Bedrock ${info.version}).`
        : `Confirmed ${cleanName} via ${schemeLabel} in ${result.elapsedMs} ms.`,
      state: 'done',
    },
    {
      id: 'profile',
      label: 'Bedrock rules confirmation & Java client preservation',
      detail:
        'User confirmed Bedrock server rules apply while keeping the Minecraft Java client active.',
      state: 'done',
    },
    {
      id: 'auth',
      label: 'Official Microsoft / Xbox authentication & GameServerToken',
      detail:
        'Not implemented in this release yet. Joining online-mode Bedrock servers requires official Xbox auth, client key pair signing, and a valid GameServerToken (cracked/unofficial auth bypasses are not supported).',
      state: 'blocked',
    },
    {
      id: 'transport',
      label: 'WebRTC / NetherNet ICE, SDP & data channels',
      detail: 'Blocked until Stage 3 authentication is implemented.',
      state: 'pending',
    },
    {
      id: 'bridge',
      label: 'Bedrock login & Java ↔ Bedrock packet translation',
      detail:
        'Blocked until transport and exact-version Bedrock codecs (chunks, entities, combat, inventory) are built.',
      state: 'pending',
    },
  ];

  return (
    <section
      aria-label="Bedrock server detected"
      className="mx-auto w-full max-w-3xl py-8 md:py-12"
    >
      <div className="rounded-xl border border-white/10 bg-[#181B27] p-8 md:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 h-16 w-16 overflow-hidden rounded-xl border border-white/10 bg-[#11131C]">
            <img
              src="/chika-icon.png"
              alt="Chika Java-to-Bedrock Swapper icon"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <p className="font-display text-sm font-semibold tracking-wide text-[#FF78CF]">
            Chika Java-to-Bedrock Swapper
            {isPreview && (
              <span className="font-sans font-normal text-[#939BB0]">
                {' '}
                · Preview from test fixture
              </span>
            )}
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#7BE6A2] md:text-4xl">
            Are you sure you want to join this Bedrock world?
          </h1>

          <p className="mt-6 text-2xl font-semibold text-[#F4F6FB]">
            <MinecraftText text={info.name} />
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-[#D8DCE8]">
            <span>Bedrock {info.version}</span>
            <span aria-hidden="true" className="text-[#939BB0]">
              ·
            </span>
            <span className="font-mono tabular-nums">Protocol {info.protocol}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-sm text-[#D8DCE8] tabular-nums">
            <span>
              {result.host}:{result.port}
            </span>
            {result.schemeUsed && (
              <>
                <span aria-hidden="true" className="text-[#939BB0]">
                  ·
                </span>
                <span>{schemeLabel}</span>
              </>
            )}
            {!isPreview && (
              <>
                <span aria-hidden="true" className="text-[#939BB0]">
                  ·
                </span>
                <span>{result.elapsedMs} ms</span>
              </>
            )}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 border-y border-white/[0.08] py-6 sm:grid-cols-3">
          <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
            <span className="text-xs text-[#939BB0]">World</span>
            <span className="mt-1 text-sm font-medium text-[#F4F6FB]">
              {info.level.trim() ? info.level : 'Not reported'}
            </span>
          </div>

          <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
            <span className="text-xs text-[#939BB0]">Players</span>
            <span className="mt-1 font-mono text-sm font-medium text-[#F4F6FB] tabular-nums">
              {hasPlayers ? `${info.players} / ${info.maxPlayers}` : 'Not reported'}
            </span>
          </div>

          <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
            <span className="text-xs text-[#939BB0]">Game type</span>
            <span className="mt-1 text-sm font-medium text-[#F4F6FB]">
              {formatGameType(info.gameType)}
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-start gap-3 rounded-lg bg-[#7BE6A2]/[0.08] px-4 py-3 text-sm text-[#7BE6A2]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {result.schemeUsed === 'raknet'
                ? 'Bedrock server detected via RakNet UDP ping. '
                : 'NetherNet signaling endpoint detected. '}
              Chika stays dormant on regular Java servers and only prompts on confirmed Bedrock
              endpoints.
            </span>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-[#11131C] p-4">
            <input
              id="confirm-bedrock-join"
              type="checkbox"
              checked={confirmed}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                if (!event.target.checked) setJoinRequested(false);
              }}
              className="mt-1 h-4 w-4 cursor-pointer rounded accent-[#FF78CF]"
            />
            <label
              htmlFor="confirm-bedrock-join"
              className="cursor-pointer text-sm leading-relaxed text-[#D8DCE8]"
            >
              Yes, I want to join this Bedrock world while staying on Minecraft Java Edition. I
              understand Bedrock server rules (including combat and spam rules) apply inside the
              world.
            </label>
          </div>
        </div>

        {joinRequested && (
          <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#11131C] p-5">
            <div className="flex items-start gap-3 border-b border-white/[0.08] pb-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD27A]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#FFD27A]">
                  Stopped at authentication stage — playable bridge not built yet
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#D8DCE8]">
                  This build can detect and confirm Bedrock NetherNet servers, but cannot enter
                  gameplay yet. The steps below show exactly what is complete and what still needs
                  to be implemented in the Fabric mod.
                </p>
              </div>
            </div>

            <ol className="mt-4 space-y-3">
              {joinStages.map((stage) => (
                <li key={stage.id} className="flex items-start gap-3 text-xs">
                  {stage.state === 'done' ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE6A2]"
                      aria-hidden="true"
                    />
                  ) : stage.state === 'blocked' ? (
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD27A]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="mt-1 h-3 w-3 shrink-0 text-[#939BB0]/60"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p
                      className={
                        stage.state === 'done'
                          ? 'font-medium text-[#F4F6FB]'
                          : stage.state === 'blocked'
                            ? 'font-medium text-[#FFD27A]'
                            : 'font-medium text-[#939BB0]'
                      }
                    >
                      {stage.label}
                    </p>
                    <p className="mt-0.5 text-[#939BB0]">{stage.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 flex justify-end border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={onOpenModFiles}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#FF78CF] hover:underline whitespace-nowrap"
              >
                <span>Open Fabric mod source &amp; build guide</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {result.attempts.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-semibold text-[#F4F6FB]">Probe trace</h2>
            <div className="mt-3 divide-y divide-white/[0.06] border-y border-white/[0.08]">
              {result.attempts.map((attempt, index) => (
                <div
                  key={`${attempt.scheme}-${index}`}
                  className="flex flex-col gap-1 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2 font-mono text-[#D8DCE8]">
                    {attempt.scheme === 'https' ? (
                      <Globe className="h-3.5 w-3.5 shrink-0 text-[#7BE6A2]" aria-hidden="true" />
                    ) : attempt.scheme === 'raknet' ? (
                      <Radio className="h-3.5 w-3.5 shrink-0 text-[#FF78CF]" aria-hidden="true" />
                    ) : (
                      <Server className="h-3.5 w-3.5 shrink-0 text-[#FFD27A]" aria-hidden="true" />
                    )}
                    <span className="break-all">{attempt.url}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#939BB0] tabular-nums">
                    <span className="font-mono">
                      {attempt.status !== null
                        ? attempt.scheme === 'raknet'
                          ? 'UDP PONG'
                          : `HTTP ${attempt.status}`
                        : 'No response'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{attempt.elapsedMs} ms</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        attempt.outcome === 'matched' ? 'text-[#7BE6A2]' : 'text-[#D8DCE8]'
                      }
                    >
                      {attempt.reason}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={!confirmed}
            onClick={() => setJoinRequested(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#FF78CF] px-6 py-2.5 text-sm font-semibold text-[#11131C] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <span>Join Bedrock world</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to server list</span>
          </button>
        </div>
      </div>
    </section>
  );
}
