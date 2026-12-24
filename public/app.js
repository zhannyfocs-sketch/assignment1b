const CUISINES = ['Italian', 'French', 'German', 'Japanese', 'Kazakh', 'Mexican', 'Indian', 'Chinese'];
const JSON_HEADERS = { 'Content-Type': 'application/json' };

const state = {
  page: 1,
  limit: 6,
  search: '',
  cuisine: '',
  sort: 'name',
  order: 'asc',
  editingId: null,
  selected: new Set(),
};

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);


function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(text, type = '') {
  $('status').textContent = text;
  $('status').className = `status ${type}`.trim();
}

function fillSelect(select, values, placeholder) {
  select.replaceChildren();
  if (placeholder !== undefined) select.append(new Option(placeholder, ''));
  for (const v of values) select.append(new Option(v, v));
}

async function readJson(res) {
  return res.json().catch(() => ({}));
}

async function loadStats() {
  try {
    const res = await fetch('/api/recipes/stats');
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const s = await res.json();
    $('stats').textContent =
      `${s.totalRecipes} recipes · ${s.vegetarian} vegetarian · average ${s.averageCookTimeMin} min`;
    $('cuisine-breakdown').textContent =
      Object.entries(s.byCuisine).map(([c, n]) => `${c}: ${n}`).join(' · ');
  } catch (err) {
    console.error(err);
    $('stats').textContent = 'Statistics unavailable';
    $('cuisine-breakdown').textContent = '';
  }
}

async function loadRecipes() {
  $('recipe-list').replaceChildren();
  setStatus('Loading recipes…');

  const params = new URLSearchParams({
    page: state.page,
    limit: state.limit,
    sort: state.sort,
    order: state.order,
  });
  if (state.search) params.set('search', state.search);
  if (state.cuisine) params.set('cuisine', state.cuisine);

  try {
    const res = await fetch(`/api/recipes?${params}`);
    const body = await readJson(res);
    if (!res.ok) throw new Error(body.message ?? `Server error ${res.status}`);

    if (body.data.length === 0 && state.page > 1) {
      state.page = body.pagination.totalPages;
      return loadRecipes();
    }
    renderRecipes(body);
  } catch (err) {
    console.error(err);
    setStatus(`Could not load recipes: ${err.message}`, 'error');
    $('prev').disabled = true;
    $('next').disabled = true;
  }
}

function renderRecipes({ data, pagination }) {
  const { page, totalPages, totalItems } = pagination;
  $('page-info').textContent = `Page ${page} of ${totalPages} · ${totalItems} total`;
  $('prev').disabled = page <= 1;
  $('next').disabled = page >= totalPages;

  if (data.length === 0) {
    const filtered = state.search || state.cuisine;
    setStatus(filtered ? 'No recipes match your filters.' : 'No recipes yet. Add the first one!');
    return;
  }

  setStatus(`Showing ${data.length} of ${totalItems}`);
  $('recipe-list').replaceChildren(...data.map(recipeCard));
}

function recipeCard(recipe) {
  const card = el('article', 'card');

  const pick = el('label', 'select-row');
  const check = el('input');
  check.type = 'checkbox';
  check.checked = state.selected.has(recipe.id);
  check.addEventListener('change', () => {
    if (check.checked) state.selected.add(recipe.id);
    else state.selected.delete(recipe.id);
    updateShoppingButton();
  });
  pick.append(check, el('span', '', 'Add to shopping list'));

  card.append(
    pick,
    el('h3', '', recipe.name),
    el('p', 'meta', `${recipe.cuisine} · ${recipe.cookTimeMin} min`)
  );
  if (recipe.isVegetarian) card.append(el('span', 'badge', 'Vegetarian'));

  const ingredients = el('ul');
  for (const item of recipe.ingredients) ingredients.append(el('li', '', item));
  card.append(ingredients);

  const view = el('button', 'secondary', 'View');
  view.type = 'button';
  view.addEventListener('click', () => showDetail(recipe.id));

  const edit = el('button', 'secondary', 'Edit');
  edit.type = 'button';
  edit.addEventListener('click', () => startEdit(recipe));

  const remove = el('button', 'danger', 'Delete');
  remove.type = 'button';
  remove.addEventListener('click', () => deleteRecipe(recipe));

  const actions = el('div', 'card-actions');
  actions.append(view, edit, remove);
  card.append(actions);
  return card;
}

async function showDetail(id) {
  const panel = $('detail');
  try {
    const res = await fetch(`/api/recipes/${encodeURIComponent(id)}`);
    const recipe = await readJson(res);
    if (!res.ok) throw new Error(recipe.message ?? `Server error ${res.status}`);

    const close = el('button', 'secondary', 'Close');
    close.type = 'button';
    close.addEventListener('click', () => { panel.hidden = true; });

    const ingredients = el('ul');
    for (const item of recipe.ingredients) ingredients.append(el('li', '', item));

    panel.replaceChildren(
      close,
      el('h2', '', recipe.name),
      el('p', 'meta', `${recipe.cuisine} · ${recipe.cookTimeMin} min · ${recipe.isVegetarian ? 'Vegetarian' : 'Not vegetarian'}`),
      el('p', '', 'Ingredients:'),
      ingredients,
      el('p', 'meta', `ID: ${recipe.id}`)
    );
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error(err);
    setStatus(`Could not load details: ${err.message}`, 'error');
  }
}

