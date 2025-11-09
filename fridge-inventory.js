// Fridge inventory data structure
let inventory = [];

document.addEventListener('DOMContentLoaded', () => {
    // Load saved inventory
    loadInventory();
    
    // Set up event listeners
    document.getElementById('addItem').addEventListener('click', showAddItemModal);
    document.getElementById('cancelAdd').addEventListener('click', hideAddItemModal);
    document.getElementById('addItemForm').addEventListener('submit', handleAddItem);
    document.getElementById('categoryFilter').addEventListener('change', filterInventory);
    document.getElementById('expiryFilter').addEventListener('change', filterInventory);
});

function loadInventory() {
    const savedInventory = localStorage.getItem('fridgeInventory');
    if (savedInventory) {
        inventory = JSON.parse(savedInventory);
        displayInventory();
        updateExpiringItems();
        updateHealthRecommendations();
    }
}

function showAddItemModal() {
    document.getElementById('addItemModal').style.display = 'flex';
}

function hideAddItemModal() {
    document.getElementById('addItemModal').style.display = 'none';
    document.getElementById('addItemForm').reset();
}

function handleAddItem(e) {
    e.preventDefault();
    
    const newItem = {
        id: Date.now(),
        name: document.getElementById('itemName').value,
        category: document.getElementById('itemCategory').value,
        quantity: parseInt(document.getElementById('itemQuantity').value),
        expiryDate: document.getElementById('itemExpiry').value,
        notes: document.getElementById('itemNotes').value,
        addedDate: new Date().toISOString()
    };
    
    inventory.push(newItem);
    saveInventory();
    displayInventory();
    updateExpiringItems();
    updateHealthRecommendations();
    hideAddItemModal();
}

function saveInventory() {
    localStorage.setItem('fridgeInventory', JSON.stringify(inventory));
}

function displayInventory() {
    const grid = document.getElementById('inventoryGrid');
    grid.innerHTML = '';
    
    const categoryFilter = document.getElementById('categoryFilter').value;
    const expiryFilter = document.getElementById('expiryFilter').value;
    
    let filteredInventory = inventory;
    
    // Apply category filter
    if (categoryFilter !== 'all') {
        filteredInventory = filteredInventory.filter(item => item.category === categoryFilter);
    }
    
    // Apply expiry filter
    if (expiryFilter !== 'all') {
        const today = new Date();
        filteredInventory = filteredInventory.filter(item => {
            const expiryDate = new Date(item.expiryDate);
            const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
            
            if (expiryFilter === 'expiring') {
                return daysUntilExpiry <= 7 && daysUntilExpiry >= 0;
            } else if (expiryFilter === 'expired') {
                return daysUntilExpiry < 0;
            }
            return true;
        });
    }
    
    // Display items
    filteredInventory.forEach(item => {
        const itemElement = createItemElement(item);
        grid.appendChild(itemElement);
    });
}

function createItemElement(item) {
    const div = document.createElement('div');
    div.className = 'inventory-item';
    
    const expiryDate = new Date(item.expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
    
    let expiryStatus = '';
    if (daysUntilExpiry < 0) {
        expiryStatus = 'expired';
    } else if (daysUntilExpiry <= 7) {
        expiryStatus = 'expiring-soon';
    }

    // Get health recommendations for this item
    const healthData = JSON.parse(localStorage.getItem('healthData')) || {};
    const healthRecommendations = getHealthRecommendations(item, healthData);
    
    div.innerHTML = `
        <div class="item-header">
            <h3>${item.name}</h3>
            <span class="category-tag">${item.category}</span>
        </div>
        <div class="item-details">
            <p>Quantity: ${item.quantity}</p>
            <p class="expiry ${expiryStatus}">
                Expires: ${new Date(item.expiryDate).toLocaleDateString()}
                ${daysUntilExpiry < 0 ? ' (Expired)' : 
                  daysUntilExpiry <= 7 ? ` (${daysUntilExpiry} days left)` : ''}
            </p>
            ${item.notes ? `<p class="notes">${item.notes}</p>` : ''}
            ${healthRecommendations ? `<div class="health-tips">${healthRecommendations}</div>` : ''}
        </div>
        <div class="item-actions">
            <button class="btn btn-small" onclick="editItem(${item.id})">Edit</button>
            <button class="btn btn-small btn-danger" onclick="removeItem(${item.id})">Remove</button>
        </div>
    `;
    
    return div;
}

function getHealthRecommendations(item, healthData) {
    const recommendations = [];
    
    // Check dietary restrictions
    if (healthData.dietary) {
        if (healthData.dietary.includes('vegetarian') && isMeatItem(item)) {
            recommendations.push('⚠️ Contains meat - not suitable for vegetarian diet');
        }
        if (healthData.dietary.includes('vegan') && (isMeatItem(item) || isDairyItem(item))) {
            recommendations.push('⚠️ Contains animal products - not suitable for vegan diet');
        }
        if (healthData.dietary.includes('glutenFree') && isGlutenItem(item)) {
            recommendations.push('⚠️ Contains gluten - not suitable for gluten-free diet');
        }
    }

    // Check health conditions
    if (healthData.conditions) {
        if (healthData.conditions.includes('diabetes') && isHighSugarItem(item)) {
            recommendations.push('⚠️ High in sugar - limit consumption for diabetes management');
        }
        if (healthData.conditions.includes('hypertension') && isHighSodiumItem(item)) {
            recommendations.push('⚠️ High in sodium - limit consumption for blood pressure management');
        }
        if (healthData.conditions.includes('heartDisease') && isHighFatItem(item)) {
            recommendations.push('⚠️ High in saturated fat - limit consumption for heart health');
        }
    }

    // Add positive health benefits
    if (isHealthyItem(item)) {
        recommendations.push('✅ Good source of essential nutrients');
    }

    return recommendations.length > 0 ? 
        `<div class="health-recommendations">${recommendations.join('<br>')}</div>` : '';
}

function isMeatItem(item) {
    const meatKeywords = ['beef', 'chicken', 'pork', 'lamb', 'meat', 'turkey'];
    return meatKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword) || 
        item.category.toLowerCase() === 'meat'
    );
}

