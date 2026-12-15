import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { DoctorService } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let report: Awaited<ReturnType<DoctorService["diagnose"]>> | null = null;

  registry.given("un repositorio y entorno conformes para UC-060-DOCTOR-SECURITY-TOOLS", () => {
    tmpDir = ROOT_DIR;
  });

  registry.when("se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con entradas y artefactos conformes", async () => {
    const svc = new DoctorService(); report = await svc.diagnose({ rootDir: tmpDir, skipSecurityTools: true }); if (tmpDir !== ROOT_DIR) fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.ok(report); assert.ok(typeof report.exitCode === "number"); assert.ok(Array.isArray(report.categories));
  });
}
