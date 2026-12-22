export interface BedrockServerInfo {
  name: string;
  version: string;
  protocol: number;
  level: string;
  players: number;
  maxPlayers: number;
  gameType: number;
}

export interface BedrockDetectionConfig {
  enabled: boolean;
  probePorts: number[];
  timeoutMillis: number;
}

export interface ParsedServerAddress {
  host: string;
  port: number;
  raw: string;
  usedDefaultPort: boolean;
}

export interface PortParseResult {
  ports: number[];
  warnings: string[];
}

export interface ProbeAttempt {
  scheme: 'https' | 'http' | 'raknet';
  url: string;
  status: number | null;
  contentType: string;
  elapsedMs: number;
  outcome: 'matched' | 'rejected' | 'redirect_blocked' | 'timeout' | 'unreachable';
  reason: string;
  redirectLocation?: string;
}

export interface ProbeResult {
  host: string;
  port: number;
  status: 'bedrock_detected' | 'vanilla_fallback' | 'bypassed';
  info: BedrockServerInfo | null;
  schemeUsed: 'https' | 'http' | 'raknet' | null;
  elapsedMs: number;
  attempts: ProbeAttempt[];
  summary: string;
  checkedAt: string;
}

export interface SavedServerEntry {
  id: string;
  label: string;
  address: string;
  note: string;
}

export interface ParserTestCase {
  id: string;
  name: string;
  status: number;
  contentType: string;
  body: string;
  expectPresent: boolean;
  expectedName?: string;
  expectedVersion?: string;
  expectedProtocol?: number;
}

export interface ParserTestOutcome {
  testCase: ParserTestCase;
  passed: boolean;
  result: BedrockServerInfo | null;
  detail: string;
}

export const DEFAULT_CONFIG: BedrockDetectionConfig = {
  enabled: true,
  probePorts: [19132, 19151],
  timeoutMillis: 1500,
};

export const MIN_TIMEOUT_MS = 200;
export const MAX_TIMEOUT_MS = 3000;
export const DEFAULT_JAVA_PORT = 25565;

export function clampTimeoutMillis(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CONFIG.timeoutMillis;
  return Math.max(MIN_TIMEOUT_MS, Math.min(MAX_TIMEOUT_MS, Math.round(value)));
}

export function parseProbePorts(raw: string): PortParseResult {
  const ports: number[] = [];
  const seen = new Set<number>();
  const warnings: string[] = [];

  for (const rawPart of raw.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    if (!/^\d+$/.test(part)) {
      warnings.push(`Ignored invalid port "${part}"`);
      continue;
    }
    const parsed = Number.parseInt(part, 10);
    if (parsed < 1 || parsed > 65535) {
      warnings.push(`Ignored out-of-range port "${part}" (must be 1–65535)`);
      continue;
    }
    if (!seen.has(parsed)) {
      seen.add(parsed);
      ports.push(parsed);
    }
  }

  return { ports, warnings };
}

export function shouldProbePort(config: BedrockDetectionConfig, port: number): boolean {
  return config.enabled && config.probePorts.includes(port);
}

export function serializeProperties(config: BedrockDetectionConfig): string {
  const lines = [
    '# Chika Java-to-Bedrock Swapper',
    `enabled=${config.enabled}`,
    `probe-ports=${config.probePorts.join(',')}`,
    `timeout-millis=${clampTimeoutMillis(config.timeoutMillis)}`,
    '',
  ];
  return lines.join('\n');
}

export function parseProperties(raw: string): {
  config: BedrockDetectionConfig;
  warnings: string[];
} {
  const warnings: string[] = [];
  const map = new Map<string, string>();

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const eqIndex = line.indexOf('=');
    const colonIndex = line.indexOf(':');
    let sep = eqIndex;
    if (sep === -1 || (colonIndex !== -1 && colonIndex < sep)) {
      sep = colonIndex;
    }
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    const val = line.slice(sep + 1).trim();
    map.set(key, val);
  }

  const enabledRaw = map.get('enabled');
  const enabled = enabledRaw === undefined ? true : enabledRaw.toLowerCase() === 'true';

  const portsRaw = map.get('probe-ports') ?? '19132,19151';
  const parsedPorts = parseProbePorts(portsRaw);
  warnings.push(...parsedPorts.warnings);

  const timeoutRaw = map.get('timeout-millis');
  let timeoutMillis = DEFAULT_CONFIG.timeoutMillis;
  if (timeoutRaw !== undefined) {
    const parsed = Number.parseInt(timeoutRaw, 10);
    if (Number.isNaN(parsed)) {
      warnings.push(`Invalid timeout-millis "${timeoutRaw}"; using 700ms default.`);
    } else {
      timeoutMillis = clampTimeoutMillis(parsed);
      if (timeoutMillis !== parsed) {
        warnings.push(`Clamped timeout-millis from ${parsed}ms to ${timeoutMillis}ms.`);
      }
    }
  }

  return {
    config: {
      enabled,
      probePorts: parsedPorts.ports,
      timeoutMillis,
    },
    warnings,
  };
}

