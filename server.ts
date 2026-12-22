import express from 'express';
import crypto from 'node:crypto';
import dgram from 'node:dgram';
import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clampTimeoutMillis,
  explainRejection,
  parseBedrockResponse,
  parseRakNetPongPayload,
  stripMinecraftFormatting,
  type BedrockServerInfo,
  type ProbeAttempt,
  type ProbeResult,
} from './src/shared/bedrockDetector.ts';

const RAKNET_MAGIC = Buffer.from('00ffff00fefefefefdfdfdfd12345678', 'hex');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const HOST = '0.0.0.0';
const MAX_RESPONSE_BYTES = 64 * 1024;
const USER_AGENT = 'ChikaJavaSwapper/0.1.0';

function isBlockedHost(rawHost: string): string | null {
  const host = rawHost.trim().toLowerCase();
  if (!host) return 'Host is required.';
  if (/[\s/?#@]/.test(host) || /^[a-z]+:\/\//i.test(host)) {
    return 'Host must not contain schemes, paths, queries, whitespace, or credentials.';
  }
  if (
    host === 'metadata.google.internal' ||
    host === 'metadata.goog' ||
    host === 'metadata' ||
    host === '0.0.0.0'
  ) {
    return 'This host address is blocked for security.';
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const octets = host.split('.').map((part) => Number.parseInt(part, 10));
    if (octets[0] === 169 && octets[1] === 254) {
      return 'Link-local metadata addresses are blocked.';
    }
    if (octets[0] === 0) {
      return 'Unspecified IPv4 addresses are blocked.';
    }
  } else if (ipVersion === 6) {
    if (host.startsWith('fe80:') || host === '::') {
      return 'Link-local or unspecified IPv6 addresses are blocked.';
    }
  } else {
    // Hostname validation
    if (host.length > 253 || !/^[a-z0-9.-]+$/i.test(host)) {
      return 'Host contains invalid characters.';
    }
  }
  return null;
}

function formatUrlHost(host: string): string {
  return net.isIP(host) === 6 ? `[${host}]` : host;
}

function performSingleRequest(
  scheme: 'https' | 'http',
  host: string,
  port: number,
  timeoutMillis: number
): Promise<{ attempt: ProbeAttempt; body: string }> {
  const url = `${scheme}://${formatUrlHost(host)}:${port}/v1/join`;
  const start = Date.now();
  const client = scheme === 'https' ? https : http;

  return new Promise((resolve) => {
    let settled = false;
    let wallTimer: ReturnType<typeof setTimeout> | null = null;
    const finish = (attempt: ProbeAttempt, body: string) => {
      if (settled) return;
      settled = true;
      if (wallTimer) {
        clearTimeout(wallTimer);
        wallTimer = null;
      }
      resolve({ attempt, body });
    };

    const req = client.request(
      {
        protocol: `${scheme}:`,
        hostname: host,
        port,
        path: '/v1/join',
        method: 'GET',
        timeout: timeoutMillis,
        headers: {
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
          Connection: 'close',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentTypeHeader = res.headers['content-type'];
        const contentType = Array.isArray(contentTypeHeader)
          ? contentTypeHeader[0] ?? ''
          : contentTypeHeader ?? '';

        if (status >= 300 && status < 400) {
          res.resume();
          const locationHeader = res.headers['location'];
          const rawLocation = Array.isArray(locationHeader)
            ? locationHeader[0] ?? ''
            : locationHeader ?? '';
          const redirectLocation = rawLocation.trim().slice(0, 240);
          let reason = `Redirect blocked (HTTP ${status}) — Chika never follows redirects.`;
          if (redirectLocation) {
            try {
              const target = new URL(redirectLocation, url);
              if (
                scheme === 'http' &&
                target.protocol === 'https:' &&
                target.hostname.toLowerCase() === host.toLowerCase()
              ) {
                reason = `HTTP ${status} upgrade redirect to ${target.toString()} — try a longer timeout so HTTPS can finish.`;
              } else {
                reason = `Redirect blocked (HTTP ${status}) to ${target.origin}${target.pathname}.`;
              }
            } catch {
              reason = `Redirect blocked (HTTP ${status}) to ${redirectLocation}.`;
            }
          }
          const elapsedMs = Date.now() - start;
          finish(
            {
              scheme,
              url,
              status,
              contentType,
              elapsedMs,
              outcome: 'redirect_blocked',
              reason,
              ...(redirectLocation ? { redirectLocation } : {}),
            },
            ''
          );
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes <= MAX_RESPONSE_BYTES) {
            chunks.push(chunk);
          } else {
            res.destroy();
            finish(
              {
                scheme,
                url,
                status,
                contentType,
                elapsedMs: Date.now() - start,
                outcome: 'rejected',
                reason: `Response exceeded ${MAX_RESPONSE_BYTES / 1024} KB safety limit.`,
              },
              ''
            );
          }
        });

        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          const elapsedMs = Date.now() - start;
          const info = parseBedrockResponse(status, contentType, body);
          if (info) {
            finish(
              {
                scheme,
                url,
                status,
                contentType,
                elapsedMs,
                outcome: 'matched',
                reason: `Valid Bedrock NetherNet metadata (${stripMinecraftFormatting(info.name)}, protocol ${info.protocol}).`,
              },
              body
            );
          } else {
            finish(
              {
                scheme,
                url,
                status,
                contentType,
                elapsedMs,
                outcome: 'rejected',
                reason: explainRejection(status, contentType, body),
              },
              body
            );
          }
        });

        res.on('error', (err) => {
          const elapsedMs = Date.now() - start;
          finish(
            {
              scheme,
              url,
              status,
              contentType,
              elapsedMs,
              outcome: 'unreachable',
              reason: err.message || 'Response stream interrupted.',
            },
            ''
          );
        });
      }
    );

    wallTimer = setTimeout(() => {
      req.destroy();
      const elapsedMs = Date.now() - start;
      finish(
        {
          scheme,
          url,
          status: null,
          contentType: '',
          elapsedMs,
          outcome: 'timeout',
          reason: `Timed out after ${timeoutMillis} ms (hard wall-clock limit).`,
        },
        ''
      );
    }, timeoutMillis);

    req.on('timeout', () => {
      req.destroy();
      const elapsedMs = Date.now() - start;
      finish(
        {
          scheme,
          url,
          status: null,
          contentType: '',
          elapsedMs,
          outcome: 'timeout',
          reason: `Timed out after ${timeoutMillis} ms.`,
        },
        ''
      );
    });

    req.on('error', (err) => {
      const elapsedMs = Date.now() - start;
      const errCode = (err as NodeJS.ErrnoException).code ?? '';
      let reason = err.message || 'Connection failed.';
      if (errCode === 'ENOTFOUND') {
        reason = `Host "${host}" could not be resolved (DNS lookup failed).`;
      } else if (errCode === 'ECONNREFUSED') {
        reason = `Connection refused on port ${port}.`;
      } else if (
        errCode === 'DEPTH_ZERO_SELF_SIGNED_CERT' ||
        errCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
        errCode === 'SELF_SIGNED_CERT_IN_CHAIN'
      ) {
        reason = 'Self-signed or untrusted TLS certificate (trying HTTP fallback).';
      }
      finish(
        {
          scheme,
          url,
          status: null,
          contentType: '',
          elapsedMs,
          outcome: 'unreachable',
          reason,
        },
        ''
      );
    });

    req.end();
  });
}

