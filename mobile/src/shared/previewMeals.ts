const mealListings = [
  {
    id: 'rice-curry', minutes: 8, address: 'Horton Place, Colombo 07', dropoff: 'Dehiwala, Sri Lanka', instructions: 'Collect the labelled packs at the café’s side entrance.',
    name: 'Rice & Curry Packs', image: require('../features/home/assets/rice-curry.png'), stock: 15, unit: 'pack',
    donor: 'Colombo 7 Café', neighbourhood: ' · Colombo 07', distance: '1.4 km',
    destination: 'Dehiwala Elders’ Home', hours: 3, prepared: '2:00 PM', collectBy: '7:00 PM', foodType: 'Prepared meals', date: '21 Nov 2026', status: 'Delivered',
  },
  {
    id: 'vegetable-meal', minutes: 7, address: 'Colombo 07', dropoff: 'Cinnamon Gardens, Colombo 07', instructions: 'Collect the order from Greenwood Kitchen.',
    name: 'Home-Cooked Vegetable Meal', image: require('../features/home/assets/vegetable-meal.png'), stock: 2, unit: 'serving',
    donor: 'Greenwood Kitchen', neighbourhood: '', distance: '1.2 km',
    destination: 'Cinnamon Gardens', hours: 4, prepared: '1:30 PM', collectBy: '8:00 PM', foodType: 'Home-cooked Vegetarian', date: '18 Nov 2026', status: 'Collected',
  },
] as const;

export function formatMealQuantity(meal: Pick<(typeof mealListings)[number], 'stock' | 'unit'>, count: number = meal.stock) {
  return count + ' ' + meal.unit + (count === 1 ? '' : 's');
}

export const previewMeals = mealListings.map((meal) => ({ ...meal, quantity: formatMealQuantity(meal) }));

export type PreviewMeal = (typeof previewMeals)[number];
export type MealId = PreviewMeal['id'];

export function getPreviewMeal(id?: string) {
  return previewMeals.find((meal) => meal.id === id) ?? previewMeals[1];
}
