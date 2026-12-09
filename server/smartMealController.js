import { inspectDb } from './store.js';
import { getSmartMealRecommendations } from './mealRecommendationService.js';

const budgetBands = new Set(['under-100', '100-150', '150-200', '200-300', 'custom']);
const foodPreferences = new Set(['vegetarian', 'non-vegetarian', 'both']);
const cuisines = new Set(['south-indian', 'north-indian', 'chinese', 'fast-food', 'any']);
const dietaryPreferences = new Set(['none', 'healthy', 'low-calorie', 'high-protein']);
const goals = new Set(['cheapest', 'best-value', 'most-suitable', 'discounts']);
const invalid = message => ({ error: message });

function validatePreferences(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid('Preferences must be provided as a JSON object.');
  if (!budgetBands.has(body.budgetBand)) return invalid('Choose a valid budget range.');
  if (body.budgetBand === 'custom' && (!Number.isFinite(body.customBudget) || body.customBudget < 1 || body.customBudget > 100000)) {
    return invalid('Custom budget must be between ₹1 and ₹100000.');
  }
  if (!foodPreferences.has(body.foodPreference)) return invalid('Choose a valid food preference.');
  if (!cuisines.has(body.cuisine)) return invalid('Choose a valid cuisine.');
  if (!dietaryPreferences.has(body.dietaryPreference)) return invalid('Choose a valid dietary preference.');
  if (!goals.has(body.goal)) return invalid('Choose a valid recommendation goal.');
  return {
    budgetBand: body.budgetBand,
    customBudget: body.budgetBand === 'custom' ? body.customBudget : null,
    foodPreference: body.foodPreference,
    cuisine: body.cuisine,
    dietaryPreference: body.dietaryPreference,
    goal: body.goal
  };
}

export function createSmartMealController({ getAvailableMeals }) {
  return async function smartMealController(req, res, next) {
    try {
      const preferences = validatePreferences(req.body);
      if (preferences.error) return res.status(400).json({ error: preferences.error });

      const [meals, favoriteIds] = await Promise.all([
        getAvailableMeals(),
        inspectDb(db => db.favorites.filter(item => item.studentId === req.user.id).map(item => item.offerId))
      ]);
      const result = getSmartMealRecommendations({
        meals,
        preferences,
        favoriteIds
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  };
}
