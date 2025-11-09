// Sample meal database (in a real application, this would come from an API)
const mealDatabase = {
    breakfast: [
        {
            name: 'Greek Yogurt with Berries',
            calories: 350,
            protein: 20,
            carbs: 30,
            fat: 15,
            ingredients: ['Greek yogurt', 'Mixed berries', 'Honey', 'Almonds'],
            dietary: ['vegetarian', 'glutenFree'],
            healthBenefits: ['High protein', 'Rich in antioxidants']
        },
        {
            name: 'Avocado Toast',
            calories: 400,
            protein: 12,
            carbs: 45,
            fat: 22,
            ingredients: ['Whole grain bread', 'Avocado', 'Eggs', 'Salt', 'Pepper'],
            dietary: ['vegetarian'],
            healthBenefits: ['Healthy fats', 'Fiber-rich']
        }
    ],
    lunch: [
        {
            name: 'Quinoa Bowl',
            calories: 550,
            protein: 25,
            carbs: 65,
            fat: 20,
            ingredients: ['Quinoa', 'Chickpeas', 'Vegetables', 'Olive oil', 'Lemon'],
            dietary: ['vegan', 'glutenFree'],
            healthBenefits: ['Complete protein', 'High fiber']
        },
        {
            name: 'Grilled Chicken Salad',
            calories: 450,
            protein: 35,
            carbs: 25,
            fat: 18,
            ingredients: ['Chicken breast', 'Mixed greens', 'Cherry tomatoes', 'Cucumber', 'Balsamic vinaigrette'],
            dietary: ['glutenFree'],
            healthBenefits: ['High protein', 'Low carb']
        }
    ],
    dinner: [
        {
            name: 'Salmon with Roasted Vegetables',
            calories: 600,
            protein: 40,
            carbs: 35,
            fat: 30,
            ingredients: ['Salmon fillet', 'Sweet potatoes', 'Broccoli', 'Olive oil', 'Herbs'],
            dietary: ['glutenFree'],
            healthBenefits: ['Omega-3 fatty acids', 'High protein']
        },
        {
            name: 'Vegetable Stir Fry',
            calories: 500,
            protein: 15,
            carbs: 60,
            fat: 20,
            ingredients: ['Tofu', 'Mixed vegetables', 'Brown rice', 'Soy sauce', 'Ginger'],
            dietary: ['vegan', 'vegetarian'],
            healthBenefits: ['Plant-based protein', 'High fiber']
        }
    ],
    snacks: [
        {
            name: 'Apple with Almond Butter',
            calories: 250,
            protein: 8,
            carbs: 30,
            fat: 12,
            ingredients: ['Apple', 'Almond butter'],
            dietary: ['vegan', 'vegetarian', 'glutenFree'],
            healthBenefits: ['Fiber-rich', 'Healthy fats']
        },
        {
            name: 'Greek Yogurt with Honey',
            calories: 200,
            protein: 15,
            carbs: 20,
            fat: 8,
            ingredients: ['Greek yogurt', 'Honey'],
            dietary: ['vegetarian', 'glutenFree'],
            healthBenefits: ['High protein', 'Probiotics']
        }
    ]
};

const OPENROUTER_API_KEY = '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';
let isAIActive = false;
let aiHealthInterval = null;

async function checkAIHealth() {
    try {
        const res = await fetch('https://openrouter.ai/api/v1/models', {
            headers: { 'Authorization': `Bearer ${OPENROUTER_API_KEY}` }
        });
        isAIActive = res.ok;
    } catch {
        isAIActive = false;
    }
    updateAIStatusUI();
    return isAIActive;
}

function updateAIStatusUI() {
    const generateBtn = document.getElementById('generatePlan');
    let aiStatus = document.getElementById('aiStatus');
    if (!aiStatus) {
        aiStatus = document.createElement('div');
        aiStatus.id = 'aiStatus';
        aiStatus.style.margin = '12px 0';
        aiStatus.style.fontWeight = 'bold';
        generateBtn.parentNode.insertBefore(aiStatus, generateBtn.nextSibling);
    }
    if (isAIActive) {
        aiStatus.textContent = 'AI is online and ready!';
        aiStatus.style.color = '#4CAF50';
        generateBtn.disabled = false;
    } else {
        aiStatus.textContent = 'AI is currently offline. Using local meal generator...';
        aiStatus.style.color = '#FF6B6B';
        generateBtn.disabled = false; // Allow local generation
    }
}