export function parseServerAddress(input: string): {
  address: ParsedServerAddress | null;
  error: string | null;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { address: null, error: 'Enter a server host or host:port address.' };
  }
  if (/^[a-zA-Z]+:\/\//.test(trimmed)) {
    return {
      address: null,
      error: 'Enter a Minecraft host or host:port without http:// or https://.',
    };
  }
  if (/[\s/?#@]/.test(trimmed)) {
    return {
      address: null,
      error: 'Server address cannot contain spaces, slashes, query strings, or credentials.',
    };
  }

  let host = trimmed;
  let port = DEFAULT_JAVA_PORT;
  let usedDefaultPort = true;

  if (trimmed.startsWith('[')) {
    const closing = trimmed.indexOf(']');
    if (closing === -1) {
      return { address: null, error: 'Unclosed IPv6 bracket in server address.' };
    }
    host = trimmed.slice(1, closing);
    const rest = trimmed.slice(closing + 1);
    if (rest) {
      if (!rest.startsWith(':')) {
        return { address: null, error: 'Expected ":port" after closing IPv6 bracket.' };
      }
      const portStr = rest.slice(1);
      if (!/^\d+$/.test(portStr)) {
        return { address: null, error: `Invalid port "${portStr}".` };
      }
      port = Number.parseInt(portStr, 10);
      usedDefaultPort = false;
    }
  } else {
    const firstColon = trimmed.indexOf(':');
    const lastColon = trimmed.lastIndexOf(':');
    if (firstColon !== -1 && firstColon === lastColon) {
      host = trimmed.slice(0, lastColon);
      const portStr = trimmed.slice(lastColon + 1);
      if (!portStr) {
        return { address: null, error: 'Port number is missing after ":".' };
      }
      if (!/^\d+$/.test(portStr)) {
        return { address: null, error: `Invalid port "${portStr}".` };
      }
      port = Number.parseInt(portStr, 10);
      usedDefaultPort = false;
    } else if (firstColon !== lastColon) {
      // Bare IPv6 literal without brackets
      host = trimmed;
    }
  }

  if (!host) {
    return { address: null, error: 'Server host cannot be empty.' };
  }
  if (port < 1 || port > 65535) {
    return { address: null, error: `Port ${port} is out of range (1–65535).` };
  }

  return {
    address: { host, port, raw: trimmed, usedDefaultPort },
    error: null,
  };
}

function stringValue(obj: Record<string, unknown>, key: string): string {
  const value = obj[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function intValue(obj: Record<string, unknown>, key: string): number {
  const value = obj[key];
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^-?\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      if (Number.isSafeInteger(parsed)) return parsed;
    }
  }
  return 0;
}

/**
 * Exact TypeScript port of BedrockNetherNetDetector.parseResponse(status, contentType, body).
 */
export function parseBedrockResponse(
  status: number,
  contentType: string | null | undefined,
  body: string | null | undefined
): BedrockServerInfo | null {
  if (
    status < 200 ||
    status >= 300 ||
    !contentType ||
    !contentType.toLowerCase().includes('application/json') ||
    !body ||
    !body.trim()
  ) {
    return null;
  }

  try {
    const element: unknown = JSON.parse(body);
    if (element === null || typeof element !== 'object' || Array.isArray(element)) {
      return null;
    }
    const json = element as Record<string, unknown>;
    const name = stringValue(json, 'name');
    const version = stringValue(json, 'version');
    const protocol = intValue(json, 'protocol');
    if (!name.trim() || !version.trim() || protocol <= 0) {
      return null;
    }
    return {
      name,
      version,
      protocol,
      level: stringValue(json, 'level'),
      players: intValue(json, 'players'),
      maxPlayers: intValue(json, 'maxPlayers'),
      gameType: intValue(json, 'gameType'),
    };
  } catch {
    return null;
  }
}

