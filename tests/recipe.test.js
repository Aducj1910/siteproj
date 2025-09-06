import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { JSDOM } from 'jsdom';
import fs from 'fs/promises';
import path from 'path';

import { fetchRecipeById, RecipeService } from '../api/recipeService.js';
import { formatIngredientList, IngredientFormatter } from '../utils/formatter.js';
import { RecipeCardComponent } from '../components/RecipeCard.js';
import { initializeRecipeManager } from '../app.js';
import { RECIPE_API_ENDPOINT } from '../config.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.localStorage = {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn()
};
global.fetch = jest.fn();

const mockRecipes = [
    {
        id: 1,
        name: "Test Spaghetti Carbonara",
        description: "A delicious pasta dish",
        image: "https://example.com/carbonara.jpg",
        cookTime: "20 minutes",
        servings: 4,
        difficulty: "medium",
        ingredients: [
            "400g spaghetti",
            "200g pancetta",
            "4 large eggs",
            "100g Pecorino Romano cheese"
        ],
        instructions: [
            "Cook pasta according to package directions",
            "Cook pancetta until crispy",
            "Mix eggs and cheese",
            "Combine all ingredients"
        ]
    },
    {
        id: 2,
        name: "Test Thai Green Curry",
        description: "Spicy and aromatic curry",
        image: "https://example.com/curry.jpg",
        cookTime: "35 minutes",
        servings: 6,
        difficulty: "hard",
        ingredients: [
            "2 lbs chicken thighs",
            "2 cans coconut milk",
            "3 tbsp green curry paste",
            "2 tbsp fish sauce"
        ],
        instructions: [
            "Heat coconut milk",
            "Add curry paste",
            "Cook chicken",
            "Simmer until tender"
        ]
    }
];

