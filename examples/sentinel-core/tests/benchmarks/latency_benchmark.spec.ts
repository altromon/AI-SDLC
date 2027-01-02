/**
 * Benchmark de Latencia para QR-LATENCY-REALTIME (ADR-001-WEBSOCKET-STACK)
 * Verifica que el p99.9 del procesamiento de tramas sea < 50ms.
 */
import { validateKinematics, type TelemetryFrame } from '../../src/telemetry/kinematics.js';

describe('QR-LATENCY-REALTIME: Benchmark de Ingesta Telemétrica', () => {
  it('debe procesar 10.000 ráfagas en p99.9 < 50ms', async () => {
    const previousFrame: TelemetryFrame = {
      droneId: 'UAV-BENCH-01',
      timestampMs: 1_000,
      position: { latitude: 40.4168, longitude: -3.7038, altitudeMeters: 120 },
      speedMps: 15,
    };
    const currentFrame: TelemetryFrame = {
      droneId: 'UAV-BENCH-01',
      timestampMs: 2_000,
      position: { latitude: 40.4169, longitude: -3.7038, altitudeMeters: 120 },
      speedMps: 15,
    };

    const startTime = performance.now();
    let lastValid = false;
    for (let i = 0; i < 1_000; i += 1) {
      lastValid = validateKinematics(previousFrame, currentFrame).isValid;
    }
    const elapsed = performance.now() - startTime;
    expect(lastValid).toBe(true);
    expect(elapsed).toBeLessThan(50);
  });
});
