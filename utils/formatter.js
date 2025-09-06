export class IngredientFormatter {
    constructor() {
        this.measurementUnits = {
            'cup': '🥤',
            'cups': '🥤',
            'tsp': '🥄',
            'teaspoon': '🥄',
            'teaspoons': '🥄',
            'tbsp': '🥄',
            'tablespoon': '🥄',
            'tablespoons': '🥄',
            'oz': '⚖️',
            'pound': '⚖️',
            'pounds': '⚖️',
            'lb': '⚖️',
            'lbs': '⚖️',
            'g': '⚖️',
            'gram': '⚖️',
            'grams': '⚖️',
            'kg': '⚖️',
            'clove': '🧄',
            'cloves': '🧄'
        };

        this.ingredientIcons = {
            'chicken': '🐔',
            'beef': '🥩',
            'pork': '🥓',
            'fish': '🐟',
            'shrimp': '🦐',
            'egg': '🥚',
            'eggs': '🥚',
            'milk': '🥛',
            'cheese': '🧀',
            'butter': '🧈',
            'oil': '🫒',
            'olive': '🫒',
            'tomato': '🍅',
            'tomatoes': '🍅',
            'onion': '🧅',
            'onions': '🧅',
            'garlic': '🧄',
            'pepper': '🌶️',
            'peppers': '🌶️',
            'carrot': '🥕',
            'carrots': '🥕',
            'potato': '🥔',
            'potatoes': '🥔',
            'rice': '🍚',
            'pasta': '🍝',
            'spaghetti': '🍝',
            'bread': '🍞',
            'flour': '🌾',
            'sugar': '🍯',
            'salt': '🧂',
            'lemon': '🍋',
            'lime': '🍋',
            'apple': '🍎',
            'banana': '🍌',
            'coconut': '🥥',
            'basil': '🌿',
            'parsley': '🌿',
            'cilantro': '🌿',
            'herb': '🌿',
            'herbs': '🌿'
        };
    }

    getIngredientIcon(ingredient) {
        const lowerIngredient = ingredient.toLowerCase();
        
        for (const [key, icon] of Object.entries(this.ingredientIcons)) {
            if (lowerIngredient.includes(key)) {
                return icon;
            }
        }
        
        return '🥄';
    }

    getMeasurementIcon(ingredient) {
        const lowerIngredient = ingredient.toLowerCase();
        
        for (const [unit, icon] of Object.entries(this.measurementUnits)) {
            if (lowerIngredient.includes(unit)) {
                return icon;
            }
        }
        
        return this.getIngredientIcon(ingredient);
    }

    formatSingleIngredient(ingredient, options = {}) {
        if (!ingredient || typeof ingredient !== 'string') {
            return '';
        }

        const {
            showIcons = true,
            showMeasurements = true,
            highlightAmount = false,
            capitalizeFirst = true
        } = options;

        let formatted = ingredient.trim();
        
        if (capitalizeFirst) {
            formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
        }

        if (highlightAmount) {
            formatted = formatted.replace(/^(\d+\/?\d*\s*\w+\s*)/, '<strong>$1</strong>');
        }

        if (showIcons) {
            const icon = showMeasurements ? 
                this.getMeasurementIcon(ingredient) : 
                this.getIngredientIcon(ingredient);
            formatted = `${icon} ${formatted}`;
        }

        return formatted;
    }

    parseIngredientAmount(ingredient) {
        const amountRegex = /^(\d+(?:\/\d+)?(?:\.\d+)?)\s*(\w+)?\s+(.+)$/;
        const match = ingredient.match(amountRegex);
        
        if (match) {
            return {
                amount: match[1],
                unit: match[2] || '',
                name: match[3],
                formatted: `${match[1]}${match[2] ? ' ' + match[2] : ''} ${match[3]}`
            };
        }
        
        return {
            amount: '',
            unit: '',
            name: ingredient,
            formatted: ingredient
        };
    }

    convertToShoppingList(ingredients, options = {}) {
        const { groupByCategory = false, combineAmounts = false } = options;
        
        if (!Array.isArray(ingredients)) {
            return [];
        }

        const parsed = ingredients.map(ingredient => {
            const info = this.parseIngredientAmount(ingredient);
            return {
                ...info,
                original: ingredient,
                category: this.categorizeIngredient(info.name)
            };
        });

        if (combineAmounts) {
            return this.combineIngredients(parsed);
        }

        if (groupByCategory) {
            return this.groupIngredientsByCategory(parsed);
        }

        return parsed;
    }

    categorizeIngredient(ingredient) {
        const categories = {
            'Produce': ['tomato', 'onion', 'garlic', 'pepper', 'carrot', 'potato', 'basil', 'parsley', 'cilantro', 'herb', 'lemon', 'lime', 'apple', 'banana'],
            'Meat & Seafood': ['chicken', 'beef', 'pork', 'fish', 'shrimp', 'pancetta', 'guanciale'],
            'Dairy': ['milk', 'cheese', 'butter', 'egg', 'cream', 'pecorino', 'parmesan'],
            'Pantry': ['flour', 'sugar', 'salt', 'pepper', 'oil', 'rice', 'pasta', 'spaghetti', 'bread'],
            'Canned/Jarred': ['coconut milk', 'curry paste', 'fish sauce', 'chocolate chips'],
            'Spices & Seasonings': ['curry', 'chili', 'vanilla', 'baking soda']
        };

        const lowerIngredient = ingredient.toLowerCase();
        
        for (const [category, items] of Object.entries(categories)) {
            if (items.some(item => lowerIngredient.includes(item))) {
                return category;
            }
        }
        
        return 'Other';
    }

    groupIngredientsByCategory(ingredients) {
        const grouped = {};
        
        ingredients.forEach(ingredient => {
            const category = ingredient.category;
            if (!grouped[category]) {
                grouped[category] = [];
            }
            grouped[category].push(ingredient);
        });

        return grouped;
    }

    combineIngredients(ingredients) {
        const combined = new Map();
        
        ingredients.forEach(ingredient => {
            const key = ingredient.name.toLowerCase();
            if (combined.has(key)) {
                const existing = combined.get(key);
                if (existing.unit === ingredient.unit) {
                    const combinedAmount = parseFloat(existing.amount) + parseFloat(ingredient.amount);
                    existing.amount = combinedAmount.toString();
                    existing.formatted = `${combinedAmount}${existing.unit ? ' ' + existing.unit : ''} ${existing.name}`;
                }
            } else {
                combined.set(key, { ...ingredient });
            }
        });
        
        return Array.from(combined.values());
    }
}