export function explainRejection(
  status: number,
  contentType: string | null | undefined,
  body: string | null | undefined
): string {
  if (status >= 300 && status < 400) return `Redirect blocked (HTTP ${status})`;
  if (status < 200 || status >= 300) return `Non-success HTTP status (${status})`;
  if (!contentType || !contentType.toLowerCase().includes('application/json')) {
    return `Unexpected content-type "${contentType || 'missing'}" (expected application/json)`;
  }
  if (!body || !body.trim()) return 'Empty response body';
  try {
    const element: unknown = JSON.parse(body);
    if (element === null || typeof element !== 'object' || Array.isArray(element)) {
      return 'JSON root must be an object';
    }
    const json = element as Record<string, unknown>;
    const missing: string[] = [];
    if (!stringValue(json, 'name').trim()) missing.push('name');
    if (!stringValue(json, 'version').trim()) missing.push('version');
    if (intValue(json, 'protocol') <= 0) missing.push('protocol (> 0)');
    if (missing.length > 0) {
      return `Missing or invalid required field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`;
    }
    return 'Valid NetherNet metadata';
  } catch {
    return 'Response body is not valid JSON';
  }
}

export function formatGameType(gameType: number): string {
  if (gameType === 0) return 'Survival';
  if (gameType === 1) return 'Creative';
  if (gameType === 2) return 'Adventure';
  if (gameType === 3) return 'Spectator';
  return `Mode ${gameType}`;
}

export interface MinecraftTextSegment {
  text: string;
  color: string | null;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
}

const MINECRAFT_COLOR_MAP = new Map<string, string>([
  ['0', '#6B7280'], // black lifted for dark canvas legibility
  ['1', '#5B84FF'], // dark blue lifted for dark canvas legibility
  ['2', '#49B86D'], // dark green
  ['3', '#3EB8C4'], // dark aqua
  ['4', '#E06464'], // dark red
  ['5', '#C074E0'], // dark purple
  ['6', '#F4AE52'], // gold
  ['7', '#C5CBD8'], // gray
  ['8', '#8E95AA'], // dark gray
  ['9', '#77A8FF'], // blue
  ['a', '#7BE6A2'], // green
  ['b', '#73E8F5'], // aqua
  ['c', '#FF8080'], // red
  ['d', '#FF8AD8'], // light purple
  ['e', '#FFE07D'], // yellow
  ['f', '#F4F6FB'], // white
]);

export function stripMinecraftFormatting(input: string): string {
  return input.replace(/§[0-9a-fk-or]/gi, '');
}

export function parseMinecraftFormattedText(input: string): MinecraftTextSegment[] {
  const segments: MinecraftTextSegment[] = [];
  let color: string | null = null;
  let bold = false;
  let italic = false;
  let underline = false;
  let strikethrough = false;
  let buffer = '';

  const flush = () => {
    if (!buffer) return;
    segments.push({ text: buffer, color, bold, italic, underline, strikethrough });
    buffer = '';
  };

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '§' && i + 1 < input.length) {
      const code = input[i + 1].toLowerCase();
      if (MINECRAFT_COLOR_MAP.has(code)) {
        flush();
        color = MINECRAFT_COLOR_MAP.get(code) ?? null;
        bold = false;
        italic = false;
        underline = false;
        strikethrough = false;
        i += 1;
        continue;
      }
      if (code === 'l') {
        flush();
        bold = true;
        i += 1;
        continue;
      }
      if (code === 'o') {
        flush();
        italic = true;
        i += 1;
        continue;
      }
      if (code === 'n') {
        flush();
        underline = true;
        i += 1;
        continue;
      }
      if (code === 'm') {
        flush();
        strikethrough = true;
        i += 1;
        continue;
      }
      if (code === 'r') {
        flush();
        color = null;
        bold = false;
        italic = false;
        underline = false;
        strikethrough = false;
        i += 1;
        continue;
      }
      if (code === 'k') {
        i += 1;
        continue;
      }
    }
    buffer += ch;
  }

  flush();
  return segments;
}

