// User Profile Data
let userProfile = {
    name: 'User',
    email: 'user@email.com',
    age: 0,
    weight: 0,
    height: 0,
    activityLevel: 'moderate',
    dietaryRestrictions: [],
    healthConditions: []
};

// Fridge Inventory
let fridgeInventory = [];

// Meal Plans
let mealPlans = [];

// Grocery List
let groceryList = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    updateDate();
    loadUserProfile();
    setupEventListeners();
    updateDashboard();
});

// Update current date
function updateDate() {
    const dateElement = document.getElementById('date');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateElement.textContent = new Date().toLocaleDateString('en-US', options);
}

// Load user profile from localStorage
function loadUserProfile() {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
        userProfile = JSON.parse(savedProfile);
        updateWelcomeMessage();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.sidebar nav ul li').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.sidebar nav ul li').forEach(li => li.classList.remove('active'));
            item.classList.add('active');
            // TODO: Implement section switching
        });
    });

    // Logout button
    document.querySelector('.logout-btn').addEventListener('click', handleLogout);
}

// Update welcome message
function updateWelcomeMessage() {
    const welcomeElements = document.querySelectorAll('h1, header div');
    welcomeElements.forEach(element => {
        element.textContent = `Welcome, ${userProfile.name}`;
    });
}

// Update dashboard statistics
function updateDashboard() {
    // Fridge Inventory
    const fridgeInventory = JSON.parse(localStorage.getItem('fridgeInventory') || '[]');
    const mealPlan = JSON.parse(localStorage.getItem('mealPlan') || '[]');
    const groceryList = JSON.parse(localStorage.getItem('groceryList') || '[]');

    // Metrics
    document.getElementById('totalItems').textContent = fridgeInventory.length;
    document.getElementById('groceryItems').textContent = groceryList.length;

    // Expiring soon (within 3 days)
    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const expiring = fridgeInventory.filter(item => item.expiryDate && new Date(item.expiryDate) <= soon && new Date(item.expiryDate) >= now);
    document.getElementById('expiringItems').textContent = expiring.length;

    // Meals planned (count all meals in the plan)
    let plannedMeals = 0;
    mealPlan.forEach(day => {
        if (Array.isArray(day.meals)) plannedMeals += day.meals.length;
    });
    document.getElementById('plannedMeals').textContent = plannedMeals;

    // Inventory summary
    document.getElementById('inventoryTotal').textContent = fridgeInventory.length;
    document.getElementById('inventoryExpiring').textContent = expiring.length;
    // Low stock: quantity <= 2
    const lowStock = fridgeInventory.filter(item => item.quantity !== undefined && item.quantity <= 2);
    document.getElementById('inventoryLow').textContent = lowStock.length;

    // Expiring items list
    const expiringList = document.getElementById('expiringItemsList');
    expiringList.innerHTML = '';
    if (expiring.length) {
        expiring.forEach(item => {
            const li = document.createElement('div');
            li.className = 'expiring-item';
            li.innerHTML = `<div class="expiring-item-content"><h4>${item.name}</h4><p>Expires: <span class="expiry-date">${item.expiryDate}</span></p></div>`;
            expiringList.appendChild(li);
        });
    } else {
        expiringList.innerHTML = '<div class="empty-message">No items expiring soon!</div>';
    }

    // Today's meal plan
    const todayMealsDiv = document.getElementById('todayMeals');
    todayMealsDiv.innerHTML = '';
    const today = new Date().getDay(); // 0=Sunday
    if (mealPlan.length) {
        const dayPlan = mealPlan[today % mealPlan.length];
        if (dayPlan && Array.isArray(dayPlan.meals)) {
            dayPlan.meals.forEach(meal => {
                const mealDiv = document.createElement('div');
                mealDiv.className = 'meal-item';
                mealDiv.innerHTML = `
                    <div class="meal-time">${meal.type ? meal.type.charAt(0).toUpperCase() + meal.type.slice(1) : ''}</div>
                    <div class="meal-details">
                        <h4>${meal.name}</h4>
                        <p>${meal.description || ''}</p>
                        <div class="meal-calories">${meal.calories ? meal.calories + ' kcal' : ''}</div>
                    </div>
                `;
                todayMealsDiv.appendChild(mealDiv);
            });
        } else {
            todayMealsDiv.innerHTML = '<div class="empty-message">No meals planned for today.</div>';
        }
    } else {
        todayMealsDiv.innerHTML = '<div class="empty-message">No meal plan found. Generate one in the Meal Planner!</div>';
    }
}

// Handle logout
function handleLogout() {
    // Clear user data
    localStorage.removeItem('userProfile');
    // Redirect to login page (to be implemented)
    alert('Logged out successfully');
}

// Health Assessment Functions
function calculateBMI(weight, height) {
    // Height should be in meters
    return weight / (height * height);
}

function getHealthStatus(bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal weight';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
}

// Meal Planning Functions
function generateMealPlan() {
    // This is a placeholder for the meal planning algorithm
    // In a real implementation, this would consider:
    // - User's dietary restrictions
    // - Available ingredients
    // - Nutritional requirements
    // - Calorie goals
    return [];
}

// Fridge Inventory Functions
function addToFridge(item) {
    fridgeInventory.push(item);
    localStorage.setItem('fridgeInventory', JSON.stringify(fridgeInventory));
    updateDashboard();
}

function removeFromFridge(itemId) {
    fridgeInventory = fridgeInventory.filter(item => item.id !== itemId);
    localStorage.setItem('fridgeInventory', JSON.stringify(fridgeInventory));
    updateDashboard();
}

// Grocery List Functions
function addToGroceryList(item) {
    groceryList.push(item);
    localStorage.setItem('groceryList', JSON.stringify(groceryList));
    updateDashboard();
}

function removeFromGroceryList(itemId) {
    groceryList = groceryList.filter(item => item.id !== itemId);
    localStorage.setItem('groceryList', JSON.stringify(groceryList));
    updateDashboard();
}

// Export functions for use in other modules
window.healthApp = {
    calculateBMI,
    getHealthStatus,
    generateMealPlan,
    addToFridge,
    removeFromFridge,
    addToGroceryList,
    removeFromGroceryList
}; 