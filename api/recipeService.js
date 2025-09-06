import { RECIPE_API_ENDPOINT } from '../config.js';

class RecipeService {
    constructor() {
        this.baseURL = RECIPE_API_ENDPOINT;
        this.cache = new Map();
        this.recipes = null;
    }

    async loadRecipes() {
        if (this.recipes) {
            return this.recipes;
        }

        try {
            const response = await fetch('./recipes.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.recipes = await response.json();
            return this.recipes;
        } catch (error) {
            console.error('Error loading recipes:', error);
            throw error;
        }
    }

    async fetchRecipeById(id) {
        const numericId = Number(id);
        
        if (this.cache.has(numericId)) {
            return this.cache.get(numericId);
        }

        try {
            const recipes = await this.loadRecipes();
            const recipe = recipes.find(r => r.id === numericId);
            
            if (!recipe) {
                throw new Error(`Recipe with id ${id} not found`);
            }

            const enrichedRecipe = await this.enrichRecipeData(recipe);
            this.cache.set(numericId, enrichedRecipe);
            return enrichedRecipe;
        } catch (error) {
            console.error(`Error fetching recipe ${id}:`, error);
            throw error;
        }
    }

    async enrichRecipeData(recipe) {
        return {
            ...recipe,
            nutritionalInfo: this.calculateNutrition(recipe),
            estimatedCost: this.estimateCost(recipe),
            tags: this.generateTags(recipe),
            relatedRecipes: await this.findRelatedRecipes(recipe.id)
        };
    }

    calculateNutrition(recipe) {
        const baseCalories = {
            'easy': 350,
            'medium': 450,
            'hard': 550
        };

        const calories = baseCalories[recipe.difficulty] || 400;
        
        return {
            calories: Math.round(calories + (recipe.ingredients.length * 15)),
            protein: Math.round(calories * 0.15 / 4) + 'g',
            carbs: Math.round(calories * 0.55 / 4) + 'g',
            fat: Math.round(calories * 0.30 / 9) + 'g',
            servingSize: `1/${recipe.servings} of recipe`
        };
    }

    estimateCost(recipe) {
        const baseCost = recipe.ingredients.length * 2.5;
        const difficultyMultiplier = {
            'easy': 1.0,
            'medium': 1.3,
            'hard': 1.6
        };
        
        const totalCost = baseCost * (difficultyMultiplier[recipe.difficulty] || 1.0);
        return {
            total: `$${totalCost.toFixed(2)}`,
            perServing: `$${(totalCost / recipe.servings).toFixed(2)}`
        };
    }

    generateTags(recipe) {
        const tags = [];
        
        if (recipe.cookTime && parseInt(recipe.cookTime) <= 30) {
            tags.push('Quick & Easy');
        }
        
        if (recipe.difficulty === 'easy') {
            tags.push('Beginner Friendly');
        }
        
        if (recipe.servings >= 6) {
            tags.push('Family Size');
        }
        
        if (recipe.name.toLowerCase().includes('chicken')) {
            tags.push('Protein Rich');
        }
        
        if (recipe.name.toLowerCase().includes('pasta') || recipe.name.toLowerCase().includes('spaghetti')) {
            tags.push('Comfort Food');
        }
        
        if (recipe.name.toLowerCase().includes('thai') || recipe.name.toLowerCase().includes('curry')) {
            tags.push('International');
        }
        
        if (recipe.name.toLowerCase().includes('cookie') || recipe.name.toLowerCase().includes('chocolate')) {
            tags.push('Dessert');
        }
        
        return tags;
    }

    async findRelatedRecipes(currentId, limit = 2) {
        try {
            const recipes = await this.loadRecipes();
            const otherRecipes = recipes.filter(r => r.id !== currentId);
            
            return otherRecipes
                .sort(() => 0.5 - Math.random())
                .slice(0, limit)
                .map(recipe => ({
                    id: recipe.id,
                    name: recipe.name,
                    image: recipe.image,
                    cookTime: recipe.cookTime,
                    difficulty: recipe.difficulty
                }));
        } catch (error) {
            console.error('Error finding related recipes:', error);
            return [];
        }
    }

    async fetchAllRecipes() {
        try {
            const recipes = await this.loadRecipes();
            return recipes.map(recipe => ({
                ...recipe,
                summary: recipe.description.substring(0, 100) + '...'
            }));
        } catch (error) {
            console.error('Error fetching all recipes:', error);
            throw error;
        }
    }

    async searchRecipes(query, filters = {}) {
        try {
            const recipes = await this.loadRecipes();
            let filtered = recipes;

            if (query) {
                const searchTerm = query.toLowerCase();
                filtered = filtered.filter(recipe => 
                    recipe.name.toLowerCase().includes(searchTerm) ||
                    recipe.description.toLowerCase().includes(searchTerm) ||
                    recipe.ingredients.some(ingredient => 
                        ingredient.toLowerCase().includes(searchTerm)
                    )
                );
            }

            if (filters.difficulty) {
                filtered = filtered.filter(recipe => recipe.difficulty === filters.difficulty);
            }

            if (filters.maxCookTime) {
                filtered = filtered.filter(recipe => {
                    const cookTime = parseInt(recipe.cookTime);
                    return cookTime <= filters.maxCookTime;
                });
            }

            if (filters.minServings) {
                filtered = filtered.filter(recipe => recipe.servings >= filters.minServings);
            }

            return filtered;
        } catch (error) {
            console.error('Error searching recipes:', error);
            throw error;
        }
    }

    clearCache() {
        this.cache.clear();
    }

    getCacheSize() {
        return this.cache.size;
    }
}

const recipeServiceInstance = new RecipeService();

export async function fetchRecipeById(id) {
    return await recipeServiceInstance.fetchRecipeById(id);
}

export async function fetchAllRecipes() {
    return await recipeServiceInstance.fetchAllRecipes();
}

export async function searchRecipes(query, filters = {}) {
    return await recipeServiceInstance.searchRecipes(query, filters);
}

export function clearRecipeCache() {
    recipeServiceInstance.clearCache();
}

export { RecipeService };