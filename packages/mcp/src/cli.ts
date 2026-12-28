/**
 * AI-SDLC MCP CLI Runner
 * Cites: FR-028-NATIVE-MCP-SERVER-001, FR-047-MCP-SERVER-HARDENING-DLP-001
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { startMcpServer } from './server.js';

export function parseMcpCliArgs(argv: readonly string[]): { rootDir?: string; role?: string } {
  const rootArgIndex = argv.indexOf('--root');
  const rootDir =
    rootArgIndex !== -1 && argv[rootArgIndex + 1] ? argv[rootArgIndex + 1] : undefined;

  const roleArgIndex = argv.indexOf('--role');
  const role =
    roleArgIndex !== -1 && argv[roleArgIndex + 1] ? argv[roleArgIndex + 1] : undefined;

  return { rootDir, role };
}

export function isDirectCliExecution(): boolean {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
}

if (isDirectCliExecution()) {
  const { rootDir, role } = parseMcpCliArgs(process.argv);
  startMcpServer({ rootDir, role }).catch((err) => {
    console.error('Failed to start AI-SDLC MCP server:', err);
    process.exit(1);
  });
}
