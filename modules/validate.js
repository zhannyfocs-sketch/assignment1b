export function validateRecipe(data) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return 'Request body must be a JSON object';
  }

  const { name, cuisine, cookTimeMin, ingredients, isVegetarian } = data;

  if (typeof name !== 'string' || name.trim() === '') {
    return 'Field "name" is required and must be a non-empty string';
  }
  if (name.trim().length > 100) {
    return 'Field "name" must be at most 100 characters';
  }
  if (typeof cuisine !== 'string' || cuisine.trim() === '') {
    return 'Field "cuisine" is required and must be a non-empty string';
  }
  if (!Number.isInteger(cookTimeMin) || cookTimeMin <= 0 || cookTimeMin > 1440) {
    return 'Field "cookTimeMin" must be a whole number of minutes between 1 and 1440';
  }
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return 'Field "ingredients" must be a non-empty array';
  }
  if (!ingredients.every((item) => typeof item === 'string' && item.trim() !== '')) {
    return 'Every ingredient must be a non-empty string';
  }
  if (typeof isVegetarian !== 'boolean') {
    return 'Field "isVegetarian" must be true or false';
  }

  return null;
}

export function toRecipe(data) {
  const cuisine = data.cuisine.trim();
  return {
    name: data.name.trim(),
    cuisine: cuisine[0].toUpperCase() + cuisine.slice(1).toLowerCase(),
    cookTimeMin: data.cookTimeMin,
    ingredients: data.ingredients.map((item) => item.trim()),
    isVegetarian: data.isVegetarian,
  };
}