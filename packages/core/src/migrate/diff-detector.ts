/**
 * DiffDetector: Deterministic Byte-by-Byte SHA-256 with Unix LF Normalization
 * Cites: CMP-053-MIGRATE-ENGINE, FR-053-CLI-MIGRATE-001
 */

import { contentDigestBytes } from '../pdac/digest.js';

export class DiffDetector {
  /**
   * Normalizes content by converting Windows CRLF/CR to Unix LF (\n)
   * and computes a lowercase hex SHA-256 digest via RFC 0038.
   */
  public computeDigest(content: string): string {
    return contentDigestBytes(Buffer.from(content, 'utf-8')).slice('sha256:'.length);
  }

  /**
   * Compares two content strings for deterministic equality under LF normalization.
   */
  public isEqual(contentA: string, contentB: string): boolean {
    return this.computeDigest(contentA) === this.computeDigest(contentB);
  }
}
