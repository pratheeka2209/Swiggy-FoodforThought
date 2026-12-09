import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

export class McpToolUnavailableError extends Error {
  constructor(toolName) {
    super(`The Swiggy MCP server does not advertise the requested tool.`);
    this.name = 'McpToolUnavailableError';
    this.status = 404;
    this.toolName = toolName;
  }
}

export class SwiggyMcpClient {
  constructor({ mode, liveUrl, accessToken, transportFactory, logger, maxArgumentsBytes = 32 * 1024 } = {}) {
    if (!['mock', 'live'].includes(mode)) throw new Error('Unsupported Swiggy MCP mode.');
    this.mode = mode;
    this.liveUrl = liveUrl;
    this.accessToken = accessToken;
    this.transportFactory = transportFactory;
    this.logger = logger;
    this.maxArgumentsBytes = maxArgumentsBytes;
    this.client = new Client({ name: 'campusbite', version: '1.0.0' }, { capabilities: {} });
    this.toolCache = null;
    this.connected = false;
  }

  createTransport() {
    if (this.mode === 'mock') {
      if (!this.transportFactory) throw new Error('Mock MCP transport factory is required.');
      return this.transportFactory();
    }

    if (!this.accessToken) throw new Error('Live Swiggy MCP credentials are not configured.');
    return new StreamableHTTPClientTransport(new URL(this.liveUrl), {
      requestInit: {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          Accept: 'application/json, text/event-stream'
        }
      },
      redirectPolicy: 'same-origin'
    });
  }

  async connect() {
    if (this.connected) return;
    const transport = this.createTransport();
    await this.client.connect(transport);
    this.connected = true;
  }

  async disconnect() {
    if (!this.connected) return;
    await this.client.close();
    this.connected = false;
  }

  async listTools({ forceRefresh = false, correlationId } = {}) {
    await this.connect();
    if (!forceRefresh && this.toolCache) return this.toolCache;

    const started = Date.now();
    try {
      const result = await this.client.listTools();
      const tools = Array.isArray(result.tools) ? result.tools : [];
      this.toolCache = {
        tools,
        discoveredAt: new Date().toISOString()
      };
      this.logger?.info('mcp_tools_listed', {
        correlationId,
        mode: this.mode,
        toolCount: tools.length,
        durationMs: Date.now() - started
      });
      return this.toolCache;
    } catch (error) {
      this.logger?.warn('mcp_tools_list_failed', {
        correlationId,
        mode: this.mode,
        durationMs: Date.now() - started,
        error: error?.name || 'McpError'
      });
      throw error;
    }
  }

  validateArguments(argumentsObject) {
    if (argumentsObject === undefined) return {};
    if (!argumentsObject || typeof argumentsObject !== 'object' || Array.isArray(argumentsObject)) {
      throw Object.assign(new Error('Tool arguments must be a JSON object.'), { status: 400 });
    }
    const bytes = Buffer.byteLength(JSON.stringify(argumentsObject), 'utf8');
    if (bytes > this.maxArgumentsBytes) {
      throw Object.assign(new Error('Tool arguments are too large.'), { status: 413 });
    }
    return argumentsObject;
  }

  async callTool({ name, arguments: argumentsObject = {}, forceRefresh = false, correlationId }) {
    if (typeof name !== 'string' || !name.trim()) {
      throw Object.assign(new Error('A tool name is required.'), { status: 400 });
    }
    const toolName = name.trim();
    if (toolName.length > 100) {
      throw Object.assign(new Error('Tool name is too long.'), { status: 400 });
    }
    if (this.mode === 'live') {
      throw Object.assign(
        new Error('Live Swiggy tool calls are disabled until delegated OAuth and production approval are configured.'),
        { status: 503, code: 'LIVE_MCP_NOT_ENABLED' }
      );
    }

    const safeArguments = this.validateArguments(argumentsObject);
    const catalogue = await this.listTools({ forceRefresh, correlationId });
    const advertised = catalogue.tools.some(tool => tool.name === toolName);
    if (!advertised) throw new McpToolUnavailableError(toolName);

    const started = Date.now();
    try {
      const result = await this.client.callTool({ name: toolName, arguments: safeArguments });
      if (result?.isError) {
        throw Object.assign(new Error('The Swiggy MCP tool returned an error.'), {
          status: 502,
          code: 'MCP_TOOL_ERROR'
        });
      }
      this.logger?.info('mcp_tool_called', {
        correlationId,
        mode: this.mode,
        toolName,
        durationMs: Date.now() - started,
        status: 'ok'
      });

      const structured = result?.structuredContent;
      if (structured && typeof structured === 'object') {
        if (structured.success === false) {
          throw Object.assign(new Error('The Swiggy MCP tool returned an unsuccessful result.'), {
            status: 502,
            code: 'MCP_TOOL_ERROR'
          });
        }
        return structured.data && typeof structured.data === 'object'
          ? structured.data
          : structured;
      }

      return {
        content: Array.isArray(result?.content) ? result.content : []
      };
    } catch (error) {
      if (!['MCP_TOOL_ERROR', 'McpToolUnavailableError'].includes(error?.code || error?.name)) {
        this.logger?.warn('mcp_tool_call_failed', {
          correlationId,
          mode: this.mode,
          toolName,
          durationMs: Date.now() - started,
          error: error?.name || 'McpError'
        });
      }
      throw error;
    }
  }
}