function startAIHealthMonitor() {
    if (aiHealthInterval) clearInterval(aiHealthInterval);
    aiHealthInterval = setInterval(async () => {
        const wasActive = isAIActive;
        await checkAIHealth();
        if (!wasActive && isAIActive) {
            alert('AI is back online! You can generate AI-powered meal plans again.');
        }
    }, 30000);
}

async function fetchWeeklyMealPlan(userProfile) {
    if (!userProfile || !userProfile.calories) {
        throw new Error('Please complete your health assessment first!');
    }

    const prompt = `Create a 7-day meal plan for a user with the following profile. Each day should have breakfast, lunch, dinner, and a snack. Meals must match the user's calorie needs, macros, dietary preferences, allergies, and health conditions. Respond in JSON with an array of 7 days, each with a 'day' (date string), and a 'meals' array (each meal: name, type, calories, protein, carbs, fat, ingredients, description). User profile: ${JSON.stringify(userProfile)}`;
    
    try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'openai/gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: "You are a nutritionist AI that creates healthy, realistic, and diverse meal plans for a week based on user health data. Only respond with valid JSON." },
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        
        try {
            const match = data.choices[0].message.content.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
            return JSON.parse(match ? match[0] : data.choices[0].message.content);
        } catch {
            throw new Error('Invalid AI response format');
        }
    } catch (error) {
        console.error('AI meal plan generation failed:', error);
        throw error;
    }
}

function generateLocalMealPlan(userProfile) {
    if (!userProfile || !userProfile.calories) {
        throw new Error('Please complete your health assessment first!');
    }

    const plan = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        
        plan.push({
            day: dateStr,
            meals: [
                selectMeal('breakfast', userProfile),
                selectMeal('lunch', userProfile),
                selectMeal('dinner', userProfile),
                selectMeal('snacks', userProfile)
            ]
        });
    }
    return plan;
}

function selectMeal(mealType, userProfile) {
    let availableMeals = mealDatabase[mealType];
    
    // Filter meals based on dietary restrictions
    if (userProfile.dietary) {
        availableMeals = availableMeals.filter(meal => 
            userProfile.dietary.every(diet => meal.dietary.includes(diet))
        );
    }

    // Filter meals based on health conditions
    if (userProfile.conditions) {
        availableMeals = availableMeals.filter(meal => 
            !userProfile.conditions.some(condition => 
                meal.ingredients.some(ingredient => 
                    isIngredientRestricted(ingredient, condition)
                )
            )
        );
    }

    // Randomly select a meal from available options
    const selectedMeal = availableMeals[Math.floor(Math.random() * availableMeals.length)];
    return {
        type: mealType,
        name: selectedMeal.name,
        calories: selectedMeal.calories,
        protein: selectedMeal.protein,
        carbs: selectedMeal.carbs,
        fat: selectedMeal.fat,
        ingredients: selectedMeal.ingredients,
        description: `A healthy ${mealType} option with ${selectedMeal.healthBenefits.join(', ')}`
    };
}

function isIngredientRestricted(ingredient, condition) {
    const restrictions = {
        diabetes: ['sugar', 'honey', 'syrup'],
        hypertension: ['salt', 'sodium'],
        celiac: ['wheat', 'barley', 'rye'],
        lactose: ['milk', 'cheese', 'yogurt']
    };
    
    return restrictions[condition]?.some(item => 
        ingredient.toLowerCase().includes(item)
    ) || false;
}