function parseRakNetGameMode(raw: string | undefined): number {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'survival') return 0;
  if (normalized === 'creative') return 1;
  if (normalized === 'adventure') return 2;
  if (normalized === 'spectator') return 3;
  return 0;
}

/**
 * Parses a RakNet ID_UNCONNECTED_PONG (0x1c) advertisement string:
 * MCPE;<motd>;<protocol>;<version>;<players>;<maxPlayers>;<serverId>;<level>;<gameMode>;...
 */
export function parseRakNetPongPayload(payload: string): BedrockServerInfo | null {
  if (!payload || !payload.trim()) return null;
  const parts = payload.split(';');
  const edition = (parts[0] ?? '').trim().toUpperCase();
  if (edition !== 'MCPE' && edition !== 'MCEE') return null;

  const name = (parts[1] ?? '').trim();
  const protocol = Number.parseInt((parts[2] ?? '').trim(), 10);
  const version = (parts[3] ?? '').trim();
  if (!name || !version || !Number.isInteger(protocol) || protocol <= 0) {
    return null;
  }

  const playersRaw = Number.parseInt((parts[4] ?? '').trim(), 10);
  const maxPlayersRaw = Number.parseInt((parts[5] ?? '').trim(), 10);
  const level = (parts[7] ?? '').trim();
  const gameType = parseRakNetGameMode(parts[8]);

  return {
    name,
    version,
    protocol,
    level,
    players: Number.isInteger(playersRaw) && playersRaw >= 0 ? playersRaw : 0,
    maxPlayers: Number.isInteger(maxPlayersRaw) && maxPlayersRaw >= 0 ? maxPlayersRaw : 0,
    gameType,
  };
}

/**
 * Exact port of BedrockNetherNetDetectorTest.java JUnit assertions.
 */
export const PARSER_TEST_CASES: ParserTestCase[] = [
  {
    id: 'acceptsValidMetadata',
    name: 'Accepts valid metadata',
    status: 200,
    contentType: 'application/json',
    body: '{"name":"Bedrock Dedicated Server","protocol":2177,"version":"1.26.50","level":"Bedrock level","players":2,"maxPlayers":10,"gameType":0}',
    expectPresent: true,
    expectedName: 'Bedrock Dedicated Server',
    expectedVersion: '1.26.50',
    expectedProtocol: 2177,
  },
  {
    id: 'rejectsNonSuccess',
    name: 'Rejects non-success status',
    status: 404,
    contentType: 'application/json',
    body: '{}',
    expectPresent: false,
  },
  {
    id: 'rejectsHtml',
    name: 'Rejects HTML content type',
    status: 200,
    contentType: 'text/html',
    body: '<html/>',
    expectPresent: false,
  },
  {
    id: 'rejectsInvalidJson',
    name: 'Rejects invalid JSON body',
    status: 200,
    contentType: 'application/json',
    body: '{invalid',
    expectPresent: false,
  },
  {
    id: 'rejectsMissingRequiredFields',
    name: 'Rejects missing required fields',
    status: 200,
    contentType: 'application/json',
    body: '{"name":"test","version":"1.26.50"}',
    expectPresent: false,
  },
];

export function runParserTestSuite(): ParserTestOutcome[] {
  return PARSER_TEST_CASES.map((testCase) => {
    const result = parseBedrockResponse(testCase.status, testCase.contentType, testCase.body);
    if (testCase.expectPresent) {
      const matches =
        result !== null &&
        result.name === testCase.expectedName &&
        result.version === testCase.expectedVersion &&
        result.protocol === testCase.expectedProtocol;
      return {
        testCase,
        passed: matches,
        result,
        detail: matches
          ? `Matched ${result.name} (${result.version}, protocol ${result.protocol})`
          : 'Expected valid BedrockServerInfo fields but parse returned mismatch or null.',
      };
    }
    const passed = result === null;
    return {
      testCase,
      passed,
      result,
      detail: passed
        ? `Correctly rejected: ${explainRejection(testCase.status, testCase.contentType, testCase.body)}`
        : 'Expected rejection (null), but metadata was accepted.',
    };
  });
}