function readForm() {
  return {
    name: $('name').value,
    cuisine: $('cuisine').value,
    cookTimeMin: Number($('cookTimeMin').value),       // an empty field becomes 0, and the server rejects it
    ingredients: $('ingredients').value.split(',').map((s) => s.trim()).filter(Boolean),
    isVegetarian: $('isVegetarian').checked,
  };
}

function clearFormErrors() {
  $('form-errors').replaceChildren();
}

function showFormErrors(body) {
  const items = body.details?.length
    ? body.details.map((d) => d.message)
    : [body.message ?? 'Something went wrong.'];
  $('form-errors').replaceChildren(...items.map((m) => el('li', '', m)));
}

function startEdit(recipe) {
  state.editingId = recipe.id;
  $('name').value = recipe.name;
  $('cuisine').value = recipe.cuisine;
  $('cookTimeMin').value = recipe.cookTimeMin;
  $('ingredients').value = recipe.ingredients.join(', ');
  $('isVegetarian').checked = recipe.isVegetarian;
  $('form-title').textContent = `Edit: ${recipe.name}`;
  $('submit-btn').textContent = 'Save changes';
  $('cancel-btn').hidden = false;
  clearFormErrors();
  $('name').focus();
}

function resetForm() {
  state.editingId = null;
  $('recipe-form').reset();
  $('form-title').textContent = 'Add a recipe';
  $('submit-btn').textContent = 'Add recipe';
  $('cancel-btn').hidden = true;
  clearFormErrors();
}

$('recipe-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFormErrors();

  const editing = state.editingId !== null;
  const url = editing ? `/api/recipes/${state.editingId}` : '/api/recipes';
  const method = editing ? 'PUT' : 'POST';

  $('submit-btn').disabled = true;
  try {
    const res = await fetch(url, {
      method,
      headers: JSON_HEADERS,
      body: JSON.stringify(readForm()),
    });
    const body = await readJson(res);
    if (!res.ok) {
      showFormErrors(body);
      return;
    }

    setStatus(editing ? 'Recipe updated.' : 'Recipe added.', 'success');
    resetForm();
    await Promise.all([loadStats(), loadRecipes()]);
  } catch (err) {
    console.error(err);
    showFormErrors({ message: 'Could not reach the server.' });
  } finally {
    $('submit-btn').disabled = false;
  }
});

$('cancel-btn').addEventListener('click', resetForm);

async function deleteRecipe(recipe) {
  if (!confirm(`Delete "${recipe.name}"? This cannot be undone.`)) return;

  try {
    const res = await fetch(`/api/recipes/${recipe.id}`, { method: 'DELETE' });
    if (res.status === 404) {
      setStatus('That recipe no longer exists.', 'error');
    } else if (res.status === 204) {
      setStatus(`"${recipe.name}" deleted.`, 'success');
    } else {
      throw new Error(`Server error ${res.status}`);
    }

    state.selected.delete(recipe.id);
    $('detail').hidden = true;
    if (state.editingId === recipe.id) resetForm();
    updateShoppingButton();
    await Promise.all([loadStats(), loadRecipes()]);
  } catch (err) {
    console.error(err);
    setStatus(`Could not delete: ${err.message}`, 'error');
  }
}

function updateShoppingButton() {
  const count = state.selected.size;
  $('shopping-btn').textContent = `Make shopping list (${count} selected)`;
  $('shopping-btn').disabled = count === 0;
}

$('shopping-btn').addEventListener('click', async () => {
  const result = $('shopping-result');
  try {
    const res = await fetch('/api/recipes/shopping-list', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: [...state.selected] }),
    });
    const body = await readJson(res);
    if (!res.ok) throw new Error(body.message ?? `Server error ${res.status}`);

    result.replaceChildren(
      el('h3', '', `Shopping list for: ${body.recipes.join(', ')}`)
    );
    const list = el('ul');
    for (const entry of body.items) {
      list.append(el('li', '', `${entry.item} (${entry.usedIn.join(', ')})`));
    }
    result.append(list);
    result.hidden = false;
  } catch (err) {
    console.error(err);
    result.hidden = true;
    setStatus(`Could not make the shopping list: ${err.message}`, 'error');
  }
});

let searchTimer;
$('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = $('search').value.trim();
    state.page = 1;
    loadRecipes();
  }, 300);
});

for (const id of ['cuisine-filter', 'sort', 'order']) {
  $(id).addEventListener('change', () => {
    state.cuisine = $('cuisine-filter').value;
    state.sort = $('sort').value;
    state.order = $('order').value;
    state.page = 1;
    loadRecipes();
  });
}

$('prev').addEventListener('click', () => { state.page -= 1; loadRecipes(); });
$('next').addEventListener('click', () => { state.page += 1; loadRecipes(); });

fillSelect($('cuisine'), CUISINES, 'Choose a cuisine');
fillSelect($('cuisine-filter'), CUISINES, 'All cuisines');
updateShoppingButton();
loadStats();
loadRecipes();
