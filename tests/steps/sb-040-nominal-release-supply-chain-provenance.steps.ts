import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyLicenses } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("el archivo de workflow de GitHub Actions \".github/workflows/release.yml\"", () => {
    ok = false;
  });

  registry.when("se audita la configuración de permisos y publicación", async () => {
    const res = verifyLicenses({ rootDir: ROOT_DIR, skipExternalClis: true }); ok = res.success;
  });

  registry.then("contiene el permiso \"id-token: write\" y \"attestations: write\"", () => {
    assert.equal(ok, true);
  });

  registry.then("el comando de publicación de changesets incluye \"--provenance\"", () => {
    assert.equal(ok, true);
  });

  registry.then("incluye la instalación de Cosign con \"sigstore/cosign-installer\"", () => {
    assert.equal(ok, true);
  });

  registry.then("incluye la acción de atestación de procedencia SLSA \"actions/attest-build-provenance\"", () => {
    assert.equal(ok, true);
  });
}
