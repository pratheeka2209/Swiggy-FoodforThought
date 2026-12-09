const restaurants = [
  {
    id: 'mock-rest-spice',
    name: 'Campus Spice Kitchen',
    cuisines: ['North Indian', 'Mughlai'],
    avgRating: 4.3,
    totalRatings: '1.2K+',
    costForTwo: '₹350 for two',
    areaName: 'North Campus',
    distanceKm: 1.4,
    deliveryTimeMinutes: 28,
    deliveryTimeRange: '25-30 mins',
    veg: false,
    offer: 'Mock offer: 10% off',
    imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=80',
    availabilityStatus: 'OPEN'
  },
  {
    id: 'mock-rest-banyan',
    name: 'Banyan Bowl Kitchen',
    cuisines: ['South Indian', 'Vegetarian'],
    avgRating: 4.5,
    totalRatings: '860+',
    costForTwo: '₹280 for two',
    areaName: 'Library Road',
    distanceKm: 0.8,
    deliveryTimeMinutes: 22,
    deliveryTimeRange: '20-25 mins',
    veg: true,
    offer: 'Mock offer: Free delivery',
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80',
    availabilityStatus: 'OPEN'
  },
  {
    id: 'mock-rest-riverstone',
    name: 'Riverstone Dosa Demo',
    cuisines: ['South Indian', 'Snacks'],
    avgRating: 4.1,
    totalRatings: '540+',
    costForTwo: '₹240 for two',
    areaName: 'East Gate',
    distanceKm: 2.2,
    deliveryTimeMinutes: 35,
    deliveryTimeRange: '30-40 mins',
    veg: true,
    imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&q=80',
    availabilityStatus: 'CLOSED',
    nextOpenTime: '9:00 AM tomorrow'
  }
];