function renderMealPlan(plan) {
    const mealPlanWeekDiv = document.querySelector('.meal-plan-week');
    mealPlanWeekDiv.innerHTML = '';
    
    if (!Array.isArray(plan) || plan.length === 0) {
        mealPlanWeekDiv.innerHTML = '<div class="card">No meal plan available. Please generate one!</div>';
        return;
    }

    plan.forEach((day) => {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'meal-day';
        const dayName = new Date(day.day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
        
        dayDiv.innerHTML = `
            <h3>${dayName}</h3>
            <div class="meal-slots">
                ${day.meals.map(meal => `
                    <div class="meal-slot">
                        <h4>${meal.type.charAt(0).toUpperCase() + meal.type.slice(1)}: ${meal.name}</h4>
                        <p>${meal.description || ''}</p>
                        <div class="meal-macros">
                            <span>Calories: ${meal.calories}</span>
                            <span>Protein: ${meal.protein}g</span>
                            <span>Carbs: ${meal.carbs}g</span>
                            <span>Fat: ${meal.fat}g</span>
                        </div>
                        <div class="meal-ingredients">
                            <strong>Ingredients:</strong> ${meal.ingredients.join(', ')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        mealPlanWeekDiv.appendChild(dayDiv);
    });
}

function displayMealSuggestions() {
    const userProfile = JSON.parse(localStorage.getItem('userHealthProfile') || '{}');
    const suggestionsContainer = document.getElementById('mealSuggestions');
    suggestionsContainer.innerHTML = '';

    if (!userProfile || !userProfile.calories) {
        suggestionsContainer.innerHTML = '<div class="card">Complete your health assessment to see personalized meal suggestions!</div>';
        return;
    }

    // Get all meals that match user's dietary restrictions
    const allMeals = Object.values(mealDatabase).flat();
    const suitableMeals = allMeals.filter(meal => 
        userProfile.dietary?.every(diet => meal.dietary.includes(diet))
    );

    // Display top 6 suggestions
    suitableMeals.slice(0, 6).forEach(meal => {
        const mealElement = document.createElement('div');
        mealElement.className = 'meal-card';
        mealElement.innerHTML = `
            <h3>${meal.name}</h3>
            <p>${meal.calories} calories</p>
            <p>Protein: ${meal.protein}g | Carbs: ${meal.carbs}g | Fat: ${meal.fat}g</p>
            <div class="meal-tags">
                ${meal.dietary.map(diet => `<span class="tag">${diet}</span>`).join('')}
            </div>
            <div class="meal-benefits">
                ${meal.healthBenefits.map(benefit => `<span class="benefit">${benefit}</span>`).join('')}
            </div>
        `;
        suggestionsContainer.appendChild(mealElement);
    });
}

function saveMealPlan(plan) {
    try {
        localStorage.setItem('mealPlan', JSON.stringify(plan));
        const saveBtn = document.getElementById('savePlan');
        const originalText = saveBtn.textContent;
        saveBtn.textContent = 'Saved!';
        setTimeout(() => {
            saveBtn.textContent = originalText;
        }, 2000);
    } catch (error) {
        console.error('Failed to save meal plan:', error);
        alert('Failed to save meal plan. Please try again.');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // AI health check on load
    checkAIHealth();
    startAIHealthMonitor();

    // Set up event listeners
    const generateBtn = document.getElementById('generatePlan');
    const saveBtn = document.getElementById('savePlan');
    const mealPlanWeekDiv = document.querySelector('.meal-plan-week');

    generateBtn.addEventListener('click', async () => {
        generateBtn.disabled = true;
        generateBtn.textContent = 'Generating...';
        mealPlanWeekDiv.innerHTML = '<div class="card">Preparing your personalized meal plan...</div>';

        try {
            const userProfile = JSON.parse(localStorage.getItem('userHealthProfile') || '{}');
            let plan;

            if (isAIActive) {
                plan = await fetchWeeklyMealPlan(userProfile);
            } else {
                plan = generateLocalMealPlan(userProfile);
            }

            saveMealPlan(plan);
            renderMealPlan(plan);
        } catch (err) {
            mealPlanWeekDiv.innerHTML = `
                <div class="card error">
                    <p>${err.message}</p>
                    <button class='btn' id='retryAI'>Retry</button>
                </div>`;
            document.getElementById('retryAI').onclick = () => generateBtn.click();
        }

        generateBtn.disabled = false;
        generateBtn.textContent = 'Generate New Meal Plan';
    });

    saveBtn.addEventListener('click', () => {
        const plan = JSON.parse(localStorage.getItem('mealPlan') || 'null');
        if (plan) {
            saveMealPlan(plan);
        } else {
            alert('No meal plan to save. Please generate one first!');
        }
    });

    // Load saved plan if exists
    const savedPlan = JSON.parse(localStorage.getItem('mealPlan') || 'null');
    if (savedPlan) {
        renderMealPlan(savedPlan);
    }

    // Display meal suggestions
    displayMealSuggestions();
}); 