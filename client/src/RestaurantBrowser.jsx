import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock3, MapPin, Search, Star } from 'lucide-react';
import SwiggyAddressSelector from './SwiggyAddressSelector.jsx';

export default function RestaurantBrowser({ api, token }) {
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantQuery, setRestaurantQuery] = useState('');
  const [dishQuery, setDishQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState(null);
  const [dishes, setDishes] = useState(null);
  const [nextRestaurantOffset, setNextRestaurantOffset] = useState(null);
  const [loading, setLoading] = useState(false);
  const [menuLoading, setMenuLoading] = useState(false);
  const [dishLoading, setDishLoading] = useState(false);
  const [error, setError] = useState('');
  const [dataMode, setDataMode] = useState(null);
  const [addressContext, setAddressContext] = useState({
    ready: false,
    mode: null,
    selectedId: ''
  });

  async function request(path) {
    const response = await fetch(`${api}${path}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Could not load restaurant data.');
    return {
      data,
      mode: response.headers.get('x-campusbite-food-mode') || 'mock',
      nextOffset: response.headers.get('x-campusbite-next-offset')
    };
  }

  async function searchRestaurants(event, offset = 0) {
    if (event) event.preventDefault();
    setLoading(true);
    setError('');
    setDishes(null);
    setSelected(null);
    setMenu(null);
    try {
      const query = restaurantQuery.trim() || 'popular restaurants';
      const result = await request(`/restaurants?q=${encodeURIComponent(query)}&offset=${offset}`);
      setRestaurants(current => offset ? [...current, ...result.data] : result.data);
      setNextRestaurantOffset(result.nextOffset);
      setDataMode(result.mode);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function openRestaurant(restaurant, page = 1) {
    setSelected(restaurant);
    setMenuLoading(true);
    setError('');
    setDishes(null);
    try {
      const result = await request(
        `/restaurants/${encodeURIComponent(restaurant.id)}?page=${page}&pageSize=5`
      );
      setMenu(current => page > 1 && current
        ? { ...result.data, categories: [...current.categories, ...result.data.categories] }
        : result.data);
      setDataMode(result.mode);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setMenuLoading(false);
    }
  }

  async function searchDishes(event, offset = 0) {
    if (event) event.preventDefault();
    if (!dishQuery.trim()) {
      setError('Enter a dish name to search.');
      return;
    }
    setDishLoading(true);
    setError('');
    setSelected(null);
    setMenu(null);
    try {
      const result = await request(
        `/menu?query=${encodeURIComponent(dishQuery.trim())}&offset=${offset}`
      );
      setDishes(current => offset && current
        ? { ...result.data, items: [...current.items, ...result.data.items] }
        : result.data);
      setDataMode(result.mode);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDishLoading(false);
    }
  }

  useEffect(() => {
    if (!addressContext.ready) return;
    if (addressContext.mode === 'mock' || addressContext.selectedId) {
      searchRestaurants();
    }
  }, [api, token, addressContext.ready, addressContext.mode, addressContext.selectedId]);

  return (
    <section className="restaurant-browser section-block" aria-labelledby="restaurant-browser-title">
      <div className="section-heading">
        <div>
          <span className="section-kicker">RESTAURANT DISCOVERY</span>
          <h2 id="restaurant-browser-title">Browse restaurants and menus.</h2>
        </div>
      </div>

      <SwiggyAddressSelector
        api={`${api}/swiggy/addresses`}
        token={token}
        onReady={(mode, selectedAddress) => setAddressContext({
          ready: Boolean(mode),
          mode,
          selectedId: selectedAddress?.id || ''
        })}
      />

      {dataMode === 'mock' && (
        <p className="restaurant-demo-notice" role="note">
          Illustrative mock Swiggy Food responses — not live Swiggy restaurants, prices, or availability.
        </p>
      )}

      <div className="restaurant-browser-searches">
        <form className="restaurant-search" onSubmit={searchRestaurants}>
          <label htmlFor="restaurant-search-input">Search restaurants or cuisines</label>
          <div className="restaurant-search-control">
            <Search size={17} aria-hidden="true" />
            <input
              id="restaurant-search-input"
              value={restaurantQuery}
              onChange={event => setRestaurantQuery(event.target.value)}
              placeholder="Try South Indian or biryani"
              maxLength={120}
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>
        <form className="restaurant-search" onSubmit={searchDishes}>
          <label htmlFor="dish-search-input">Search dishes across menus</label>
          <div className="restaurant-search-control">
            <Search size={17} aria-hidden="true" />
            <input
              id="dish-search-input"
              value={dishQuery}
              onChange={event => setDishQuery(event.target.value)}
              placeholder="Try masala dosa"
              maxLength={120}
            />
            <button type="submit" disabled={dishLoading}>
              {dishLoading ? 'Searching…' : 'Find dishes'}
            </button>
          </div>
        </form>
      </div>

      {error && <p className="restaurant-browser-error" role="alert">{error}</p>}

      {selected && (
        <div className="restaurant-detail">
          <button type="button" className="restaurant-back" onClick={() => { setSelected(null); setMenu(null); }}>
            <ArrowLeft size={15} /> Back to restaurants
          </button>
          <div className="restaurant-detail-heading">
            <div>
              <span className="section-kicker">RESTAURANT DETAILS</span>
              <h3>{menu?.restaurant?.name || selected.name}</h3>
              <p>{menu?.restaurant?.cuisines?.join(' · ') || selected.cuisines?.join(' · ')}</p>
            </div>
            {menu?.restaurant?.avgRating !== undefined && (
              <span className="restaurant-rating"><Star size={14} fill="currentColor" /> {menu.restaurant.avgRating}</span>
            )}
          </div>
          {menu?.restaurant && (
            <div className="restaurant-meta">
              <span><MapPin size={14} />{menu.restaurant.areaName}</span>
              <span><Clock3 size={14} />{menu.restaurant.slaString || `${menu.restaurant.deliveryTime} mins`}</span>
              <span>{menu.restaurant.costForTwoMessage}</span>
              <span>{menu.restaurant.isOpen ? 'Open' : 'Closed'}</span>
            </div>
          )}
          {menuLoading && <p className="restaurant-loading">Loading menu…</p>}
          {menu?.categories?.map(category => (
            <div className="restaurant-menu-category" key={category.categoryId || category.title}>
              <h4>{category.title}</h4>
              {category.items?.map(item => (
                <article className="restaurant-menu-item" key={item.id}>
                  <div>
                    <b>{item.name}</b>
                    {item.description && <p>{item.description}</p>}
                    {item.inStock !== undefined && (
                      <small className={item.inStock > 0 ? 'restaurant-open' : 'restaurant-closed'}>
                        {item.inStock > 0 ? 'In stock' : 'Out of stock'}
                      </small>
                    )}
                  </div>
                  {item.price !== undefined && <strong>₹{item.price}</strong>}
                </article>
              ))}
            </div>
          ))}
          {menu?.hasMore && (
            <button
              type="button"
              className="restaurant-more"
              disabled={menuLoading}
              onClick={() => openRestaurant(selected, menu.page + 1)}
            >
              Load more menu categories <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      {dishes && (
        <div className="restaurant-dish-results">
          <div className="restaurant-detail-heading">
            <div>
              <span className="section-kicker">DISH SEARCH</span>
              <h3>Results for “{dishes.query}”</h3>
            </div>
            <span>{dishes.totalItems} results</span>
          </div>
          {dishes.items.map(item => (
            <article className="restaurant-menu-item" key={`${item.restaurant_id}-${item.menu_item_id}`}>
              <div>
                <b>{item.name}</b>
                <p>
                  {item.restaurant_name}{item.isVeg ? ' · Veg' : ''}
                  {item.inStock !== undefined ? ` · ${item.inStock > 0 ? 'In stock' : 'Out of stock'}` : ''}
                </p>
              </div>
              <span className="restaurant-dish-action">
                {item.price !== undefined && <strong>₹{item.price}</strong>}
                <button
                  type="button"
                  onClick={() => openRestaurant({ id: item.restaurant_id, name: item.restaurant_name })}
                >
                  View menu
                </button>
              </span>
            </article>
          ))}
          {dishes.hasMore && (
            <button
              type="button"
              className="restaurant-more"
              disabled={dishLoading}
              onClick={() => searchDishes(null, dishes.nextOffset)}
            >
              Load more dishes <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      {!selected && !dishes && (
        <>
          {loading && restaurants.length === 0 && <p className="restaurant-loading">Loading restaurants…</p>}
          {!loading && restaurants.length === 0 && <p className="restaurant-loading">No restaurants found. Try another search.</p>}
          <div className="restaurant-card-grid">
            {restaurants.map(restaurant => (
              <article className="restaurant-browser-card" key={restaurant.id}>
                {restaurant.imageUrl && <img src={restaurant.imageUrl} alt="" loading="lazy" />}
                <div className="restaurant-browser-card-body">
                  <div className="restaurant-card-title">
                    <h3>{restaurant.name}</h3>
                    {restaurant.avgRating !== undefined && (
                      <span className="restaurant-rating"><Star size={13} fill="currentColor" /> {restaurant.avgRating}</span>
                    )}
                  </div>
                  <p>{restaurant.cuisines?.join(' · ')}</p>
                  <div className="restaurant-meta">
                    <span><MapPin size={13} />{restaurant.areaName}</span>
                    {restaurant.distanceKm !== undefined && <span>{restaurant.distanceKm} km</span>}
                    <span><Clock3 size={13} />{restaurant.deliveryTimeRange}</span>
                  </div>
                  <div className="restaurant-card-foot">
                    <span>{restaurant.costForTwo}</span>
                    <span className={restaurant.availabilityStatus === 'OPEN' ? 'restaurant-open' : 'restaurant-closed'}>
                      {restaurant.availabilityStatus}
                    </span>
                  </div>
                  <button type="button" className="restaurant-view-menu" onClick={() => openRestaurant(restaurant)}>
                    View details and menu <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {nextRestaurantOffset !== null && (
            <button
              type="button"
              className="restaurant-more"
              disabled={loading}
              onClick={() => searchRestaurants(null, Number(nextRestaurantOffset))}
            >
              Load more restaurants <ArrowRight size={15} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
