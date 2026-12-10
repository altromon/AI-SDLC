import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

export function registerSteps(registry: BddStepRegistry): void {
  let gateway: TelemetryGateway;
  let currentCert: ClientCertificateInfo | null = null;
  let lastResponse: IngestResponse | null = null;
  let publishedTopics: string[] = [];
  const baseTimestamp = 1_700_000_000_000;

  registry.given('el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando', () => {
      publishedTopics = [];
      lastResponse = null;
      gateway = new TelemetryGateway({
        publish: async (topic: string) => {
          publishedTopics.push(topic);
          return true;
        },
      });
    });
  registry.given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido', () => {
      currentCert = {
        authorized: true,
        subjectCommonName: 'UAV-ALPHA-01',
        hardwareUuid: 'hw-uav-alpha-01',
        issuerOrg: 'SentinelCore Fleet CA',
      };
    });
  registry.given(
      'el dron envía una trama de telemetría nominal con latitud 40.4168 longitud -3.7038 altitud 120.5 y velocidad 15.0',
      async () => {
        const frame: TelemetryFrame = {
          droneId: currentCert?.subjectCommonName || 'UAV-ALPHA-01',
          timestampMs: baseTimestamp,
          position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 120.5 },
          speedMps: 15.0,
        };
        lastResponse = await gateway.handleIncomingFrame(currentCert, frame);
      }
    );
  registry.when('el gateway procesa la trama recibida', () => {
      expect(lastResponse).not.toBeNull();
    });
  registry.then('la trama es validada exitosamente en menos de 50 milisegundos', () => {
      expect(lastResponse?.accepted).toBe(true);
      expect(lastResponse!.processingTimeMs).toBeLessThan(50);
    });
  registry.then('se envía un ACK de confirmación al dron', () => {
      expect(lastResponse?.status).toBe('PROCESSED');
    });
  registry.then('se publica el evento en el topic Kafka "telemetry.normalized.v1"', () => {
      expect(publishedTopics).toContain('telemetry.normalized.v1');
    });
}
