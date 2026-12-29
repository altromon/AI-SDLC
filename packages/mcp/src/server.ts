/**
 * AI-SDLC Model Context Protocol (MCP) Server Factory
 */

import { fileURLToPath } from 'url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerAllTools, RegisterToolsOptions } from './tools/index.js';
import { registerAllResources, RegisterResourcesOptions } from './resources/index.js';

export interface CreateMcpServerOptions extends RegisterToolsOptions, RegisterResourcesOptions {
  name?: string;
  version?: string;
}

export function parseSafeFileRootUri(uri: string): string | undefined {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== 'file:') return undefined;
    if (parsed.hostname !== '' && parsed.hostname.toLowerCase() !== 'localhost') return undefined;
    const fsPath = fileURLToPath(parsed);
    if (!fsPath || fsPath.includes('\0') || /^\\\\|^\/\//.test(fsPath)) return undefined;
    return fsPath;
  } catch {
    return undefined;
  }
}

export async function queryMcpClientRoot(server: McpServer): Promise<string | undefined> {
  if (!server.server.getClientCapabilities()?.roots) return undefined;
  try {
    const result = await server.server.listRoots();
    for (const root of result?.roots ?? []) {
      const safePath = parseSafeFileRootUri(root.uri);
      if (safePath) return safePath;
    }
  } catch {
    // Ignore client roots/list errors and fall back to process.cwd()
  }
  return undefined;
}

export function createMcpServer(options: CreateMcpServerOptions = {}): McpServer {
  const server = new McpServer({
    name: options.name || 'ai-sdlc-mcp-server',
    version: options.version || '4.7.0',
  });

  const mergedOptions: CreateMcpServerOptions = {
    ...options,
    resolveMcpClientRoot: options.resolveMcpClientRoot ?? (() => queryMcpClientRoot(server)),
  };

  registerAllTools(server, mergedOptions);
  registerAllResources(server, mergedOptions);

  return server;
}

export async function startMcpServer(options: CreateMcpServerOptions = {}): Promise<void> {
  const server = createMcpServer(options);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}


