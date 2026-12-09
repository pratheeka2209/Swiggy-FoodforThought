import { MockMcpTransport } from './MockMcpTransport.js';
import { SwiggyMcpClient } from './mcpClient.js';

const MOCK_ADDRESS_ID = 'mock-campus-address';

function invalidArgument(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function invalidToolResponse() {
  return Object.assign(new Error('The Swiggy Food tool returned an unexpected response.'), {
    status: 502,
    code: 'SWIGGY_FOOD_RESPONSE_INVALID'
  });
}

function locationArguments(location = {}, { required = false, mockDefault = false } = {}) {
  const addressId = typeof location.addressId === 'string' ? location.addressId.trim() : '';
  const latitude = location.latitude === undefined ? undefined : Number(location.latitude);
  const longitude = location.longitude === undefined ? undefined : Number(location.longitude);

  if (addressId) return { addressId };
  if (latitude !== undefined || longitude !== undefined) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      throw invalidArgument('Provide a valid latitude and longitude pair.');
    }
    return { latitude, longitude };
  }
  if (required && mockDefault) return { addressId: MOCK_ADDRESS_ID };
  if (required) throw invalidArgument('Provide an addressId or latitude and longitude.');
  return {};
}

export class SwiggyFoodDiscovery {
  constructor({ config, logger, transportFactory, liveTransportFactory, oauthService }) {
    this.config = config;
    this.logger = logger;
    this.transportFactory = transportFactory || (() => new MockMcpTransport());
    this.liveTransportFactory = liveTransportFactory;
    this.oauthService = oauthService;
    this.clients = new Map();
  }

  getClient(studentId) {
    if (!studentId) throw invalidArgument('A signed-in CampusBite student is required.');
    let client = this.clients.get(studentId);
    if (!client) {
      client = new SwiggyMcpClient({
        mode: this.config.mode,
        liveUrl: this.config.liveUrl,
        transportFactory: () => this.transportFactory(studentId),
        liveTransportFactory: this.liveTransportFactory,
        accessTokenProvider: this.oauthService
          ? options => this.oauthService.getAccessToken(studentId, options)
          : undefined,
        logger: this.logger,
        maxArgumentsBytes: this.config.maxArgumentsBytes
      });
      this.clients.set(studentId, client);
    }
    return client;
  }

  assertLiveToolAllowed(name) {
    if (this.config.mode === 'live' && !this.config.oauth.enabled) {
      throw Object.assign(
        new Error('Swiggy MCP access is unavailable until delegated OAuth is approved and configured.'),
        { status: 503, code: 'SWIGGY_OAUTH_UNAVAILABLE' }
      );
    }
    if (this.config.mode === 'live' &&
        !['search_restaurants', 'get_restaurant_menu', 'search_menu'].includes(name)) {
      throw Object.assign(
        new Error('This Swiggy operation is not enabled for live access in this phase.'),
        { status: 503, code: 'SWIGGY_LIVE_OPERATION_NOT_ENABLED' }
      );
    }
  }

  async call(studentId, name, args) {
    this.assertLiveToolAllowed(name);
    return this.getClient(studentId).callTool({ name, arguments: args });
  }

  async callAdvertisedTool(studentId, name, args) {
    this.assertLiveToolAllowed(name);
    const client = this.getClient(studentId);
    const catalogue = await client.listTools({ forceRefresh: true });
    if (!catalogue.tools.some(tool => tool.name === name)) {
      return { available: false };
    }
    return {
      available: true,
      data: await client.callTool({ name, arguments: args })
    };
  }

