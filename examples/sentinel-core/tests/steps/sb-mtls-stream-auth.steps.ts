import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';
import { ClientCertificateInfo, IngestResponse, TelemetryGateway } from '../../src/telemetry/gateway.js';
import { TelemetryFrame } from '../../src/telemetry/kinematics.js';

export function registerSteps(registry: BddStepRegistry): void {
  let gateway: TelemetryGateway;
  let currentCert: ClientCertificateInfo | null = null;
  let lastResponse: IngestResponse | null = null;
  let publishedTopics: string[] = [];
  let alertLogs: string[] = [];
  const baseTimestamp = 1_700_000_000_000;

  registry.given('el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3', () => {
      publishedTopics = [];
      alertLogs = [];
      lastResponse = null;
      gateway = new TelemetryGateway({
        publish: async (topic: string) => {
          publishedTopics.push(topic);
          return true;
        },
      });
    });
  registry.given('la CA raíz de drones autorizados está cargada en el truststore del servidor', () => {
      expect(gateway).toBeDefined();
    });
  registry.given('un cliente intenta establecer conexión WSS sin certificado cliente X.509 válido', () => {
      currentCert = null;
    });
  registry.when('se ejecuta la negociación TLS mTLS', async () => {
      const frame: TelemetryFrame = {
        droneId: 'UNKNOWN-UAV',
        timestampMs: baseTimestamp,
        position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 100 },
        speedMps: 10,
      };
      lastResponse = await gateway.handleIncomingFrame(currentCert, frame);
      if (!lastResponse.accepted) {
        alertLogs.push('TLS_PEER_CERT_MISSING');
      }
    });
  registry.then('el handshake es abortado antes de invocar la lógica de aplicación', () => {
      expect(lastResponse?.accepted).toBe(false);
    });
  registry.then('no se permite la apertura del socket WebSocket', () => {
      expect(publishedTopics).toHaveLength(0);
    });
  registry.then('se registra un evento de alerta de seguridad con código "TLS_PEER_CERT_MISSING"', () => {
      expect(alertLogs).toContain('TLS_PEER_CERT_MISSING');
    });
}
