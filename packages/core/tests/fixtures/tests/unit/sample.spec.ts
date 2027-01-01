// Reference: QR-FIXTURE-001
import * as path from "node:path";
import { describe, it, expect } from "vitest";

describe("QR-FIXTURE-001", () => {
  it("should pass fixture check", () => {
    expect(path.basename("tests/unit/sample.spec.ts")).toBe("sample.spec.ts");
  });
});

