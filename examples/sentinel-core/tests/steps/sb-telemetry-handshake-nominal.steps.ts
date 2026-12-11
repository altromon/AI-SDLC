import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

interface HsCtx { gateway?: TelemetryGateway; cert: ClientCertificateInfo | null; res: IngestResponse | null; }

async function runNominalHs(ctx: HsCtx): Promise<void> {
  const frame: TelemetryFrame = { droneId: 'UAV-ALPHA-01', timestampMs: 1_700_000_000_000, position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 100 }, speedMps: 10 };
  ctx.res = await ctx.gateway!.handleIncomingFrame(ctx.cert, frame);
}

export function registerSteps(registry: BddStepRegistry): void {
  const ctx: HsCtx = { cert: null, res: null };
  registry.given('el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3', () => { ctx.res = null; ctx.gateway = new TelemetryGateway({ publish: async () => true }); });
  registry.given('la CA raíz de drones autorizados está cargada en el truststore del servidor', () => expect(ctx.gateway).toBeDefined());
  registry.given('el dron "UAV-ALPHA-01" presenta un certificado X.509 válido con Hardware-UUID en SAN', () => { ctx.cert = { authorized: true, subjectCommonName: 'UAV-ALPHA-01', hardwareUuid: 'hw-uav-alpha-01', issuerOrg: 'SentinelCore Fleet CA' }; });
  registry.when('se ejecuta el handshake mTLS', () => runNominalHs(ctx));
  registry.then('el canal WSS queda autenticado y listo para recibir tramas a 10 Hz', () => expect(ctx.res?.accepted).toBe(true));
}