describe('Recipe Manager Tests', () => {
    describe('Configuration Tests', () => {
        it('should have correct API endpoint', () => {
            expect(RECIPE_API_ENDPOINT).toBe('https://api.quickrecipe.local/v1');
        });

        it('should have valid configuration structure', () => {
            expect(typeof RECIPE_API_ENDPOINT).toBe('string');
            expect(RECIPE_API_ENDPOINT).toMatch(/^https?:\/\/.+/);
        });
    });

    describe('Recipe Service Tests', () => {
        let recipeService;

        beforeEach(() => {
            recipeService = new RecipeService();
            fetch.mockClear();
            localStorage.getItem.mockClear();
            localStorage.setItem.mockClear();
        });

        afterEach(() => {
            jest.resetAllMocks();
        });

        it('should fetch recipe by ID successfully', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockRecipes
            });

            const recipe = await fetchRecipeById(1);
            
            expect(recipe).toBeDefined();
            expect(recipe.id).toBe(1);
            expect(recipe.name).toBe("Test Spaghetti Carbonara");
            expect(recipe.nutritionalInfo).toBeDefined();
            expect(recipe.estimatedCost).toBeDefined();
        });

        it('should throw error when recipe not found', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockRecipes
            });

            await expect(fetchRecipeById(999)).rejects.toThrow('Recipe with id 999 not found');
        });

        it('should handle network errors gracefully', async () => {
            fetch.mockRejectedValueOnce(new Error('Network error'));

            await expect(fetchRecipeById(1)).rejects.toThrow('Network error');
        });

        it('should cache recipes after first fetch', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockRecipes
            });

            const recipe1 = await fetchRecipeById(1);
            const recipe2 = await fetchRecipeById(1);

            expect(fetch).toHaveBeenCalledTimes(1);
            expect(recipe1).toEqual(recipe2);
        });

        it('should calculate nutritional information', () => {
            const nutrition = recipeService.calculateNutrition(mockRecipes[0]);
            
            expect(nutrition).toHaveProperty('calories');
            expect(nutrition).toHaveProperty('protein');
            expect(nutrition).toHaveProperty('carbs');
            expect(nutrition).toHaveProperty('fat');
            expect(typeof nutrition.calories).toBe('number');
            expect(nutrition.protein).toMatch(/\d+g/);
        });

        it('should estimate recipe costs', () => {
            const cost = recipeService.estimateCost(mockRecipes[0]);
            
            expect(cost).toHaveProperty('total');
            expect(cost).toHaveProperty('perServing');
            expect(cost.total).toMatch(/^\$\d+\.\d{2}$/);
            expect(cost.perServing).toMatch(/^\$\d+\.\d{2}$/);
        });

        it('should generate appropriate tags', () => {
            const tags = recipeService.generateTags(mockRecipes[0]);
            
            expect(Array.isArray(tags)).toBe(true);
            expect(tags).toContain('Comfort Food');
            expect(tags).toContain('Beginner Friendly');
        });
    });

    describe('Ingredient Formatter Tests', () => {
        let formatter;

        beforeEach(() => {
            formatter = new IngredientFormatter();
        });

        it('should format ingredient list as HTML', () => {
            const ingredients = ["2 cups flour", "1 tsp salt", "3 eggs"];
            const formatted = formatIngredientList(ingredients);
            
            expect(formatted).toContain('<ul>');
            expect(formatted).toContain('<li>');
            expect(formatted).toContain('2 cups flour');
            expect(formatted).toContain('🥤');
        });

        it('should format single ingredient with icons', () => {
            const formatted = formatter.formatSingleIngredient("2 cups flour");
            
            expect(formatted).toContain('🥤');
            expect(formatted).toContain('2 cups flour');
            expect(formatted.charAt(0)).toBe('🥤');
        });

        it('should handle empty ingredient list', () => {
            const formatted = formatIngredientList([]);
            
            expect(formatted).toContain('No ingredients available');
        });

        it('should parse ingredient amounts correctly', () => {
            const parsed = formatter.parseIngredientAmount("2 cups all-purpose flour");
            
            expect(parsed.amount).toBe('2');
            expect(parsed.unit).toBe('cups');
            expect(parsed.name).toBe('all-purpose flour');
        });

        it('should categorize ingredients correctly', () => {
            expect(formatter.categorizeIngredient("fresh tomatoes")).toBe('Produce');
            expect(formatter.categorizeIngredient("chicken breast")).toBe('Meat & Seafood');
            expect(formatter.categorizeIngredient("mozzarella cheese")).toBe('Dairy');
            expect(formatter.categorizeIngredient("olive oil")).toBe('Pantry');
        });

        it('should format as shopping list', () => {
            const ingredients = ["2 cups flour", "1 cup milk", "3 eggs"];
            const shoppingList = formatter.convertToShoppingList(ingredients, { groupByCategory: true });
            
            expect(typeof shoppingList).toBe('object');
            expect(shoppingList['Dairy']).toBeDefined();
            expect(shoppingList['Pantry']).toBeDefined();
        });
    });

    describe('Recipe Card Component Tests', () => {
        let recipeCard;
        let container;

        beforeEach(() => {
            recipeCard = new RecipeCardComponent();
            container = document.createElement('div');
            container.className = 'recipe-card-container';
            document.body.appendChild(container);
        });

        afterEach(() => {
            document.body.innerHTML = '';
        });

        it('should create recipe card element', () => {
            const card = recipeCard.createCard(mockRecipes[0]);
            
            expect(card).toBeInstanceOf(dom.window.HTMLDivElement);
            expect(card.className).toContain('recipe-card');
            expect(card.getAttribute('data-recipe-id')).toBe('1');
        });

        it('should include all recipe information in card', () => {
            const card = recipeCard.createCard(mockRecipes[0]);
            
            expect(card.textContent).toContain('Test Spaghetti Carbonara');
            expect(card.textContent).toContain('A delicious pasta dish');
            expect(card.textContent).toContain('20 minutes');
            expect(card.textContent).toContain('4 serving');
        });

        it('should handle missing recipe data gracefully', () => {
            const card = recipeCard.createCard(null);
            
            expect(card.className).toContain('recipe-card-error');
            expect(card.textContent).toContain('Invalid recipe data');
        });

        it('should create loading card', () => {
            const card = recipeCard.createLoadingCard();
            
            expect(card.className).toContain('recipe-card-loading');
            expect(card.querySelector('.loading-skeleton')).toBeTruthy();
        });

        it('should create recipe grid', () => {
            recipeCard.createCardGrid(mockRecipes, container);
            
            expect(container.children.length).toBe(2);
            expect(container.querySelector('[data-recipe-id="1"]')).toBeTruthy();
            expect(container.querySelector('[data-recipe-id="2"]')).toBeTruthy();
        });

        it('should handle empty recipe list in grid', () => {
            recipeCard.createCardGrid([], container);
            
            expect(container.textContent).toContain('No recipes found');
        });

        it('should handle favorite functionality', () => {
            const card = recipeCard.createCard(mockRecipes[0]);
            const favoriteBtn = card.querySelector('.favorite-btn');
            
            expect(favoriteBtn).toBeTruthy();
            expect(favoriteBtn.querySelector('.favorite-icon').textContent).toBe('♡');
            
            recipeCard.handleFavoriteClick(card, favoriteBtn);
            
            expect(favoriteBtn.querySelector('.favorite-icon').textContent).toBe('♥');
            expect(favoriteBtn.classList.contains('favorited')).toBe(true);
        });
    });

    describe('Recipe Manager Integration Tests', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <div id="recipeCards"></div>
                <div id="recipe-details" class="hidden"></div>
                <input id="searchInput" type="text">
                <button id="searchBtn"></button>
                <button id="backBtn"></button>
                <div id="recipe-content"></div>
                <div id="recipe-list-container"></div>
            `;
            
            fetch.mockResolvedValue({
                ok: true,
                json: async () => mockRecipes
            });
        });

        afterEach(() => {
            document.body.innerHTML = '';
            jest.resetAllMocks();
        });

        it('should initialize recipe manager', async () => {
            const manager = initializeRecipeManager();
            
            expect(manager).toBeDefined();
            expect(typeof manager.init).toBe('function');
        });

        it('should load and display recipes on initialization', async () => {
            const manager = initializeRecipeManager();
            await manager.init();
            
            expect(fetch).toHaveBeenCalledWith('./recipes.json');
            
            const container = document.getElementById('recipeCards');
            expect(container.children.length).toBeGreaterThan(0);
        });

        it('should handle search functionality', async () => {
            const manager = initializeRecipeManager();
            await manager.init();
            
            const searchInput = document.getElementById('searchInput');
            searchInput.value = 'carbonara';
            
            manager.handleSearch();
            
            const container = document.getElementById('recipeCards');
            const cards = container.querySelectorAll('[data-recipe-id]');
            expect(cards.length).toBe(1);
            expect(cards[0].getAttribute('data-recipe-id')).toBe('1');
        });

        it('should display recipe details when card is clicked', async () => {
            const manager = initializeRecipeManager();
            await manager.init();
            
            await manager.showRecipeDetails(1);
            
            const detailsContainer = document.getElementById('recipe-details');
            const listContainer = document.getElementById('recipe-list-container');
            
            expect(detailsContainer.classList.contains('hidden')).toBe(false);
            expect(listContainer.style.display).toBe('none');
        });

        it('should handle errors gracefully', async () => {
            fetch.mockRejectedValueOnce(new Error('Network error'));
            
            const manager = initializeRecipeManager();
            await manager.init();
            
            const container = document.getElementById('recipeCards');
            expect(container.textContent).toContain('Failed to load recipes');
        });
    });

    describe('Utility Function Tests', () => {
        it('should escape HTML characters', () => {
            const component = new RecipeCardComponent();
            const escaped = component.escapeHtml('<script>alert("xss")</script>');
            
            expect(escaped).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;');
        });

        it('should validate recipe data structure', () => {
            const validRecipe = mockRecipes[0];
            
            expect(validRecipe).toHaveProperty('id');
            expect(validRecipe).toHaveProperty('name');
            expect(validRecipe).toHaveProperty('ingredients');
            expect(validRecipe).toHaveProperty('instructions');
            expect(Array.isArray(validRecipe.ingredients)).toBe(true);
            expect(Array.isArray(validRecipe.instructions)).toBe(true);
        });

        it('should handle localStorage operations', () => {
            const component = new RecipeCardComponent();
            
            localStorage.getItem.mockReturnValue('["1", "2"]');
            const favorites = component.getFavorites();
            
            expect(favorites).toEqual(['1', '2']);
            expect(localStorage.getItem).toHaveBeenCalledWith('recipe-favorites');
        });
    });

    describe('Error Handling Tests', () => {
        it('should handle malformed JSON gracefully', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => { throw new Error('Invalid JSON'); }
            });

            await expect(fetchRecipeById(1)).rejects.toThrow();
        });

        it('should handle HTTP errors', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                status: 404,
                statusText: 'Not Found'
            });

            await expect(fetchRecipeById(1)).rejects.toThrow();
        });

        it('should handle localStorage errors', () => {
            const component = new RecipeCardComponent();
            localStorage.getItem.mockImplementation(() => {
                throw new Error('Storage error');
            });

            const favorites = component.getFavorites();
            expect(favorites).toEqual([]);
        });
    });

    describe('Performance Tests', () => {
        it('should cache recipe data to improve performance', async () => {
            fetch.mockResolvedValue({
                ok: true,
                json: async () => mockRecipes
            });

            const start1 = Date.now();
            await fetchRecipeById(1);
            const time1 = Date.now() - start1;

            const start2 = Date.now();
            await fetchRecipeById(1);
            const time2 = Date.now() - start2;

            expect(fetch).toHaveBeenCalledTimes(1);
            expect(time2).toBeLessThan(time1);
        });

        it('should handle large ingredient lists efficiently', () => {
            const largeIngredientList = Array(100).fill(0).map((_, i) => `${i + 1} cup ingredient ${i + 1}`);
            const start = Date.now();
            
            formatIngredientList(largeIngredientList);
            
            const duration = Date.now() - start;
            expect(duration).toBeLessThan(100);
        });
    });
});

describe('Integration Tests', () => {
    it('should work end-to-end from recipe loading to display', async () => {
        document.body.innerHTML = `
            <div id="recipeCards"></div>
            <div id="recipe-details" class="hidden"></div>
            <input id="searchInput" type="text">
            <button id="searchBtn"></button>
            <button id="backBtn"></button>
            <div id="recipe-content"></div>
            <div id="recipe-list-container"></div>
        `;

        fetch.mockResolvedValue({
            ok: true,
            json: async () => mockRecipes
        });

        const manager = initializeRecipeManager();
        await manager.init();

        const container = document.getElementById('recipeCards');
        expect(container.children.length).toBe(2);

        const firstCard = container.children[0];
        expect(firstCard.getAttribute('data-recipe-id')).toBe('1');

        firstCard.click();
        await new Promise(resolve => setTimeout(resolve, 0));

        const detailsContainer = document.getElementById('recipe-details');
        expect(detailsContainer.classList.contains('hidden')).toBe(false);
    });

    it('should maintain data consistency across components', async () => {
        const formatter = new IngredientFormatter();
        const component = new RecipeCardComponent();
        
        const recipe = mockRecipes[0];
        const card = component.createCard(recipe);
        const formattedIngredients = formatIngredientList(recipe.ingredients);
        
        expect(card.textContent).toContain(recipe.name);
        expect(formattedIngredients).toContain(recipe.ingredients[0]);
    });
});