import { recommendMeals, recommendationNotices } from './mealScoring.js';

export function getSmartMealRecommendations({ meals, preferences, favoriteIds }) {
  return {
    recommendations: recommendMeals(meals, preferences, favoriteIds),
    notices: recommendationNotices(meals, preferences)
  };
}
