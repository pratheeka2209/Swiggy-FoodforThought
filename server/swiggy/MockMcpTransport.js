export class MockMcpTransport {
  constructor({ tools } = {}) {
    this.tools = tools || [
      {
        name: 'mock_discovery',
        description: 'Mock read-only discovery tool.',
        inputSchema: { type: 'object', properties: { query: { type: 'string' } }, additionalProperties: false }
      },
      {
        name: 'mock_status',
        description: 'Mock status tool.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false }
      }
    ];
    this.sessionId = 'mock-swiggy-session';
  }

  async start() {}

  async send(message) {
    if (!message || !message.method && !message.id) {
      throw new Error('Invalid MCP message.');
    }

    if (message.method === 'notifications/initialized') return;

    let response;
    if (message.method === 'initialize') {
      response = {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: '2025-11-25',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'campusbite-swiggy-mock', version: '1.0.0' }
        }
      };
    } else if (message.method === 'tools/list') {
      response = {
        jsonrpc: '2.0',
        id: message.id,
        result: { tools: this.tools, nextCursor: undefined }
      };
    } else if (message.method === 'tools/call') {
      const name = message.params?.name;
      const tool = this.tools.find(item => item.name === name);
      if (!tool) {
        response = {
          jsonrpc: '2.0',
          id: message.id,
          error: { code: -32601, message: 'Mock tool not found.' }
        };
      } else {
        response = {
          jsonrpc: '2.0',
          id: message.id,
          result: {
            content: [{ type: 'text', text: 'Mock MCP result.' }],
            structuredContent: {
              success: true,
              data: {
                tool: name,
                arguments: message.params?.arguments || {},
                mode: 'mock'
              }
            },
            isError: false
          }
        };
      }
    } else if (message.id !== undefined) {
      response = {
        jsonrpc: '2.0',
        id: message.id,
        error: { code: -32601, message: 'Method not supported by mock transport.' }
      };
    }

    if (response) {
      queueMicrotask(() => this.onmessage?.(response));
    }
  }

  async close() {
    this.onclose?.();
  }

  setProtocolVersion() {}
}
