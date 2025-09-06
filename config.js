export const RECIPE_API_ENDPOINT = 'https://api.quickrecipe.local/v1';

export const API_CONFIG = {
    baseURL: RECIPE_API_ENDPOINT,
    timeout: 10000,
    retryAttempts: 3,
    version: 'v1',
    endpoints: {
        recipes: '/recipes',
        recipe: '/recipes/{id}',
        search: '/recipes/search',
        categories: '/categories',
        favorites: '/users/favorites',
        ratings: '/recipes/{id}/ratings'
    }
};

export const APP_CONFIG = {
    name: 'QuickRecipe System',
    version: '1.0.0',
    description: 'Your ultimate culinary companion for discovering and managing recipes',
    author: 'QuickRecipe Team',
    repository: 'https://github.com/quickrecipe/recipe-manager',
    features: {
        offline: true,
        favorites: true,
        search: true,
        sharing: true,
        ratings: false,
        comments: false,
        userProfiles: false
    }
};

export const UI_CONFIG = {
    theme: {
        primary: '#667eea',
        secondary: '#764ba2',
        success: '#28a745',
        warning: '#ffc107',
        danger: '#dc3545',
        info: '#17a2b8',
        dark: '#343a40',
        light: '#f8f9fa'
    },
    layout: {
        maxWidth: '1200px',
        cardMinWidth: '300px',
        headerHeight: '120px',
        footerHeight: '80px'
    },
    animation: {
        duration: '0.3s',
        easing: 'ease-in-out',
        hover: {
            transform: 'translateY(-5px)',
            shadow: '0 8px 30px rgba(0,0,0,0.15)'
        }
    }
};

export const SEARCH_CONFIG = {
    minSearchLength: 2,
    maxResults: 50,
    debounceDelay: 300,
    highlightMatches: true,
    searchFields: ['name', 'description', 'ingredients', 'instructions'],
    filters: {
        difficulty: ['easy', 'medium', 'hard'],
        cookTime: [15, 30, 45, 60, 90],
        servings: [1, 2, 4, 6, 8, 10],
        categories: ['appetizer', 'main', 'dessert', 'beverage', 'snack']
    }
};

export const CACHE_CONFIG = {
    enabled: true,
    ttl: 300000,
    maxSize: 100,
    strategies: {
        recipes: 'cache-first',
        search: 'network-first',
        images: 'cache-first'
    }
};

export const STORAGE_CONFIG = {
    prefix: 'quickrecipe_',
    keys: {
        favorites: 'favorites',
        recentSearches: 'recent_searches',
        userPreferences: 'user_preferences',
        viewHistory: 'view_history',
        shoppingList: 'shopping_list'
    },
    limits: {
        recentSearches: 10,
        viewHistory: 20,
        shoppingList: 100
    }
};

export const RECIPE_DEFAULTS = {
    image: 'https://via.placeholder.com/400x300?text=Recipe+Image',
    cookTime: '30 minutes',
    difficulty: 'medium',
    servings: 4,
    category: 'main',
    rating: 0
};

export const VALIDATION_RULES = {
    recipe: {
        name: {
            required: true,
            minLength: 2,
            maxLength: 100
        },
        description: {
            required: false,
            maxLength: 500
        },
        ingredients: {
            required: true,
            minItems: 1,
            maxItems: 50
        },
        instructions: {
            required: true,
            minItems: 1,
            maxItems: 20
        },
        cookTime: {
            required: true,
            pattern: /^\d+\s*(minutes?|hours?|hrs?|mins?)$/i
        },
        servings: {
            required: true,
            min: 1,
            max: 20
        }
    },
    search: {
        query: {
            minLength: SEARCH_CONFIG.minSearchLength,
            maxLength: 100
        }
    }
};

export const ERROR_MESSAGES = {
    network: 'Network error. Please check your connection and try again.',
    timeout: 'Request timed out. Please try again.',
    notFound: 'Recipe not found.',
    validation: 'Invalid data provided.',
    unknown: 'An unexpected error occurred.',
    cache: 'Cache error. Data may be outdated.',
    storage: 'Storage error. Some features may not work properly.'
};

export const FEATURE_FLAGS = {
    enableAdvancedSearch: true,
    enableOfflineMode: true,
    enableRecipeRatings: false,
    enableSocialFeatures: false,
    enableRecipeCreation: false,
    enableNutritionInfo: true,
    enableShoppingList: true,
    enableMealPlanner: false
};

export const ANALYTICS_CONFIG = {
    enabled: false,
    trackingId: null,
    events: {
        recipeView: 'recipe_view',
        search: 'recipe_search',
        favorite: 'recipe_favorite',
        share: 'recipe_share',
        error: 'app_error'
    }
};

export const ENVIRONMENT = {
    isDevelopment: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1',
    isProduction: window.location.protocol === 'https:' && !window.location.hostname.includes('localhost'),
    baseUrl: window.location.origin,
    apiUrl: RECIPE_API_ENDPOINT
};

export function getConfig() {
    return {
        api: API_CONFIG,
        app: APP_CONFIG,
        ui: UI_CONFIG,
        search: SEARCH_CONFIG,
        cache: CACHE_CONFIG,
        storage: STORAGE_CONFIG,
        validation: VALIDATION_RULES,
        errors: ERROR_MESSAGES,
        features: FEATURE_FLAGS,
        analytics: ANALYTICS_CONFIG,
        environment: ENVIRONMENT
    };
}

export function updateConfig(newConfig) {
    if (typeof newConfig === 'object' && newConfig !== null) {
        Object.assign(API_CONFIG, newConfig.api || {});
        Object.assign(APP_CONFIG, newConfig.app || {});
        Object.assign(UI_CONFIG, newConfig.ui || {});
        Object.assign(SEARCH_CONFIG, newConfig.search || {});
        Object.assign(CACHE_CONFIG, newConfig.cache || {});
        Object.assign(STORAGE_CONFIG, newConfig.storage || {});
        Object.assign(FEATURE_FLAGS, newConfig.features || {});
        return getConfig();
    }
    throw new Error('Invalid configuration object');
}

export function isFeatureEnabled(featureName) {
    return FEATURE_FLAGS[featureName] === true;
}

export function getStorageKey(key) {
    return STORAGE_CONFIG.prefix + STORAGE_CONFIG.keys[key];
}

export function getApiUrl(endpoint, params = {}) {
    let url = API_CONFIG.baseURL + API_CONFIG.endpoints[endpoint];
    
    Object.keys(params).forEach(key => {
        url = url.replace(`{${key}}`, params[key]);
    });
    
    return url;
}

export default {
    RECIPE_API_ENDPOINT,
    API_CONFIG,
    APP_CONFIG,
    UI_CONFIG,
    SEARCH_CONFIG,
    CACHE_CONFIG,
    STORAGE_CONFIG,
    RECIPE_DEFAULTS,
    VALIDATION_RULES,
    ERROR_MESSAGES,
    FEATURE_FLAGS,
    ANALYTICS_CONFIG,
    ENVIRONMENT,
    getConfig,
    updateConfig,
    isFeatureEnabled,
    getStorageKey,
    getApiUrl
};