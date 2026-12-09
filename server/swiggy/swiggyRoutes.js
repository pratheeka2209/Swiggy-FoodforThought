import crypto from 'node:crypto';
import express from 'express';
import { MockMcpTransport } from './MockMcpTransport.js';
import { SwiggyMcpClient } from './mcpClient.js';

export function createSwiggyRouter({ config, logger, oauthService }) {
  const router = express.Router();
  const clients = new Map();

  function getClient(studentId) {
    let client = clients.get(studentId);
    if (!client) {
      client = new SwiggyMcpClient({
        mode: config.mode,
        liveUrl: config.liveUrl,
        transportFactory: () => new MockMcpTransport(),
        accessTokenProvider: options => oauthService.getAccessToken(studentId, options),
        logger,
        maxArgumentsBytes: config.maxArgumentsBytes
      });
      clients.set(studentId, client);
    }
    return client;
  }

  router.get('/status', async (req, res) => {
    res.json({
      mode: config.mode,
      liveOrderingEnabled: false,
      oauthConfigured: config.oauth.enabled,
      status: config.mode === 'mock'
        ? 'Mock MCP transport active'
        : config.oauth.enabled
          ? 'Delegated OAuth configured; live MCP access is limited to enabled operations'
          : 'Live MCP transport blocked until delegated OAuth is configured'
    });
  });

  router.get('/tools', async (req, res, next) => {
    const correlationId = crypto.randomUUID();
    try {
      const catalogue = await getClient(req.user.id).listTools({
        correlationId,
        forceRefresh: true
      });
      res.setHeader('x-correlation-id', correlationId);
      res.json({
        mode: config.mode,
        discoveredAt: catalogue.discoveredAt,
        tools: catalogue.tools.map(tool => ({
          name: tool.name,
          description: typeof tool.description === 'string' ? tool.description : '',
          inputSchema: tool.inputSchema
        }))
      });
    } catch (error) {
      logger?.warn('swiggy_tools_route_failed', {
        correlationId,
        mode: config.mode,
        error: error?.name || 'McpError'
      });
      next(error);
    }
  });

  router.post('/tools/call', async (req, res, next) => {
    const correlationId = crypto.randomUUID();
    try {
      if (config.mode === 'live') {
        return res.status(503).json({
          error: 'Direct live MCP tool invocation is disabled; use supported CampusBite operations.'
        });
      }
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const argumentsObject = req.body?.arguments;
      const data = await getClient(req.user.id).callTool({
        name,
        arguments: argumentsObject,
        correlationId
      });
      res.setHeader('x-correlation-id', correlationId);
      res.json({ success: true, data });
    } catch (error) {
      const status = Number.isInteger(error.status) ? error.status : 502;
      res.setHeader('x-correlation-id', correlationId);
      if (status >= 500) {
        logger?.warn('swiggy_tool_route_failed', {
          correlationId,
          mode: config.mode,
          status,
          error: error?.name || 'McpError'
        });
      }
      res.status(status).json({
        error: status === 502
          ? 'The Swiggy MCP service request failed.'
          : error.message
      });
    }
  });

  return router;
}

export function createSwiggyOAuthRouter({ config, logger, oauthService }) {
  const router = express.Router();

  router.get('/status', async (req, res, next) => {
    try {
      const status = await oauthService.getStatus(req.user.id);
      res.json({ available: config.oauth.enabled, ...status });
    } catch (error) {
      next(error);
    }
  });

  router.post('/connect', async (req, res) => {
    const correlationId = crypto.randomUUID();
    try {
      const result = await oauthService.startConnection(req.user.id);
      res.setHeader('x-correlation-id', correlationId);
      res.json(result);
    } catch (error) {
      logger?.warn('swiggy_oauth_connect_failed', {
        correlationId,
        error: error?.code || error?.name || 'OAuthError'
      });
      res.setHeader('x-correlation-id', correlationId);
      res.status(Number.isInteger(error.status) ? error.status : 503).json({
        error: error.status === 503
          ? 'Swiggy account linking is not available in this environment.'
          : 'Could not start Swiggy account linking.'
      });
    }
  });

  router.post('/refresh', async (req, res) => {
    const correlationId = crypto.randomUUID();
    try {
      res.setHeader('x-correlation-id', correlationId);
      res.json(await oauthService.refresh(req.user.id));
    } catch (error) {
      logger?.warn('swiggy_oauth_refresh_failed', {
        correlationId,
        error: error?.code || error?.name || 'OAuthError'
      });
      res.setHeader('x-correlation-id', correlationId);
      res.status(Number.isInteger(error.status) ? error.status : 502).json({
        error: error.status === 404
          ? 'No Swiggy account is connected.'
          : error.status === 503
            ? 'Swiggy account linking is not available in this environment.'
            : 'Could not refresh the Swiggy connection. Reconnect the account if the issue continues.'
      });
    }
  });

  router.delete('/disconnect', async (req, res) => {
    const correlationId = crypto.randomUUID();
    try {
      const result = await oauthService.disconnect(req.user.id);
      res.setHeader('x-correlation-id', correlationId);
      res.json(result);
    } catch (error) {
      logger?.warn('swiggy_oauth_disconnect_failed', {
        correlationId,
        error: error?.code || error?.name || 'OAuthError'
      });
      res.setHeader('x-correlation-id', correlationId);
      res.status(Number.isInteger(error.status) ? error.status : 502).json({
        error: error.status === 503
          ? 'Swiggy account linking is not available in this environment.'
          : 'Could not disconnect the Swiggy account.'
      });
    }
  });

  return router;
}

export function createSwiggyOAuthCallbackRouter({ oauthService, logger }) {
  const router = express.Router();
  router.get('/', async (req, res) => {
    const correlationId = crypto.randomUUID();
    try {
      await oauthService.completeCallback({
        code: typeof req.query.code === 'string' ? req.query.code : '',
        state: typeof req.query.state === 'string' ? req.query.state : '',
        providerError: typeof req.query.error === 'string' ? req.query.error : ''
      });
      res.setHeader('x-correlation-id', correlationId);
      res.setHeader('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.status(200).type('html').send('<!doctype html><title>CampusBite</title><p>Swiggy account connected. You may close this page and return to CampusBite.</p>');
    } catch (error) {
      logger?.warn('swiggy_oauth_callback_failed', {
        correlationId,
        error: error?.code || error?.name || 'OAuthError'
      });
      res.setHeader('x-correlation-id', correlationId);
      res.setHeader('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      res.setHeader('Referrer-Policy', 'no-referrer');
      const status = Number.isInteger(error.status) ? error.status : 502;
      res.status(status).type('html').send('<!doctype html><title>CampusBite</title><p>Swiggy account linking could not be completed. Return to CampusBite and try again.</p>');
    }
  });
  return router;
}
