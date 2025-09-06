import { formatCookTime, formatDifficulty } from '../utils/formatter.js';

export class RecipeCardComponent {
    constructor(options = {}) {
        this.defaultOptions = {
            showImage: true,
            showDescription: true,
            showMeta: true,
            maxDescriptionLength: 100,
            cardClassName: 'recipe-card',
            imageClassName: 'recipe-image',
            contentClassName: 'recipe-card-content',
            titleClassName: 'recipe-title',
            descriptionClassName: 'recipe-description',
            metaClassName: 'recipe-meta',
            ...options
        };
    }

    createCard(recipe) {
        if (!recipe) {
            return this.createErrorCard('Invalid recipe data');
        }

        const card = document.createElement('div');
        card.className = this.defaultOptions.cardClassName;
        card.setAttribute('data-recipe-id', recipe.id);
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `View recipe: ${recipe.name}`);

        const cardContent = this.buildCardContent(recipe);
        card.innerHTML = cardContent;

        this.addCardInteractions(card);
        return card;
    }

    buildCardContent(recipe) {
        const {
            showImage,
            showDescription,
            showMeta,
            maxDescriptionLength,
            imageClassName,
            contentClassName,
            titleClassName,
            descriptionClassName,
            metaClassName
        } = this.defaultOptions;

        let content = '';

        if (showImage) {
            content += this.createImageSection(recipe, imageClassName);
        }

        content += `<div class="${contentClassName}">`;
        content += this.createTitleSection(recipe, titleClassName);

        if (showDescription && recipe.description) {
            content += this.createDescriptionSection(recipe, descriptionClassName, maxDescriptionLength);
        }

        if (showMeta) {
            content += this.createMetaSection(recipe, metaClassName);
        }

        content += '</div>';

        return content;
    }

    createImageSection(recipe, className) {
        const imageUrl = recipe.image || 'https://via.placeholder.com/300x200?text=Recipe+Image';
        const altText = `${recipe.name} recipe image`;

        return `
            <div class="recipe-image-container">
                <img src="${imageUrl}" 
                     alt="${altText}" 
                     class="${className}"
                     loading="lazy"
                     onerror="this.src='https://via.placeholder.com/300x200?text=Recipe+Image'; this.classList.add('image-error');">
                ${recipe.featured ? '<div class="featured-badge">Featured</div>' : ''}
                ${this.createQuickActions(recipe)}
            </div>
        `;
    }

    createQuickActions(recipe) {
        return `
            <div class="quick-actions" onclick="event.stopPropagation()">
                <button class="quick-action-btn favorite-btn" 
                        title="Add to favorites"
                        aria-label="Add ${recipe.name} to favorites">
                    <span class="favorite-icon">♡</span>
                </button>
                <button class="quick-action-btn share-btn" 
                        title="Share recipe"
                        aria-label="Share ${recipe.name} recipe">
                    <span class="share-icon">🔗</span>
                </button>
            </div>
        `;
    }

    createTitleSection(recipe, className) {
        return `<h3 class="${className}">${this.escapeHtml(recipe.name)}</h3>`;
    }

    createDescriptionSection(recipe, className, maxLength) {
        let description = recipe.description || '';
        
        if (description.length > maxLength) {
            description = description.substring(0, maxLength) + '...';
        }

        return `<p class="${className}">${this.escapeHtml(description)}</p>`;
    }

    createMetaSection(recipe, className) {
        const cookTime = formatCookTime(recipe.cookTime);
        const difficulty = formatDifficulty(recipe.difficulty);
        const servings = recipe.servings || 1;

        return `
            <div class="${className}">
                <div class="meta-item cook-time">
                    <span class="meta-icon">⏱️</span>
                    <span class="meta-text">${cookTime}</span>
                </div>
                <div class="meta-item difficulty">
                    <span class="meta-text">${difficulty.html}</span>
                </div>
                <div class="meta-item servings">
                    <span class="meta-icon">👥</span>
                    <span class="meta-text">${servings} serving${servings !== 1 ? 's' : ''}</span>
                </div>
            </div>
        `;
    }

    createErrorCard(errorMessage) {
        const card = document.createElement('div');
        card.className = 'recipe-card recipe-card-error';
        card.innerHTML = `
            <div class="recipe-card-content">
                <h3 class="error-title">⚠️ Error</h3>
                <p class="error-message">${this.escapeHtml(errorMessage)}</p>
            </div>
        `;
        return card;
    }

    createLoadingCard() {
        const card = document.createElement('div');
        card.className = 'recipe-card recipe-card-loading';
        card.innerHTML = `
            <div class="recipe-card-content">
                <div class="loading-skeleton">
                    <div class="skeleton-image"></div>
                    <div class="skeleton-title"></div>
                    <div class="skeleton-description"></div>
                    <div class="skeleton-meta">
                        <div class="skeleton-meta-item"></div>
                        <div class="skeleton-meta-item"></div>
                        <div class="skeleton-meta-item"></div>
                    </div>
                </div>
            </div>
        `;
        return card;
    }

    createCardGrid(recipes, containerElement) {
        if (!containerElement) {
            throw new Error('Container element is required');
        }

        containerElement.innerHTML = '';

        if (!Array.isArray(recipes) || recipes.length === 0) {
            containerElement.innerHTML = `
                <div class="no-recipes-message">
                    <h3>No recipes found</h3>
                    <p>Try adjusting your search criteria or browse all recipes.</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();
        
        recipes.forEach(recipe => {
            const card = this.createCard(recipe);
            fragment.appendChild(card);
        });

        containerElement.appendChild(fragment);
    }

    addCardInteractions(card) {
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                card.click();
            }
        });

        card.addEventListener('mouseenter', () => {
            card.classList.add('card-hover');
        });

        card.addEventListener('mouseleave', () => {
            card.classList.remove('card-hover');
        });

        const favoriteBtn = card.querySelector('.favorite-btn');
        const shareBtn = card.querySelector('.share-btn');

        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleFavoriteClick(card, favoriteBtn);
            });
        }

        if (shareBtn) {
            shareBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleShareClick(card, shareBtn);
            });
        }
    }

    handleFavoriteClick(card, button) {
        const recipeId = card.getAttribute('data-recipe-id');
        const icon = button.querySelector('.favorite-icon');
        
        if (icon.textContent === '♡') {
            icon.textContent = '♥';
            button.classList.add('favorited');
            button.setAttribute('title', 'Remove from favorites');
            this.addToFavorites(recipeId);
        } else {
            icon.textContent = '♡';
            button.classList.remove('favorited');
            button.setAttribute('title', 'Add to favorites');
            this.removeFromFavorites(recipeId);
        }
    }

    handleShareClick(card, button) {
        const recipeId = card.getAttribute('data-recipe-id');
        const recipeName = card.querySelector('.recipe-title').textContent;
        
        if (navigator.share) {
            navigator.share({
                title: recipeName,
                text: `Check out this recipe: ${recipeName}`,
                url: `${window.location.origin}?recipe=${recipeId}`
            }).catch(err => console.log('Error sharing:', err));
        } else {
            const url = `${window.location.origin}?recipe=${recipeId}`;
            navigator.clipboard.writeText(url).then(() => {
                this.showShareFeedback(button);
            }).catch(err => {
                console.log('Error copying to clipboard:', err);
                this.showShareModal(url);
            });
        }
    }

    showShareFeedback(button) {
        const originalIcon = button.querySelector('.share-icon').textContent;
        button.querySelector('.share-icon').textContent = '✓';
        button.classList.add('share-success');
        
        setTimeout(() => {
            button.querySelector('.share-icon').textContent = originalIcon;
            button.classList.remove('share-success');
        }, 2000);
    }

    showShareModal(url) {
        alert(`Recipe URL copied! Share this link: ${url}`);
    }

    addToFavorites(recipeId) {
        let favorites = this.getFavorites();
        if (!favorites.includes(recipeId)) {
            favorites.push(recipeId);
            localStorage.setItem('recipe-favorites', JSON.stringify(favorites));
        }
    }

    removeFromFavorites(recipeId) {
        let favorites = this.getFavorites();
        favorites = favorites.filter(id => id !== recipeId);
        localStorage.setItem('recipe-favorites', JSON.stringify(favorites));
    }

    getFavorites() {
        try {
            return JSON.parse(localStorage.getItem('recipe-favorites')) || [];
        } catch (e) {
            return [];
        }
    }

    isFavorite(recipeId) {
        return this.getFavorites().includes(recipeId.toString());
    }

    updateFavoriteStates(container) {
        const cards = container.querySelectorAll('[data-recipe-id]');
        cards.forEach(card => {
            const recipeId = card.getAttribute('data-recipe-id');
            const favoriteBtn = card.querySelector('.favorite-btn');
            if (favoriteBtn && this.isFavorite(recipeId)) {
                favoriteBtn.querySelector('.favorite-icon').textContent = '♥';
                favoriteBtn.classList.add('favorited');
                favoriteBtn.setAttribute('title', 'Remove from favorites');
            }
        });
    }

    setOptions(newOptions) {
        this.defaultOptions = { ...this.defaultOptions, ...newOptions };
    }

    getOptions() {
        return { ...this.defaultOptions };
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

export function createRecipeCard(recipe, options = {}) {
    const component = new RecipeCardComponent(options);
    return component.createCard(recipe);
}

export function createRecipeGrid(recipes, containerElement, options = {}) {
    const component = new RecipeCardComponent(options);
    return component.createCardGrid(recipes, containerElement);
}