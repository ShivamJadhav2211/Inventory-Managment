document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('healthForm');
    const resultsSection = document.getElementById('resultsSection');
    const summaryResults = document.getElementById('summaryResults');
    const recommendationsDiv = document.getElementById('recommendations');

    // Load saved profile if exists
    const saved = JSON.parse(localStorage.getItem('userHealthProfile') || '{}');
    if (Object.keys(saved).length) {
        document.getElementById('age').value = saved.age || '';
        document.getElementById('gender').value = saved.gender || 'male';
        document.getElementById('height').value = saved.height || '';
        document.getElementById('weight').value = saved.weight || '';
        document.getElementById('activity').value = saved.activity || 'sedentary';
        document.getElementById('goal').value = saved.goal || 'maintain';
        document.getElementById('diet').value = saved.diet || 'none';
        // Allergies
        if (saved.allergies) {
            document.querySelectorAll('input[name="allergy"]').forEach(cb => {
                cb.checked = saved.allergies.includes(cb.value);
            });
        }
        // Conditions
        if (saved.conditions) {
            document.querySelectorAll('input[name="condition"]').forEach(cb => {
                cb.checked = saved.conditions.includes(cb.value);
            });
        }
    }

    // On form submit
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        // Gather data
        const age = parseInt(document.getElementById('age').value);
        const gender = document.getElementById('gender').value;
        const height = parseFloat(document.getElementById('height').value);
        const weight = parseFloat(document.getElementById('weight').value);
        const activity = document.getElementById('activity').value;
        const goal = document.getElementById('goal').value;
        const diet = document.getElementById('diet').value;
        const allergies = Array.from(document.querySelectorAll('input[name="allergy"]:checked')).map(cb => cb.value);
        const conditions = Array.from(document.querySelectorAll('input[name="condition"]:checked')).map(cb => cb.value);

        // Calculations
        const bmi = +(weight / Math.pow(height / 100, 2)).toFixed(1);
        const bmiCategory = getBMICategory(bmi);
        const bmr = getBMR(gender, weight, height, age);
        const calories = getCalories(bmr, activity, goal);
        const macros = getMacros(calories, goal);

        // Save profile
        const profile = { age, gender, height, weight, activity, goal, diet, allergies, conditions, bmi, bmr, calories, macros };
        localStorage.setItem('userHealthProfile', JSON.stringify(profile));

        // Show results
        summaryResults.innerHTML = `
            <div><b>BMI:</b> ${bmi} <span class="bmi-category">${bmiCategory}</span></div>
            <div><b>BMR:</b> ${bmr} kcal/day</div>
            <div><b>Daily Calories:</b> ${calories} kcal</div>
            <div><b>Macros:</b> Protein: ${macros.protein}g, Carbs: ${macros.carbs}g, Fat: ${macros.fat}g</div>
            <div><b>Diet:</b> ${diet.replace(/\b\w/g, l => l.toUpperCase()) || 'None'}</div>
            <div><b>Allergies:</b> ${allergies.length ? allergies.join(', ') : 'None'}</div>
            <div><b>Health Conditions:</b> ${conditions.length ? conditions.join(', ') : 'None'}</div>
        `;
        recommendationsDiv.innerHTML = getRecommendations(profile, bmiCategory);
        resultsSection.style.display = '';
    });
});

function getBMICategory(bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
}

function getBMR(gender, weight, height, age) {
    // Mifflin-St Jeor Equation
    if (gender === 'male') return Math.round(10 * weight + 6.25 * height - 5 * age + 5);
    if (gender === 'female') return Math.round(10 * weight + 6.25 * height - 5 * age - 161);
    return Math.round(10 * weight + 6.25 * height - 5 * age);
}

function getCalories(bmr, activity, goal) {
    const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        very: 1.725,
        extra: 1.9
    };
    let calories = bmr * (activityMultipliers[activity] || 1.2);
    if (goal === 'lose') calories -= 400;
    if (goal === 'gain') calories += 300;
    return Math.round(calories);
}

function getMacros(calories, goal) {
    // Standard: 20% protein, 50% carbs, 30% fat
    let proteinPct = 0.20, carbPct = 0.50, fatPct = 0.30;
    if (goal === 'gain') proteinPct = 0.25;
    if (goal === 'lose') fatPct = 0.25;
    const protein = Math.round((calories * proteinPct) / 4);
    const carbs = Math.round((calories * carbPct) / 4);
    const fat = Math.round((calories * fatPct) / 9);
    return { protein, carbs, fat };
}

function getRecommendations(profile, bmiCategory) {
    const recs = [];
    // BMI
    if (bmiCategory === 'Underweight') recs.push('Consider increasing your caloric intake with nutrient-dense foods.');
    if (bmiCategory === 'Overweight' || bmiCategory === 'Obese') recs.push('Consider reducing caloric intake and increasing physical activity.');
    // Goal
    if (profile.goal === 'gain') recs.push('Focus on strength training and higher protein intake.');
    if (profile.goal === 'lose') recs.push('Aim for a moderate calorie deficit and regular exercise.');
    // Diet
    if (profile.diet === 'vegetarian' || profile.diet === 'vegan') recs.push('Ensure adequate protein and B12 intake.');
    if (profile.diet === 'keto') recs.push('Monitor carb intake and focus on healthy fats.');
    // Allergies
    if (profile.allergies && profile.allergies.length) recs.push('Avoid foods containing: ' + profile.allergies.join(', '));
    // Conditions
    if (profile.conditions && profile.conditions.includes('diabetes')) recs.push('Monitor carbohydrate intake and choose low glycemic foods.');
    if (profile.conditions && profile.conditions.includes('hypertension')) recs.push('Limit sodium intake and increase potassium-rich foods.');
    if (profile.conditions && profile.conditions.includes('heart')) recs.push('Focus on heart-healthy fats and fiber-rich foods.');
    if (profile.conditions && profile.conditions.includes('celiac')) recs.push('Strictly avoid gluten-containing foods.');
    if (profile.conditions && profile.conditions.includes('thyroid')) recs.push('Ensure adequate iodine and selenium intake.');
    if (profile.conditions && profile.conditions.includes('cholesterol')) recs.push('Limit saturated fat and increase soluble fiber.');
    // General
    recs.push('Stay hydrated and aim for a balanced, colorful plate at each meal.');
    return '<ul>' + recs.map(r => `<li>${r}</li>`).join('') + '</ul>';
} 