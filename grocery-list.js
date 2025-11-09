document.addEventListener('DOMContentLoaded', () => {
  const calmGroceryList = document.getElementById('calmGroceryList');
  const addItemForm = document.getElementById('addItemForm');
  const customItemName = document.getElementById('customItemName');
  const customItemCategory = document.getElementById('customItemCategory');

  // Load data
  const fridgeInventory = JSON.parse(localStorage.getItem('fridgeInventory') || '[]');
  const mealPlan = JSON.parse(localStorage.getItem('mealPlan') || '[]');
  let groceryList = JSON.parse(localStorage.getItem('groceryList') || '[]');

  // Gather all required ingredients from meal plan, with quantities and categories
  const neededIngredients = getNeededIngredientsWithQuantities(mealPlan);
  // Filter out those already in fridge
  const missingItems = neededIngredients.filter(ingredient => !isInFridge(ingredient.name, fridgeInventory));

  // Merge: suggested (missingItems) + user groceryList (custom or added)
  function getUnifiedList() {
    // Mark suggested items
    const userNames = groceryList.map(i => i.name.toLowerCase());
    const suggested = missingItems
      .filter(item => !userNames.includes(item.name.toLowerCase()))
      .map(item => ({ ...item, suggested: true }));
    // User list (custom or added)
    const userItems = groceryList.map(item => ({ ...item, suggested: false }));
    // Show suggested first, then user
    return [...suggested, ...userItems];
  }

  function renderUnifiedList() {
    const list = getUnifiedList();
    calmGroceryList.innerHTML = '';
    if (list.length === 0) {
      calmGroceryList.innerHTML = '<li class="empty-message">Your grocery list is empty! Add items above.</li>';
      return;
    }
    list.forEach(item => {
      const li = document.createElement('li');
      li.className = 'calm-grocery-list-item';
      li.innerHTML = `
        <span class="cat-icon">${getCategoryIcon(item.category)}</span>
        <span class="item-name">${item.name}</span>
        ${item.count && item.count > 1 ? `<span class="item-count">x${item.count}</span>` : ''}
        ${item.suggested ? '<span class="suggested-badge">Suggested</span>' : ''}
        <button class="icon-btn" title="${item.suggested ? 'Add to My List' : 'Remove from My List'}" data-action="${item.suggested ? 'add' : 'remove'}" data-item="${item.name}">
          ${item.suggested ? '<i class="fas fa-plus"></i>' : '<i class="fas fa-check"></i>'}
        </button>
      `;
      calmGroceryList.appendChild(li);
    });
  }

  calmGroceryList.addEventListener('click', (e) => {
    if (e.target.closest('button.icon-btn')) {
      const btn = e.target.closest('button.icon-btn');
      const action = btn.dataset.action;
      const itemName = btn.dataset.item;
      if (action === 'add') {
        // Find the item in missingItems
        const item = missingItems.find(i => i.name === itemName);
        if (item && !groceryList.some(i => i.name === item.name)) {
          groceryList.push({ name: item.name, category: item.category });
          localStorage.setItem('groceryList', JSON.stringify(groceryList));
          renderUnifiedList();
        }
      } else if (action === 'remove') {
        groceryList = groceryList.filter(i => i.name !== itemName);
        localStorage.setItem('groceryList', JSON.stringify(groceryList));
        renderUnifiedList();
      }
    }
  });

  addItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = customItemName.value.trim();
    const category = customItemCategory.value;
    if (name && !groceryList.some(i => i.name.toLowerCase() === name.toLowerCase())) {
      groceryList.push({ name, category });
      localStorage.setItem('groceryList', JSON.stringify(groceryList));
      customItemName.value = '';
      renderUnifiedList();
    }
  });

  renderUnifiedList();
});

function getNeededIngredientsWithQuantities(mealPlan) {
  // Returns [{name, count, category}]
  const ingredientMap = {};
  if (!Array.isArray(mealPlan)) return [];
  mealPlan.forEach(day => {
    if (day.meals) {
      day.meals.forEach(meal => {
        if (Array.isArray(meal.ingredients)) {
          meal.ingredients.forEach(ing => {
            const name = typeof ing === 'string' ? ing : ing.name;
            if (!name) return;
            if (!ingredientMap[name]) {
              ingredientMap[name] = { name, count: 1, category: getIngredientCategory(name) };
            } else {
              ingredientMap[name].count++;
            }
          });
        }
      });
    }
  });
  return Object.values(ingredientMap);
}

function getIngredientCategory(name) {
  // Simple categorization logic
  const produce = ['apple','banana','carrot','lettuce','spinach','tomato','onion','potato','broccoli','pepper','cucumber','avocado','berries','lemon','lime','orange','grapes','mushroom','zucchini','corn','peas','celery','garlic','ginger','spinach'];
  const dairy = ['milk','cheese','yogurt','butter','cream','egg','eggs'];
  const meat = ['chicken','beef','pork','turkey','fish','salmon','shrimp','bacon','ham','sausage','steak','lamb','duck','tuna'];
  const pantry = ['rice','pasta','bread','flour','sugar','salt','oil','olive oil','vinegar','beans','lentils','oats','cereal','nuts','seeds','honey','jam','spices','herbs','baking powder','baking soda','chickpeas','quinoa'];
  const frozen = ['frozen','ice cream','frozen peas','frozen corn','frozen berries','frozen pizza'];
  const bakery = ['bagel','croissant','bun','roll','muffin','cake','pie','biscuit'];
  const snacks = ['chips','crackers','popcorn','granola bar','candy','chocolate','pretzel'];
  const lower = name.toLowerCase();
  if (produce.some(i => lower.includes(i))) return 'Produce';
  if (dairy.some(i => lower.includes(i))) return 'Dairy';
  if (meat.some(i => lower.includes(i))) return 'Meat';
  if (pantry.some(i => lower.includes(i))) return 'Pantry';
  if (frozen.some(i => lower.includes(i))) return 'Frozen';
  if (bakery.some(i => lower.includes(i))) return 'Bakery';
  if (snacks.some(i => lower.includes(i))) return 'Snacks';
  return 'Other';
}

function isInFridge(ingredient, fridgeInventory) {
  // Check if ingredient is present and not expired/low
  return fridgeInventory.some(item => {
    if (!item.name) return false;
    const nameMatch = item.name.toLowerCase().includes(ingredient.toLowerCase());
    const notExpired = !item.expiryDate || new Date(item.expiryDate) >= new Date();
    const hasQuantity = !item.quantity || item.quantity > 0;
    return nameMatch && notExpired && hasQuantity;
  });
}

function getCategoryIcon(category) {
  switch (category) {
    case 'Produce': return '🥦';
    case 'Dairy': return '🧀';
    case 'Meat': return '🍗';
    case 'Pantry': return '🥫';
    case 'Frozen': return '🧊';
    case 'Bakery': return '🥖';
    case 'Snacks': return '🍪';
    default: return '🛒';
  }
} 