const menus = {
  'mock-rest-spice': [
    {
      title: 'Biryani and Rice',
      categoryId: 'mock-category-spice-rice',
      totalItems: 2,
      hasMoreItems: false,
      items: [
        { id: 'mock-item-chicken-biryani', name: 'Chicken Dum Biryani', description: 'Mock menu item with fragrant rice and spices.', price: 249, inStock: 12, isVeg: false, isBestseller: true, rating: '4.4', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=500&q=80', hasVariants: false, hasAddons: false },
        { id: 'mock-item-paneer-rice', name: 'Paneer Pulao Bowl', description: 'Mock vegetarian rice bowl.', price: 189, inStock: 8, isVeg: true, isBestseller: false, rating: '4.2', imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500&q=80', hasVariants: false, hasAddons: false }
      ]
    },
    {
      title: 'Curries',
      categoryId: 'mock-category-spice-curries',
      totalItems: 2,
      hasMoreItems: false,
      items: [
        { id: 'mock-item-paneer-makhani', name: 'Paneer Makhani', description: 'Mock paneer curry with a creamy tomato gravy.', price: 219, inStock: 10, isVeg: true, isBestseller: true, rating: '4.5', imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&q=80', hasVariants: false, hasAddons: false },
        { id: 'mock-item-dal-tadka', name: 'Dal Tadka', description: 'Mock lentil curry.', price: 159, inStock: 15, isVeg: true, isBestseller: false, rating: '4.1', hasVariants: false, hasAddons: false }
      ]
    }
  ],
  'mock-rest-banyan': [
    {
      title: 'South Indian Meals',
      categoryId: 'mock-category-banyan-meals',
      totalItems: 2,
      hasMoreItems: false,
      items: [
        { id: 'mock-item-mini-idli', name: 'Mini Idli Sambar', description: 'Mock steamed idlis served with sambar.', price: 129, inStock: 18, isVeg: true, isBestseller: true, rating: '4.6', imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80', hasVariants: false, hasAddons: false },
        { id: 'mock-item-veg-thali', name: 'South Indian Veg Thali', description: 'Mock lunch thali with rice and sides.', price: 199, inStock: 9, isVeg: true, isBestseller: false, rating: '4.3', hasVariants: false, hasAddons: false }
      ]
    },
    {
      title: 'Dosa',
      categoryId: 'mock-category-banyan-dosa',
      totalItems: 2,
      hasMoreItems: false,
      items: [
        { id: 'mock-item-masala-dosa', name: 'Masala Dosa', description: 'Mock crisp dosa with potato masala.', price: 149, inStock: 14, isVeg: true, isBestseller: true, rating: '4.5', imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80', hasVariants: false, hasAddons: false },
        { id: 'mock-item-rava-dosa', name: 'Rava Dosa', description: 'Mock semolina dosa.', price: 169, inStock: 7, isVeg: true, isBestseller: false, rating: '4.2', hasVariants: false, hasAddons: false }
      ]
    }
  ],
  'mock-rest-riverstone': [
    {
      title: 'Dosa and Uttapam',
      categoryId: 'mock-category-riverstone-dosa',
      totalItems: 2,
      hasMoreItems: false,
      items: [
        { id: 'mock-item-onion-uttapam', name: 'Onion Uttapam', description: 'Mock uttapam topped with onion.', price: 139, inStock: 0, isVeg: true, isBestseller: false, rating: '4.0', hasVariants: false, hasAddons: false },
        { id: 'mock-item-plain-dosa', name: 'Plain Dosa', description: 'Mock plain dosa.', price: 99, inStock: 0, isVeg: true, isBestseller: false, rating: '4.1', hasVariants: false, hasAddons: false }
      ]
    }
  ]
};

const officialLocationSchema = {
  oneOf: [
    { required: ['addressId'] },
    { required: ['latitude', 'longitude'], not: { required: ['addressId'] } }
  ]
};

export const mockFoodTools = [
  {
    name: 'search_restaurants',
    description: 'Search for restaurants for food delivery. Mock data is illustrative and not live Swiggy availability.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string', minLength: 1 },
        addressId: { type: 'string' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        offset: { type: 'number', minimum: 0 },
        filters: { type: 'array', items: { type: 'string' } },
        sortKey: { type: 'string' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'get_restaurant_menu',
    description: 'Get a restaurant menu and restaurant details. Mock data is illustrative.',
    inputSchema: {
      type: 'object',
      required: ['restaurantId'],
      properties: {
        restaurantId: { type: 'string' },
        addressId: { type: 'string' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        page: { type: 'number', minimum: 1 },
        pageSize: { type: 'number', minimum: 1, maximum: 8 }
      },
      allOf: [officialLocationSchema],
      additionalProperties: false
    }
  },
  {
    name: 'search_menu',
    description: 'Search food menu dishes. Mock data is illustrative and not live Swiggy availability.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string', minLength: 1 },
        addressId: { type: 'string' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        restaurantIdOfAddedItem: { type: 'string' },
        vegFilter: { type: 'number', enum: [0, 1] },
        offset: { type: 'number', minimum: 0 }
      },
      additionalProperties: false
    }
  }
];

function hasMockLocation(args) {
  return Boolean(args.addressId) ||
    (Number.isFinite(args.latitude) && Number.isFinite(args.longitude));
}

function failure(message) {
  return { success: false, error: { message } };
}

function queryMatches(query, values) {
  const needle = query.trim().toLowerCase();
  return !needle || ['popular restaurants', 'restaurants', 'food'].includes(needle) ||
    values.filter(Boolean).some(value => String(value).toLowerCase().includes(needle));
}

function runRestaurantSearch(args) {
  if (typeof args.query !== 'string' || !args.query.trim()) {
    return failure('query is required.');
  }
  if ((args.filters?.length || 0) > 0 || args.sortKey) {
    return failure('This mock response advertises no filter tokens or sort keys.');
  }
  const matches = restaurants.filter(restaurant =>
    queryMatches(args.query, [
      restaurant.name,
      restaurant.areaName,
      ...restaurant.cuisines,
      ...(menus[restaurant.id] || []).flatMap(category => category.items.map(item => item.name))
    ])
  );
  const offset = Number.isSafeInteger(args.offset) && args.offset > 0 ? args.offset : 0;
  const pageSize = 2;
  const page = matches.slice(offset, offset + pageSize);
  const nextOffset = offset + page.length;
  return {
    success: true,
    data: {
      restaurants: page,
      dishes: [],
      nextOffset: nextOffset < matches.length ? nextOffset : undefined,
      query: args.query,
      totalRestaurants: matches.length,
      hasMore: nextOffset < matches.length
    },
    message: 'Illustrative mock results only; not live Swiggy restaurant data.'
  };
}

function runRestaurantMenu(args) {
  if (typeof args.restaurantId !== 'string' || !args.restaurantId) {
    return failure('restaurantId is required.');
  }
  if (!hasMockLocation(args)) {
    return failure('Provide addressId or both latitude and longitude.');
  }
  const restaurant = restaurants.find(item => item.id === args.restaurantId);
  if (!restaurant) return failure('Restaurant not found in the mock catalogue.');

  const allCategories = menus[restaurant.id] || [];
  const pageSize = Math.min(8, Math.max(1, Number(args.pageSize) || 5));
  const page = Math.max(1, Number(args.page) || 1);
  const start = (page - 1) * pageSize;
  const categories = allCategories.slice(start, start + pageSize);
  return {
    success: true,
    data: {
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        city: 'Mock City',
        areaName: restaurant.areaName,
        cuisines: restaurant.cuisines,
        avgRating: restaurant.avgRating,
        avgRatingString: restaurant.avgRating.toFixed(1),
        totalRatingsString: restaurant.totalRatings,
        costForTwoMessage: restaurant.costForTwo,
        isOpen: restaurant.availabilityStatus === 'OPEN',
        deliveryTime: restaurant.deliveryTimeMinutes,
        slaString: restaurant.deliveryTimeRange,
        address: `${restaurant.areaName}, Mock City`,
        imageUrl: restaurant.imageUrl
      },
      categories,
      totalCategories: allCategories.length,
      page,
      pageSize,
      hasMore: start + categories.length < allCategories.length
    },
    message: 'Illustrative mock menu only; not live Swiggy menu data.'
  };
}

function allDishes() {
  return restaurants.flatMap(restaurant =>
    (menus[restaurant.id] || []).flatMap(category =>
      category.items.map(item => ({
        name: item.name,
        price: item.price,
        isVeg: item.isVeg,
        menu_item_id: item.id,
        inStock: item.inStock,
        restaurant_id: restaurant.id,
        restaurant_name: restaurant.name,
        imageUrl: item.imageUrl,
        rating: item.rating,
        hasVariants: item.hasVariants,
        hasAddons: item.hasAddons
      }))
    )
  );
}

function runDishSearch(args) {
  if (typeof args.query !== 'string' || !args.query.trim()) {
    return failure('query is required.');
  }
  const matches = allDishes().filter(dish =>
    queryMatches(args.query, [dish.name, dish.restaurant_name]) &&
    (!args.restaurantIdOfAddedItem || dish.restaurant_id === args.restaurantIdOfAddedItem) &&
    (args.vegFilter !== 1 || dish.isVeg)
  );
  const offset = Number.isSafeInteger(args.offset) && args.offset > 0 ? args.offset : 0;
  const pageSize = 10;
  const items = matches.slice(offset, offset + pageSize);
  const nextOffset = offset + items.length;
  return {
    success: true,
    data: {
      items,
      query: args.query,
      restaurantIdOfAddedItem: args.restaurantIdOfAddedItem,
      totalItems: matches.length,
      hasMore: nextOffset < matches.length,
      nextOffset: nextOffset < matches.length ? nextOffset : undefined
    },
    message: 'Illustrative mock dish results only; not live Swiggy menu data.'
  };
}

export function runMockFoodTool(name, args = {}) {
  if (name === 'search_restaurants') return runRestaurantSearch(args);
  if (name === 'get_restaurant_menu') return runRestaurantMenu(args);
  if (name === 'search_menu') return runDishSearch(args);
  return null;
}
