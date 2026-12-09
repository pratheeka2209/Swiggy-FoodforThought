import React, { useState } from 'react';
import { BadgePercent, Heart, MapPin, Sparkles } from 'lucide-react';
import { fallbackFoodImage } from './food-images.js';
import { fetchSmartMeals } from './smartMealService.js';
import './SmartMealMatching.css';

function initialPreferences(profile) {
  const budget = Number(profile?.budget) || 150;
  let budgetBand = 'custom';
  if (budget < 100) budgetBand = 'under-100';
  else if (budget <= 150) budgetBand = '100-150';
  else if (budget <= 200) budgetBand = '150-200';
  else if (budget <= 300) budgetBand = '200-300';

  return {
    budgetBand,
    customBudget: budget,
    foodPreference: profile?.preference === 'Veg'
      ? 'vegetarian'
      : profile?.preference === 'Non-veg' ? 'non-vegetarian' : 'both',
    cuisine: 'any',
    dietaryPreference: 'none',
    goal: 'most-suitable'
  };
}

export default function SmartMealMatching({ api, token, profile }) {
  const [preferences, setPreferences] = useState(() => initialPreferences(profile));
  const [recommendations, setRecommendations] = useState(null);
  const [notices, setNotices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) {
    setPreferences(current => ({ ...current, [field]: value }));
  }

  async function findMeals(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setRecommendations(null);
    setNotices([]);
    try {
      const result = await fetchSmartMeals(api, token, {
        ...preferences,
        customBudget: preferences.budgetBand === 'custom' ? Number(preferences.customBudget) : null
      });
      setRecommendations(result.recommendations);
      setNotices(result.notices || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-main smart-meal-page">
      <header className="smart-meal-heading">
        <span className="section-kicker"><Sparkles size={14} /> PERSONALIZED PICKS</span>
        <h1>Find Your Perfect Meal</h1>
        <p>Tell us what you’re looking for. Clear, explainable matches use current CampusBite offers and availability.</p>
      </header>

      <form className="smart-meal-form" onSubmit={findMeals}>
        <label>
          Budget
          <select value={preferences.budgetBand} onChange={event => update('budgetBand', event.target.value)}>
            <option value="under-100">Below ₹100</option>
            <option value="100-150">₹100–₹150</option>
            <option value="150-200">₹150–₹200</option>
            <option value="200-300">₹200–₹300</option>
            <option value="custom">Custom budget</option>
          </select>
        </label>
        {preferences.budgetBand === 'custom' && (
          <label>
            Maximum budget (₹)
            <input
              type="number"
              min="1"
              max="100000"
              required
              value={preferences.customBudget}
              onChange={event => update('customBudget', event.target.value)}
            />
          </label>
        )}
        <label>
          Food preference
          <select value={preferences.foodPreference} onChange={event => update('foodPreference', event.target.value)}>
            <option value="vegetarian">Vegetarian</option>
            <option value="non-vegetarian">Non-Vegetarian</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label>
          Preferred cuisine
          <select value={preferences.cuisine} onChange={event => update('cuisine', event.target.value)}>
            <option value="south-indian">South Indian</option>
            <option value="north-indian">North Indian</option>
            <option value="chinese">Chinese</option>
            <option value="fast-food">Fast Food</option>
            <option value="any">Any</option>
          </select>
        </label>
        <label>
          Dietary preference
          <select value={preferences.dietaryPreference} onChange={event => update('dietaryPreference', event.target.value)}>
            <option value="none">No specific preference</option>
            <option value="healthy">Healthy meals</option>
            <option value="low-calorie">Low calorie</option>
            <option value="high-protein">High protein</option>
          </select>
        </label>
        <label>
          Recommendation goal
          <select value={preferences.goal} onChange={event => update('goal', event.target.value)}>
            <option value="cheapest">Cheapest meals</option>
            <option value="best-value">Best value for money</option>
            <option value="most-suitable">Most suitable meals</option>
            <option value="discounts">Meals with discounts</option>
          </select>
        </label>
        <button className="btn-primary smart-meal-submit" type="submit" disabled={busy}>
          <Sparkles size={16} /> {busy ? 'Finding your matches…' : 'Find My Perfect Meal'}
        </button>
      </form>

      {error && <p className="smart-meal-error" role="alert">{error}</p>}
      {busy && <p className="smart-meal-status" role="status">Checking current offers and stock…</p>}
      {notices.map(notice => <p className="smart-meal-notice" key={notice}>{notice}</p>)}

      {recommendations !== null && recommendations.length === 0 && !busy && (
        <div className="smart-meal-empty">
          <span>🍽️</span>
          <h2>No matching meals right now</h2>
          <p>Try a different budget or preference. Only currently available CampusBite meals are considered.</p>
        </div>
      )}

      {recommendations?.length > 0 && (
        <section className="smart-meal-results" aria-live="polite">
          <div className="smart-meal-results-heading">
            <div><span className="section-kicker">RANKED FOR YOU</span><h2>Your meal matches</h2></div>
            <span>{recommendations.length} available {recommendations.length === 1 ? 'meal' : 'meals'}</span>
          </div>
          <div className="smart-meal-grid">
            {recommendations.map(({ meal, price, discountAmount, discountPercent, matchScore, reasons, cuisineUnknown, dietaryUnknown }) => (
              <article className="smart-meal-card" key={meal.id}>
                <div className="smart-meal-image">
                  {meal.image
                    ? <img src={meal.image} alt={meal.name} onError={fallbackFoodImage} />
                    : <div className="smart-meal-image-placeholder">🍽️</div>}
                  <span className="smart-meal-score">{matchScore}% match</span>
                </div>
                <div className="smart-meal-card-content">
                  <div className="smart-meal-restaurant"><MapPin size={13} /> {meal.restaurant}</div>
                  <h3>{meal.name}</h3>
                  <div className="smart-meal-price-line">
                    <strong>₹{price}</strong>
                    {discountAmount > 0 && <del>₹{meal.original}</del>}
                    {discountAmount > 0 && <span className="smart-meal-discount"><BadgePercent size={13} /> {discountPercent}% off</span>}
                  </div>
                  <p className="smart-meal-stock">{meal.available} available</p>
                  <div className="smart-meal-reasons">
                    <b>Why it fits</b>
                    <ul>{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
                    {cuisineUnknown && <small>Cuisine isn’t listed for this meal.</small>}
                    {dietaryUnknown && <small>Nutrition/dietary details aren’t listed for this meal.</small>}
                    {meal.isFavorite && <small><Heart size={12} /> Saved in your favorites</small>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