const formatterInstance = new IngredientFormatter();

export function formatIngredientList(ingredients, options = {}) {
    if (!Array.isArray(ingredients)) {
        return '<ul><li>No ingredients available</li></ul>';
    }

    const {
        format = 'html',
        showIcons = true,
        highlightAmounts = false,
        groupByCategory = false
    } = options;

    if (format === 'shopping-list') {
        const shoppingList = formatterInstance.convertToShoppingList(ingredients, { 
            groupByCategory, 
            combineAmounts: true 
        });
        
        if (groupByCategory && typeof shoppingList === 'object') {
            let html = '';
            Object.entries(shoppingList).forEach(([category, items]) => {
                html += `<div class="ingredient-category">`;
                html += `<h4>${category}</h4>`;
                html += `<ul>`;
                items.forEach(item => {
                    const formatted = formatterInstance.formatSingleIngredient(
                        item.formatted, 
                        { showIcons, highlightAmount: highlightAmounts }
                    );
                    html += `<li>${formatted}</li>`;
                });
                html += `</ul></div>`;
            });
            return html;
        }
    }

    if (format === 'text') {
        return ingredients.map((ingredient, index) => 
            `${index + 1}. ${formatterInstance.formatSingleIngredient(ingredient, { 
                showIcons: false, 
                highlightAmount: highlightAmounts 
            })}`
        ).join('\n');
    }

    const listItems = ingredients.map(ingredient => {
        const formatted = formatterInstance.formatSingleIngredient(ingredient, {
            showIcons,
            highlightAmount: highlightAmounts
        });
        return `<li>${formatted}</li>`;
    }).join('');

    return `<ul>${listItems}</ul>`;
}

export function formatServingSize(servings, currentServings = null) {
    if (currentServings && currentServings !== servings) {
        const ratio = currentServings / servings;
        return `${currentServings} servings (${ratio.toFixed(1)}x original)`;
    }
    return `${servings} serving${servings !== 1 ? 's' : ''}`;
}

export function formatCookTime(cookTime) {
    if (!cookTime) return 'Time not specified';
    
    const timeRegex = /(\d+)\s*(minute|min|hour|hr|h)s?/gi;
    return cookTime.replace(timeRegex, (match, number, unit) => {
        const normalizedUnit = unit.toLowerCase().startsWith('h') ? 'hour' : 'minute';
        const plural = number > 1 ? 's' : '';
        return `${number} ${normalizedUnit}${plural}`;
    });
}

export function formatDifficulty(difficulty) {
    const difficultyConfig = {
        'easy': { label: 'Easy', emoji: '👶', color: '#28a745' },
        'medium': { label: 'Medium', emoji: '👨‍🍳', color: '#ffc107' },
        'hard': { label: 'Hard', emoji: '👨‍💼', color: '#dc3545' }
    };
    
    const config = difficultyConfig[difficulty?.toLowerCase()] || difficultyConfig.medium;
    return {
        text: `${config.emoji} ${config.label}`,
        html: `<span class="difficulty ${difficulty}" style="color: ${config.color}">${config.emoji} ${config.label}</span>`,
        emoji: config.emoji,
        label: config.label,
        color: config.color
    };
}

export { IngredientFormatter };