function isDairyItem(item) {
    const dairyKeywords = ['milk', 'cheese', 'yogurt', 'cream', 'butter'];
    return dairyKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword) || 
        item.category.toLowerCase() === 'dairy'
    );
}

function isGlutenItem(item) {
    const glutenKeywords = ['wheat', 'barley', 'rye', 'bread', 'pasta', 'cereal'];
    return glutenKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword) || 
        item.category.toLowerCase() === 'pantry'
    );
}

function isHighSugarItem(item) {
    const sugarKeywords = ['sugar', 'honey', 'syrup', 'sweet', 'candy', 'chocolate'];
    return sugarKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword)
    );
}

function isHighSodiumItem(item) {
    const sodiumKeywords = ['salt', 'sodium', 'preserved', 'canned', 'processed'];
    return sodiumKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword)
    );
}

function isHighFatItem(item) {
    const fatKeywords = ['fried', 'fatty', 'cream', 'butter', 'oil'];
    return fatKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword)
    );
}

function isHealthyItem(item) {
    const healthyKeywords = ['vegetable', 'fruit', 'lean', 'whole grain', 'organic'];
    return healthyKeywords.some(keyword => 
        item.name.toLowerCase().includes(keyword)
    );
}

function updateHealthRecommendations() {
    const healthData = JSON.parse(localStorage.getItem('healthData'));
    if (!healthData) return;

    // Update recommendations for all items
    displayInventory();
}

function updateExpiringItems() {
    const expiringList = document.getElementById('expiringList');
    expiringList.innerHTML = '';
    
    const today = new Date();
    const expiringItems = inventory.filter(item => {
        const expiryDate = new Date(item.expiryDate);
        const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        return daysUntilExpiry <= 7 && daysUntilExpiry >= 0;
    });
    
    if (expiringItems.length === 0) {
        expiringList.innerHTML = '<p>No items expiring soon.</p>';
        return;
    }
    
    expiringItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'expiring-item';
        
        const expiryDate = new Date(item.expiryDate);
        const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        div.innerHTML = `
            <div class="expiring-item-content">
                <h4>${item.name}</h4>
                <p>Expires in ${daysUntilExpiry} days</p>
                <p>Quantity: ${item.quantity}</p>
            </div>
            <button class="btn btn-small" onclick="useItem(${item.id})">Use in Meal</button>
        `;
        
        expiringList.appendChild(div);
    });
}

function editItem(itemId) {
    const item = inventory.find(i => i.id === itemId);
    if (!item) return;
    
    // Populate modal with item data
    document.getElementById('itemName').value = item.name;
    document.getElementById('itemCategory').value = item.category;
    document.getElementById('itemQuantity').value = item.quantity;
    document.getElementById('itemExpiry').value = item.expiryDate;
    document.getElementById('itemNotes').value = item.notes;
    
    // Show modal
    showAddItemModal();
    
    // Update form submission handler
    const form = document.getElementById('addItemForm');
    form.onsubmit = (e) => {
        e.preventDefault();
        
        // Update item
        item.name = document.getElementById('itemName').value;
        item.category = document.getElementById('itemCategory').value;
        item.quantity = parseInt(document.getElementById('itemQuantity').value);
        item.expiryDate = document.getElementById('itemExpiry').value;
        item.notes = document.getElementById('itemNotes').value;
        
        saveInventory();
        displayInventory();
        updateExpiringItems();
        updateHealthRecommendations();
        hideAddItemModal();
        
        // Reset form handler
        form.onsubmit = handleAddItem;
    };
}

function removeItem(itemId) {
    if (confirm('Are you sure you want to remove this item?')) {
        inventory = inventory.filter(item => item.id !== itemId);
        saveInventory();
        displayInventory();
        updateExpiringItems();
        updateHealthRecommendations();
    }
}

function useItem(itemId) {
    const item = inventory.find(i => i.id === itemId);
    if (!item) return;
    
    if (item.quantity > 1) {
        item.quantity--;
    } else {
        inventory = inventory.filter(i => i.id !== itemId);
    }
    
    saveInventory();
    displayInventory();
    updateExpiringItems();
    updateHealthRecommendations();
}

function filterInventory() {
    displayInventory();
} 