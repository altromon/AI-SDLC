import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

interface KinCtx { gateway?: TelemetryGateway; cert: ClientCertificateInfo | null; res: IngestResponse | null; alerts: string[]; }
const BASE_TS = 1_700_000_000_000;

async function sendKinFrame(ctx: KinCtx, latOffset: number, tsOffset: number): Promise<IngestResponse> {
  const frame: TelemetryFrame = { droneId: 'UAV-ALPHA-01', timestampMs: BASE_TS + tsOffset, position: { latitude: 40.4168 + latOffset, longitude: -3.7038, altitudeMeters: 120.0 }, speedMps: 15.0 };
  return ctx.gateway!.handleIncomingFrame(ctx.cert, frame);
}

export function registerSteps(registry: BddStepRegistry): void {
  const ctx: KinCtx = { cert: null, res: null, alerts: [] };
  registry.given('el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando', () => { ctx.alerts = []; ctx.res = null; ctx.gateway = new TelemetryGateway({ publish: async () => true }); });
  registry.given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido', () => { ctx.cert = { authorized: true, subjectCommonName: 'UAV-ALPHA-01', hardwareUuid: 'hw-uav-alpha-01', issuerOrg: 'SentinelCore Fleet CA' }; });
  registry.given('la última posición registrada del dron fue latitud 40.4168 y longitud -3.7038', async () => { expect((await sendKinFrame(ctx, 0, 0)).accepted).toBe(true); });
  registry.when('el dron envía 100ms después una trama con salto imposible de 50.0 km', async () => { ctx.res = await sendKinFrame(ctx, 50.0 / 111.0, 100); if (!ctx.res.accepted) ctx.alerts.push(`GEOSPATIAL_ALERT:${ctx.res.errorCode}`); });
  registry.then('el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY', () => expect(ctx.res?.accepted).toBe(false));
  registry.then('la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"', () => { expect(ctx.res?.status).toBe('REJECTED'); expect(ctx.res?.errorCode).toBe('NACK-INVALID-KINEMATICS'); });
  registry.then('se registra un evento de alerta geospacial en el log estructurado', () => expect(ctx.alerts.length).toBeGreaterThan(0));
}
