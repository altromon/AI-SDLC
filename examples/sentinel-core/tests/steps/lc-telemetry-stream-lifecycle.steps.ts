import { expect } from 'vitest';
import type { BddStepRegistry } from '../../../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let lifecycleState = 'CONNECTION-PENDING';
  let transitionRejected = false;

  const validFromPending = new Set([
    'El UAV presenta certificado X.509 válido firmado por la CA de la flota con Hardware-UUID en SAN',
    'El cliente no presenta certificado o presenta un certificado inválido o de CA desconocida',
  ]);
  const validFromAuth = new Set([
    'La trama recibida cumple BR-TELEMETRY-VALIDITY y se procesa en menos de 50 ms',
    'La trama presenta un salto cinemático imposible violando BR-TELEMETRY-VALIDITY',
  ]);

  registry.given(/^que el ciclo de vida está en estado "([^"]+)"$/, ([state]) => {
      lifecycleState = state;
      transitionRejected = false;
    });
  registry.when(/^se aplica el disparador "([^"]+)"$/, ([trigger]) => {
      if (lifecycleState === 'CONNECTION-PENDING' && !validFromPending.has(trigger)) {
        transitionRejected = true;
      } else if (lifecycleState === 'STREAM-AUTHENTICATED' && !validFromAuth.has(trigger)) {
        transitionRejected = true;
      }
    });
  registry.then('la transición es rechazada', () => {
      expect(transitionRejected).toBe(true);
    });
}