  async getFoodOrders(studentId, { activeOnly, orderCount } = {}) {
    if (this.config.mode === 'live') {
      throw Object.assign(
        new Error('Live order history remains disabled until address handling is implemented.'),
        { status: 503, code: 'SWIGGY_LIVE_ADDRESS_NOT_READY' }
      );
    }
    const result = await this.callAdvertisedTool(studentId, 'get_food_orders', {
      addressId: MOCK_ADDRESS_ID,
      ...(activeOnly === undefined ? {} : { activeOnly }),
      ...(orderCount === undefined ? {} : { orderCount })
    });
    if (!result.available) return result;
    if (!result.data || !Array.isArray(result.data.orders)) throw invalidToolResponse();
    return result;
  }

  async getFoodOrderDetails(studentId, orderId) {
    const result = await this.callAdvertisedTool(studentId, 'get_food_order_details', { orderId });
    if (!result.available) return result;
    if (!result.data?.order || typeof result.data.order !== 'object') throw invalidToolResponse();
    return result;
  }

  async trackFoodOrder(studentId, orderId) {
    const result = await this.callAdvertisedTool(studentId, 'track_food_order', { orderId });
    if (!result.available) return result;
    if (!result.data || !Array.isArray(result.data.orders)) throw invalidToolResponse();
    return result;
  }

  async getFoodDeliveryStatus(studentId, orderId) {
    const result = await this.callAdvertisedTool(studentId, 'get_food_delivery_status', { orderId });
    if (!result.available) return result;
    if (!result.data || typeof result.data !== 'object' ||
        String(result.data.orderId) !== String(orderId)) {
      throw invalidToolResponse();
    }
    return result;
  }

  async searchRestaurants(studentId, options = {}) {
    const query = typeof options.query === 'string' && options.query.trim()
      ? options.query.trim()
      : 'popular restaurants';
    const data = await this.call(studentId, 'search_restaurants', {
      query,
      offset: options.offset ?? 0,
      ...locationArguments(options)
    });
    if (!data || !Array.isArray(data.restaurants) || !Array.isArray(data.dishes)) {
      throw invalidToolResponse();
    }
    return data;
  }

  async getRestaurantMenu(studentId, restaurantId, options = {}) {
    if (typeof restaurantId !== 'string' || !restaurantId.trim()) {
      throw invalidArgument('A restaurantId is required.');
    }
    const data = await this.call(studentId, 'get_restaurant_menu', {
      restaurantId: restaurantId.trim(),
      page: options.page ?? 1,
      pageSize: options.pageSize ?? 5,
      ...locationArguments(options, {
        required: true,
        mockDefault: this.config.mode === 'mock'
      })
    });
    if (!data || !data.restaurant || !Array.isArray(data.categories)) {
      throw invalidToolResponse();
    }
    return data;
  }

  async searchDishes(studentId, options = {}) {
    const query = typeof options.query === 'string' ? options.query.trim() : '';
    if (!query) throw invalidArgument('A dish search query is required.');
    const restaurantId = typeof options.restaurantId === 'string'
      ? options.restaurantId.trim()
      : '';
    const data = await this.call(studentId, 'search_menu', {
      query,
      offset: options.offset ?? 0,
      ...(restaurantId ? { restaurantIdOfAddedItem: restaurantId } : {}),
      ...(options.vegFilter === 1 ? { vegFilter: 1 } : {}),
      ...locationArguments(options)
    });
    if (!data || !Array.isArray(data.items)) throw invalidToolResponse();
    return data;
  }

  async updateFoodCart(studentId, options = {}) {
    const data = await this.call(studentId, 'update_food_cart', {
      restaurantId: options.restaurantId,
      restaurantName: options.restaurantName,
      cartItems: options.cartItems,
      ...locationArguments(options)
    });
    if (!data || !data.data || typeof data.data !== 'object') throw invalidToolResponse();
    return data.data;
  }

  async getFoodCart(studentId, options = {}) {
    const data = await this.call(studentId, 'get_food_cart', {
      restaurantName: options.restaurantName,
      ...locationArguments(options, { required: true, mockDefault: this.config.mode === 'mock' })
    });
    if (!data || !data.data || typeof data.data !== 'object') throw invalidToolResponse();
    return data.data;
  }
}
