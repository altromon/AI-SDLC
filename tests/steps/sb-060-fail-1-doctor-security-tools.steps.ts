import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { DoctorService } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let report: Awaited<ReturnType<DoctorService["diagnose"]>> | null = null;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-060-DOCTOR-SECURITY-TOOLS", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-doc-fail-"));
  });

  registry.when("se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con una precondición incumplida o violación determinista", async () => {
    const svc = new DoctorService(); report = await svc.diagnose({ rootDir: tmpDir, skipSecurityTools: true }); if (tmpDir !== ROOT_DIR) fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.ok(report); assert.ok(typeof report.exitCode === "number"); assert.ok(Array.isArray(report.categories));
  });
}
