const form = document.getElementById('recipe-form');
const formError = document.getElementById('form-error');
const filterSelect = document.getElementById('cuisine-filter');
const list = document.getElementById('recipe-list');
const listMessage = document.getElementById('list-message');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderRecipes(recipes) {
  list.innerHTML = '';

  if (recipes.length === 0) {
    listMessage.textContent = 'No recipes found.';
    return;
  }
  listMessage.textContent = `${recipes.length} recipe(s)`;

  for (const recipe of recipes) {
    const card = el('article', 'card');
    card.append(el('h3', '', recipe.name));
    card.append(el('p', 'meta', `${recipe.cuisine} · ${recipe.cookTimeMin} min`));
    if (recipe.isVegetarian) {
      card.append(el('span', 'badge', 'Vegetarian'));
    }
    const ul = el('ul');
    for (const item of recipe.ingredients) {
      ul.append(el('li', '', item));
    }
    card.append(ul);
    list.append(card);
  }
}

async function loadRecipes() {
  const cuisine = filterSelect.value;
  const url = cuisine
    ? `/api/recipes?cuisine=${encodeURIComponent(cuisine)}`
    : '/api/recipes';

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Server responded with ${res.status}`);
    const recipes = await res.json();
    renderRecipes(recipes);
  } catch (err) {
    console.error(err);
    list.innerHTML = '';
    listMessage.textContent = 'Could not load recipes. Is the server running?';
  }
}

async function loadCuisines() {
  try {
    const res = await fetch('/api/recipes');
    if (!res.ok) return;
    const recipes = await res.json();
    const cuisines = [...new Set(recipes.map((r) => r.cuisine))].sort();

    const current = filterSelect.value;
    filterSelect.innerHTML = '<option value="">All cuisines</option>';
    for (const cuisine of cuisines) {
      const option = el('option', '', cuisine);
      option.value = cuisine;
      filterSelect.append(option);
    }
    filterSelect.value = current;
  } catch (err) {
    console.error(err);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = {
    name: document.getElementById('name').value,
    cuisine: document.getElementById('cuisine').value,
    cookTimeMin: Number(document.getElementById('cookTimeMin').value),
    ingredients: document.getElementById('ingredients').value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== ''),
    isVegetarian: document.getElementById('isVegetarian').checked,
  };

  try {
    const res = await fetch('/api/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();

    if (!res.ok) {
      formError.textContent = result.error;
      return;
    }
    formError.textContent = '';
    form.reset();
    await loadCuisines();
    await loadRecipes();
  } catch (err) {
    console.error(err);
    formError.textContent = 'Could not reach the server.';
  }
});

filterSelect.addEventListener('change', loadRecipes);

async function init() {
  await loadCuisines();
  await loadRecipes();
}
init();