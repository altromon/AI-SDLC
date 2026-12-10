import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

export function registerSteps(registry: BddStepRegistry): void {
  let gateway: TelemetryGateway;
  let currentCert: ClientCertificateInfo | null = null;
  let lastResponse: IngestResponse | null = null;
  const baseTimestamp = 1_700_000_000_000;

  registry.given('el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3', () => {
      lastResponse = null;
      gateway = new TelemetryGateway({ publish: async () => true });
    });
  registry.given('la CA raíz de drones autorizados está cargada en el truststore del servidor', () => {
      expect(gateway).toBeDefined();
    });
  registry.given('el dron "UAV-ALPHA-01" presenta un certificado X.509 válido con Hardware-UUID en SAN', () => {
      currentCert = {
        authorized: true,
        subjectCommonName: 'UAV-ALPHA-01',
        hardwareUuid: 'hw-uav-alpha-01',
        issuerOrg: 'SentinelCore Fleet CA',
      };
    });
  registry.when('se ejecuta el handshake mTLS', async () => {
      const frame: TelemetryFrame = {
        droneId: 'UAV-ALPHA-01',
        timestampMs: baseTimestamp,
        position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 100 },
        speedMps: 10,
      };
      lastResponse = await gateway.handleIncomingFrame(currentCert, frame);
    });
  registry.then('el canal WSS queda autenticado y listo para recibir tramas a 10 Hz', () => {
      expect(lastResponse?.accepted).toBe(true);
    });
}
