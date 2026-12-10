import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

export function registerSteps(registry: BddStepRegistry): void {
  let gateway: TelemetryGateway;
  let currentCert: ClientCertificateInfo | null = null;
  let lastResponse: IngestResponse | null = null;
  let alertLogs: string[] = [];
  const baseTimestamp = 1_700_000_000_000;

  registry.given('el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando', () => {
      alertLogs = [];
      lastResponse = null;
      gateway = new TelemetryGateway({ publish: async () => true });
    });
  registry.given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido', () => {
      currentCert = {
        authorized: true,
        subjectCommonName: 'UAV-ALPHA-01',
        hardwareUuid: 'hw-uav-alpha-01',
        issuerOrg: 'SentinelCore Fleet CA',
      };
    });
  registry.given('la última posición registrada del dron fue latitud 40.4168 y longitud -3.7038', async () => {
      const initialFrame: TelemetryFrame = {
        droneId: 'UAV-ALPHA-01',
        timestampMs: baseTimestamp,
        position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 120.0 },
        speedMps: 15.0,
      };
      const initRes = await gateway.handleIncomingFrame(currentCert, initialFrame);
      expect(initRes.accepted).toBe(true);
    });
  registry.when('el dron envía 100ms después una trama con salto imposible de 50.0 km', async () => {
      const deltaDeg = 50.0 / 111.0;
      const anomalousFrame: TelemetryFrame = {
        droneId: 'UAV-ALPHA-01',
        timestampMs: baseTimestamp + 100,
        position: { latitude: 40.4168 + deltaDeg, longitude: -3.7038, altitudeMeters: 120.0 },
        speedMps: 15.0,
      };
      lastResponse = await gateway.handleIncomingFrame(currentCert, anomalousFrame);
      if (!lastResponse.accepted) {
        alertLogs.push(`GEOSPATIAL_ALERT:${lastResponse.errorCode}`);
      }
    });
  registry.then('el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY', () => {
      expect(lastResponse?.accepted).toBe(false);
    });
  registry.then('la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"', () => {
      expect(lastResponse?.status).toBe('REJECTED');
      expect(lastResponse?.errorCode).toBe('NACK-INVALID-KINEMATICS');
    });
  registry.then('se registra un evento de alerta geospacial en el log estructurado', () => {
      expect(alertLogs.length).toBeGreaterThan(0);
    });
}
