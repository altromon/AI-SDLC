import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

interface IngestCtx { gateway?: TelemetryGateway; cert: ClientCertificateInfo | null; res: IngestResponse | null; topics: string[]; }

function setupIngestCtx(ctx: IngestCtx): void {
  ctx.topics = []; ctx.res = null;
  ctx.gateway = new TelemetryGateway({ publish: async (t: string) => { ctx.topics.push(t); return true; } });
}

async function sendNominalIngest(ctx: IngestCtx): Promise<void> {
  const frame: TelemetryFrame = { droneId: ctx.cert?.subjectCommonName || 'UAV-ALPHA-01', timestampMs: 1_700_000_000_000, position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 120.5 }, speedMps: 15.0 };
  ctx.res = await ctx.gateway!.handleIncomingFrame(ctx.cert, frame);
}

export function registerSteps(registry: BddStepRegistry): void {
  const ctx: IngestCtx = { cert: null, res: null, topics: [] };
  registry.given('el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando', () => setupIngestCtx(ctx));
  registry.given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido', () => { ctx.cert = { authorized: true, subjectCommonName: 'UAV-ALPHA-01', hardwareUuid: 'hw-uav-alpha-01', issuerOrg: 'SentinelCore Fleet CA' }; });
  registry.given('el dron envía una trama de telemetría nominal con latitud 40.4168 longitud -3.7038 altitud 120.5 y velocidad 15.0', () => sendNominalIngest(ctx));
  registry.when('el gateway procesa la trama recibida', () => expect(ctx.res).not.toBeNull());
  registry.then('la trama es validada exitosamente en menos de 50 milisegundos', () => { expect(ctx.res?.accepted).toBe(true); expect(ctx.res!.processingTimeMs).toBeLessThan(50); });
  registry.then('se envía un ACK de confirmación al dron', () => expect(ctx.res?.status).toBe('PROCESSED'));
  registry.then('se publica el evento en el topic Kafka "telemetry.normalized.v1"', () => expect(ctx.topics).toContain('telemetry.normalized.v1'));
}
