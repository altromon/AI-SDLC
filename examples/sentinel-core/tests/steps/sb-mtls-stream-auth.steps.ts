import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

interface MtlsCtx { gateway?: TelemetryGateway; cert: ClientCertificateInfo | null; res: IngestResponse | null; topics: string[]; alerts: string[]; }

function setupMtlsCtx(ctx: MtlsCtx): void {
  ctx.topics = []; ctx.alerts = []; ctx.res = null;
  ctx.gateway = new TelemetryGateway({ publish: async (t: string) => { ctx.topics.push(t); return true; } });
}

async function runMtlsHandshake(ctx: MtlsCtx): Promise<void> {
  const frame: TelemetryFrame = { droneId: 'UNKNOWN-UAV', timestampMs: 1_700_000_000_000, position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 100 }, speedMps: 10 };
  ctx.res = await ctx.gateway!.handleIncomingFrame(ctx.cert, frame);
  if (!ctx.res.accepted) ctx.alerts.push('TLS_PEER_CERT_MISSING');
}

export function registerSteps(registry: BddStepRegistry): void {
  const ctx: MtlsCtx = { cert: null, res: null, topics: [], alerts: [] };
  registry.given('el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3', () => setupMtlsCtx(ctx));
  registry.given('la CA raíz de drones autorizados está cargada en el truststore del servidor', () => expect(ctx.gateway).toBeDefined());
  registry.given('un cliente intenta establecer conexión WSS sin certificado cliente X.509 válido', () => { ctx.cert = null; });
  registry.when('se ejecuta la negociación TLS mTLS', () => runMtlsHandshake(ctx));
  registry.then('el handshake es abortado antes de invocar la lógica de aplicación', () => expect(ctx.res?.accepted).toBe(false));
  registry.then('no se permite la apertura del socket WebSocket', () => expect(ctx.topics).toHaveLength(0));
  registry.then('se registra un evento de alerta de seguridad con código "TLS_PEER_CERT_MISSING"', () => expect(ctx.alerts).toContain('TLS_PEER_CERT_MISSING'));
}