async function performRakNetPing(
  host: string,
  port: number,
  timeoutMillis: number
): Promise<{ attempt: ProbeAttempt; info: BedrockServerInfo | null }> {
  const url = `raknet://${formatUrlHost(host)}:${port}`;
  const start = Date.now();

  let targetAddress = host;
  let family: 4 | 6 = 4;

  try {
    const ipVersion = net.isIP(host);
    if (ipVersion === 4 || ipVersion === 6) {
      family = ipVersion;
    } else {
      const lookup = await dns.lookup(host, { verbatim: false });
      targetAddress = lookup.address;
      family = lookup.family === 6 ? 6 : 4;
    }
  } catch (err) {
    const elapsedMs = Date.now() - start;
    return {
      attempt: {
        scheme: 'raknet',
        url,
        status: null,
        contentType: 'application/x-raknet',
        elapsedMs,
        outcome: 'unreachable',
        reason:
          (err as Error).message || `Could not resolve "${host}" for UDP RakNet ping.`,
      },
      info: null,
    };
  }

  const resolvedError = isBlockedHost(targetAddress);
  if (resolvedError) {
    return {
      attempt: {
        scheme: 'raknet',
        url,
        status: null,
        contentType: 'application/x-raknet',
        elapsedMs: Date.now() - start,
        outcome: 'unreachable',
        reason: resolvedError,
      },
      info: null,
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const socket = dgram.createSocket(family === 6 ? 'udp6' : 'udp4');
    let timer: ReturnType<typeof setTimeout> | null = null;

    const finish = (attempt: ProbeAttempt, info: BedrockServerInfo | null) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      try {
        socket.close();
      } catch {
        // Ignore already-closed socket errors
      }
      resolve({ attempt, info });
    };

    const pingPacket = Buffer.alloc(33);
    pingPacket.writeUInt8(0x01, 0); // ID_UNCONNECTED_PING
    pingPacket.writeBigInt64BE(BigInt(Date.now()), 1);
    RAKNET_MAGIC.copy(pingPacket, 9);
    crypto.randomBytes(8).copy(pingPacket, 25);

    socket.on('message', (msg) => {
      // ID_UNCONNECTED_PONG (0x1c): 1 byte ID + 8 time + 8 guid + 16 magic + 2 len + UTF-8 payload
      if (msg.length < 35 || msg.readUInt8(0) !== 0x1c) return;
      const magic = msg.subarray(17, 33);
      if (!magic.equals(RAKNET_MAGIC)) return;
      const strLen = msg.readUInt16BE(33);
      if (msg.length < 35 + strLen) return;
      const payload = msg.subarray(35, 35 + strLen).toString('utf8');
      const info = parseRakNetPongPayload(payload);
      const elapsedMs = Date.now() - start;
      if (info) {
        finish(
          {
            scheme: 'raknet',
            url,
            status: 200,
            contentType: 'application/x-raknet',
            elapsedMs,
            outcome: 'matched',
            reason: `Valid RakNet pong (${stripMinecraftFormatting(info.name)}, Bedrock ${info.version}, protocol ${info.protocol}).`,
          },
          info
        );
      } else {
        finish(
          {
            scheme: 'raknet',
            url,
            status: null,
            contentType: 'application/x-raknet',
            elapsedMs,
            outcome: 'rejected',
            reason: 'Received UDP packet, but payload was not a valid Bedrock MCPE pong.',
          },
          null
        );
      }
    });

    socket.on('error', (err) => {
      const elapsedMs = Date.now() - start;
      finish(
        {
          scheme: 'raknet',
          url,
          status: null,
          contentType: 'application/x-raknet',
          elapsedMs,
          outcome: 'unreachable',
          reason: err.message || 'UDP RakNet ping failed.',
        },
        null
      );
    });

    timer = setTimeout(() => {
      const elapsedMs = Date.now() - start;
      finish(
        {
          scheme: 'raknet',
          url,
          status: null,
          contentType: 'application/x-raknet',
          elapsedMs,
          outcome: 'timeout',
          reason: `No UDP RakNet pong within ${timeoutMillis} ms (outbound UDP may be blocked or server offline).`,
        },
        null
      );
    }, timeoutMillis);

    socket.send(pingPacket, port, targetAddress, (err) => {
      if (err) {
        finish(
          {
            scheme: 'raknet',
            url,
            status: null,
            contentType: 'application/x-raknet',
            elapsedMs: Date.now() - start,
            outcome: 'unreachable',
            reason: err.message || 'Failed to send UDP RakNet ping.',
          },
          null
        );
      }
    });
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/probe', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawHost = typeof body?.host === 'string' ? body.host.trim() : '';
    const rawPort = Number(body?.port);
    const enabled = typeof body?.enabled === 'boolean' ? body.enabled : true;
    const rawProbePorts = Array.isArray(body?.probePorts) ? body.probePorts : [19132, 19151];
    const probePorts = rawProbePorts
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value >= 1 && value <= 65535);
    const timeoutMillis = clampTimeoutMillis(Number(body?.timeoutMillis ?? 700));

    const hostError = isBlockedHost(rawHost);
    if (hostError) {
      res.status(400).json({ error: hostError });
      return;
    }
    if (!Number.isInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
      res.status(400).json({ error: 'Port must be an integer between 1 and 65535.' });
      return;
    }

    const totalStart = Date.now();
    const checkedAt = new Date().toISOString();

    if (!enabled || !probePorts.includes(rawPort)) {
      const result: ProbeResult = {
        host: rawHost,
        port: rawPort,
        status: 'bypassed',
        info: null,
        schemeUsed: null,
        elapsedMs: Date.now() - totalStart,
        attempts: [],
        summary: !enabled
          ? 'Detection is disabled in configuration. Vanilla Java connection proceeds immediately.'
          : `Port ${rawPort} is not in the configured probe-ports list. Vanilla Java connection proceeds immediately.`,
        checkedAt,
      };
      res.json(result);
      return;
    }

    const attempts: ProbeAttempt[] = [];

    // HTTPS first, matching BedrockNetherNetDetector.detect()
    const httpsRes = await performSingleRequest('https', rawHost, rawPort, timeoutMillis);
    attempts.push(httpsRes.attempt);

    if (httpsRes.attempt.outcome === 'matched') {
      const info = parseBedrockResponse(
        httpsRes.attempt.status ?? 0,
        httpsRes.attempt.contentType,
        httpsRes.body
      );
      if (info) {
        const result: ProbeResult = {
          host: rawHost,
          port: rawPort,
          status: 'bedrock_detected',
          info,
          schemeUsed: 'https',
          elapsedMs: Date.now() - totalStart,
          attempts,
          summary: 'NetherNet signaling endpoint detected over HTTPS.',
          checkedAt,
        };
        res.json(result);
        return;
      }
    }

    // HTTP fallback if HTTPS did not return valid metadata
    const httpRes = await performSingleRequest('http', rawHost, rawPort, timeoutMillis);
    attempts.push(httpRes.attempt);

    if (httpRes.attempt.outcome === 'matched') {
      const info = parseBedrockResponse(
        httpRes.attempt.status ?? 0,
        httpRes.attempt.contentType,
        httpRes.body
      );
      if (info) {
        const result: ProbeResult = {
          host: rawHost,
          port: rawPort,
          status: 'bedrock_detected',
          info,
          schemeUsed: 'http',
          elapsedMs: Date.now() - totalStart,
          attempts,
          summary: 'NetherNet signaling endpoint detected via HTTP fallback.',
          checkedAt,
        };
        res.json(result);
        return;
      }
    }

    // RakNet UDP fallback for classic Bedrock servers (e.g. Aternos, PocketMine, Nukkit, BDS RakNet)
    const rakNetRes = await performRakNetPing(rawHost, rawPort, timeoutMillis);
    attempts.push(rakNetRes.attempt);

    if (rakNetRes.attempt.outcome === 'matched' && rakNetRes.info) {
      const result: ProbeResult = {
        host: rawHost,
        port: rawPort,
        status: 'bedrock_detected',
        info: rakNetRes.info,
        schemeUsed: 'raknet',
        elapsedMs: Date.now() - totalStart,
        attempts,
        summary: 'Bedrock server detected via RakNet UDP ping.',
        checkedAt,
      };
      res.json(result);
      return;
    }

    const sawRedirect = attempts.some((item) => item.outcome === 'redirect_blocked');
    const sawTimeout = attempts.some((item) => item.outcome === 'timeout');
    let summary =
      'No valid Bedrock NetherNet or RakNet response returned. Vanilla Java connection would resume.';
    if (sawRedirect && sawTimeout) {
      summary =
        'HTTPS timed out and HTTP returned a redirect (often a reverse-proxy HTTPS upgrade). Try retrying with a 2000 ms timeout.';
    } else if (sawTimeout) {
      summary =
        'Probe timed out before a Bedrock response arrived. Try retrying with a longer timeout.';
    }

    const result: ProbeResult = {
      host: rawHost,
      port: rawPort,
      status: 'vanilla_fallback',
      info: null,
      schemeUsed: null,
      elapsedMs: Date.now() - totalStart,
      attempts,
      summary,
      checkedAt,
    };
    res.json(result);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Chika Java-to-Bedrock Swapper running on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
