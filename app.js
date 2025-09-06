import { RECIPE_API_ENDPOINT } from './config.js';
import { fetchRecipeById } from './api/recipeService.js';
import { formatIngredientList } from './utils/formatter.js';
import { RecipeCardComponent } from './components/RecipeCard.js';

class RecipeManager {
    constructor() {
        this.recipes = [];
        this.filteredRecipes = [];
        this.currentRecipe = null;
        this.recipeCardContainer = null;
        this.recipeDetailsContainer = null;
        this.searchInput = null;
        this.recipeCardComponent = new RecipeCardComponent();
    }

    async init() {
        this.setupDOMReferences();
        this.setupEventListeners();
        await this.loadRecipes();
        this.renderRecipeCards();
    }

    setupDOMReferences() {
        this.recipeCardContainer = document.getElementById('recipeCards');
        this.recipeDetailsContainer = document.getElementById('recipe-details');
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.backBtn = document.getElementById('backBtn');
        this.recipeContent = document.getElementById('recipe-content');
        this.recipeListContainer = document.getElementById('recipe-list-container');
    }

    setupEventListeners() {
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        this.backBtn.addEventListener('click', () => this.showRecipeList());
        
        this.searchInput.addEventListener('input', () => {
            if (this.searchInput.value.trim() === '') {
                this.filteredRecipes = [...this.recipes];
                this.renderRecipeCards();
            }
        });
    }

    async loadRecipes() {
        try {
            const response = await fetch('./recipes.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.recipes = await response.json();
            this.filteredRecipes = [...this.recipes];
        } catch (error) {
            console.error('Error loading recipes:', error);
            this.recipes = [];
            this.filteredRecipes = [];
            this.showError('Failed to load recipes. Please check your connection and try again.');
        }
    }

    handleSearch() {
        const searchTerm = this.searchInput.value.toLowerCase().trim();
        if (searchTerm === '') {
            this.filteredRecipes = [...this.recipes];
        } else {
            this.filteredRecipes = this.recipes.filter(recipe => 
                recipe.name.toLowerCase().includes(searchTerm) ||
                recipe.description.toLowerCase().includes(searchTerm) ||
                recipe.ingredients.some(ingredient => 
                    ingredient.toLowerCase().includes(searchTerm)
                )
            );
        }
        this.renderRecipeCards();
    }

    renderRecipeCards() {
        if (!this.recipeCardContainer) return;

        this.recipeCardContainer.innerHTML = '';

        if (this.filteredRecipes.length === 0) {
            this.recipeCardContainer.innerHTML = `
                <div class="no-recipes">
                    <h3>No recipes found</h3>
                    <p>Try adjusting your search criteria.</p>
                </div>
            `;
            return;
        }

        this.filteredRecipes.forEach(recipe => {
            const cardElement = this.recipeCardComponent.createCard(recipe);
            cardElement.addEventListener('click', () => this.showRecipeDetails(recipe.id));
            this.recipeCardContainer.appendChild(cardElement);
        });
    }

    async showRecipeDetails(recipeId) {
        try {
            this.currentRecipe = await fetchRecipeById(recipeId);
            if (!this.currentRecipe) {
                this.showError('Recipe not found');
                return;
            }

            this.renderRecipeDetails();
            this.recipeListContainer.style.display = 'none';
            this.recipeDetailsContainer.classList.remove('hidden');
        } catch (error) {
            console.error('Error fetching recipe details:', error);
            this.showError('Failed to load recipe details');
        }
    }

    renderRecipeDetails() {
        if (!this.currentRecipe || !this.recipeContent) return;

        const formattedIngredients = formatIngredientList(this.currentRecipe.ingredients);
        
        this.recipeContent.innerHTML = `
            <div class="recipe-detail-header">
                <h2>${this.currentRecipe.name}</h2>
                <img src="${this.currentRecipe.image}" alt="${this.currentRecipe.name}" onerror="this.src='https://via.placeholder.com/400x300?text=Recipe+Image'">
                <p>${this.currentRecipe.description}</p>
                <div class="recipe-meta">
                    <span>⏱️ ${this.currentRecipe.cookTime}</span>
                    <span class="difficulty ${this.currentRecipe.difficulty}">${this.currentRecipe.difficulty}</span>
                    <span>👥 Serves ${this.currentRecipe.servings}</span>
                </div>
            </div>
            
            <div class="recipe-info">
                <div class="ingredients">
                    <h3>Ingredients</h3>
                    ${formattedIngredients}
                </div>
                
                <div class="instructions">
                    <h3>Instructions</h3>
                    <ol>
                        ${this.currentRecipe.instructions.map(instruction => 
                            `<li>${instruction}</li>`
                        ).join('')}
                    </ol>
                </div>
            </div>
        `;
    }

    showRecipeList() {
        this.recipeDetailsContainer.classList.add('hidden');
        this.recipeListContainer.style.display = 'block';
        this.currentRecipe = null;
    }

    showError(message) {
        if (this.recipeCardContainer) {
            this.recipeCardContainer.innerHTML = `
                <div class="error-message">
                    <h3>⚠️ Error</h3>
                    <p>${message}</p>
                </div>
            `;
        }
    }

    getRecipeById(id) {
        return this.recipes.find(recipe => recipe.id === id);
    }

    getAllRecipes() {
        return this.recipes;
    }

    getFilteredRecipes() {
        return this.filteredRecipes;
    }
}

let recipeManagerInstance = null;

export function initializeRecipeManager() {
    if (!recipeManagerInstance) {
        recipeManagerInstance = new RecipeManager();
        recipeManagerInstance.init();
    }
    return recipeManagerInstance;
}

export function getRecipeManager() {
    return recipeManagerInstance;
}

document.addEventListener('DOMContentLoaded', () => {
    initializeRecipeManager();
});