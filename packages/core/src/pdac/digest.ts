/**
 * AI-SDLC: RFC 0038 Lossless Raw-LF SHA-256 Digest
 * Cites: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE, SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD, TSK-083-03
 */

import * as crypto from 'node:crypto';
import * as fs from 'node:fs';

/**
 * Computes RFC 0038 SHA-256 over raw file bytes after lossless latin1 CRLF/CR -> LF normalization.
 * Bytes are never UTF-8 decoded or BOM-stripped.
 */
export function contentDigestBytes(buf: Buffer): string {
  const normalized = buf.toString('latin1').replace(/\r\n?/g, '\n');
  const hash = crypto.createHash('sha256').update(Buffer.from(normalized, 'latin1')).digest('hex');
  return `sha256:${hash}`;
}

/**
 * Computes RFC 0038 raw-LF SHA-256 digest for a file on disk.
 */
export function contentDigestFile(filePath: string): string {
  return contentDigestBytes(fs.readFileSync(filePath));
}

export const contentDigest = contentDigestFile;
