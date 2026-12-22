import { useState } from 'react';
import { Play, CheckCircle2, XCircle, Eye } from 'lucide-react';
import {
  PARSER_TEST_CASES,
  explainRejection,
  formatGameType,
  parseBedrockResponse,
  runParserTestSuite,
  type ParserTestOutcome,
  type ProbeResult,
} from '../../shared/bedrockDetector';
import { MinecraftText } from './MinecraftText';

interface ParserTestsPanelProps {
  onPreviewDetected: (result: ProbeResult) => void;
}

export function ParserTestsPanel({ onPreviewDetected }: ParserTestsPanelProps) {
  const [outcomes, setOutcomes] = useState<ParserTestOutcome[]>(() => runParserTestSuite());
  const [customStatus, setCustomStatus] = useState('200');
  const [customContentType, setCustomContentType] = useState('application/json');
  const [customBody, setCustomBody] = useState(PARSER_TEST_CASES[0].body);

  const passedCount = outcomes.filter((item) => item.passed).length;

  const parsedStatus = Number.parseInt(customStatus, 10);
  const safeStatus = Number.isNaN(parsedStatus) ? 0 : parsedStatus;
  const customResult = parseBedrockResponse(safeStatus, customContentType, customBody);
  const customReason = explainRejection(safeStatus, customContentType, customBody);

  const handleRunSuite = () => {
    setOutcomes(runParserTestSuite());
  };

  const handleLoadFixture = (index: number) => {
    const fixture = PARSER_TEST_CASES[index];
    if (!fixture) return;
    setCustomStatus(String(fixture.status));
    setCustomContentType(fixture.contentType);
    setCustomBody(fixture.body);
  };

  const handlePreviewScreen = () => {
    if (!customResult) return;
    onPreviewDetected({
      host: 'play.example.invalid',
      port: 19132,
      status: 'bedrock_detected',
      info: customResult,
      schemeUsed: 'https',
      elapsedMs: 0,
      attempts: [],
      summary: 'UI preview using parsed test fixture payload.',
      checkedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="mx-auto w-full max-w-5xl py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FB]">
            Metadata parser verification
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#939BB0]">
            Direct TypeScript port of{' '}
            <span className="font-mono text-[#D8DCE8]">BedrockNetherNetDetectorTest.java</span>.
            Checks strict 2xx status, <span className="font-mono text-[#D8DCE8]">application/json</span>{' '}
            content type, valid JSON object, and required fields (name, version, protocol &gt; 0).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunSuite}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#FF78CF] px-4 py-2 text-sm font-semibold text-[#11131C] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>Run test suite</span>
        </button>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-white/[0.08] pb-3">
          <h2 className="text-base font-semibold text-[#F4F6FB]">Unit test assertions</h2>
          <span
            className={`font-mono text-sm tabular-nums ${
              passedCount === outcomes.length ? 'text-[#7BE6A2]' : 'text-[#FFD27A]'
            }`}
          >
            {passedCount} / {outcomes.length} passed
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {outcomes.map((outcome) => (
            <div
              key={outcome.testCase.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  {outcome.passed ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#7BE6A2]"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  )}
                  <span className="text-sm font-medium text-[#F4F6FB]">
                    {outcome.testCase.name}
                  </span>
                  <span className="font-mono text-xs text-[#939BB0]">
                    {outcome.testCase.status} · {outcome.testCase.contentType}
                  </span>
                </div>
                <p className="mt-1 pl-6.5 text-xs text-[#939BB0]">{outcome.detail}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleLoadFixture(
                    PARSER_TEST_CASES.findIndex((item) => item.id === outcome.testCase.id)
                  )
                }
                className="self-start cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#D8DCE8] transition-colors hover:bg-white/[0.06] sm:self-center whitespace-nowrap shrink-0"
              >
                Load in sandbox
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#181B27] p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-[#F4F6FB]">Response parser sandbox</h2>
          <p className="mt-1 text-sm text-[#939BB0]">
            Paste any <span className="font-mono text-[#D8DCE8]">GET /v1/join</span> HTTP response
            to inspect how <span className="font-mono text-[#D8DCE8]">parseResponse</span> evaluates
            it.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="sandbox-status"
                  className="mb-1.5 block text-xs font-medium text-[#D8DCE8]"
                >
                  HTTP status
                </label>
                <input
                  id="sandbox-status"
                  type="number"
                  value={customStatus}
                  onChange={(event) => setCustomStatus(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#11131C] px-3 py-2 font-mono text-sm text-[#F4F6FB] focus:border-[#FF78CF] focus:outline-none tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="sandbox-content-type"
                  className="mb-1.5 block text-xs font-medium text-[#D8DCE8]"
                >
                  Content-Type header
                </label>
                <input
                  id="sandbox-content-type"
                  type="text"
                  value={customContentType}
                  onChange={(event) => setCustomContentType(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#11131C] px-3 py-2 font-mono text-sm text-[#F4F6FB] focus:border-[#FF78CF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="sandbox-body"
                className="mb-1.5 block text-xs font-medium text-[#D8DCE8]"
              >
                Response body
              </label>
              <textarea
                id="sandbox-body"
                rows={6}
                value={customBody}
                onChange={(event) => setCustomBody(event.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#11131C] p-3 font-mono text-xs leading-relaxed text-[#F4F6FB] focus:border-[#FF78CF] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg bg-[#11131C] p-5 lg:col-span-5">
            <div>
              <p className="text-xs text-[#939BB0]">Parse verdict</p>
              {customResult ? (
                <>
                  <p className="mt-2 text-lg font-semibold text-[#7BE6A2]">
                    Accepted as Bedrock metadata
                  </p>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-[#939BB0]">Name</dt>
                      <dd className="text-right font-medium text-[#F4F6FB]">
                        <MinecraftText text={customResult.name} />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-[#939BB0]">Version</dt>
                      <dd className="font-mono text-[#F4F6FB] tabular-nums">
                        {customResult.version}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-[#939BB0]">Protocol</dt>
                      <dd className="font-mono text-[#F4F6FB] tabular-nums">
                        {customResult.protocol}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-[#939BB0]">World</dt>
                      <dd className="text-right text-[#F4F6FB]">
                        {customResult.level || 'Not supplied'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-[#939BB0]">Players</dt>
                      <dd className="font-mono text-[#F4F6FB] tabular-nums">
                        {customResult.players} / {customResult.maxPlayers}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#939BB0]">Game type</dt>
                      <dd className="text-[#F4F6FB]">{formatGameType(customResult.gameType)}</dd>
                    </div>
                  </dl>
                </>
              ) : (
                <>
                  <p className="mt-2 text-lg font-semibold text-[#FFD27A]">
                    Rejected — vanilla fallback
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#D8DCE8]">{customReason}</p>
                </>
              )}
            </div>

            {customResult && (
              <button
                type="button"
                onClick={handlePreviewScreen}
                className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F6FB] transition-colors hover:bg-white/[0.06] whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview detection screen</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
