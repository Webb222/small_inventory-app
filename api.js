// API Client for Solard Heritage Seal Oil Backend

// Auto-detect API URL based on environment
const API_BASE_URL = (() => {
    // Priority 1: Check localStorage override (for testing)
    const customBackendURL = localStorage.getItem('BACKEND_URL');
    if (customBackendURL) {
        console.log('🔧 Using custom backend URL:', customBackendURL);
        return customBackendURL;
    }
    
    // Priority 2: Check if we're on Railway/Production
    const hostname = window.location.hostname;
    const isProduction = hostname.includes('railway.app') || 
                        hostname.includes('up.railway.app') ||
                        (hostname !== 'localhost' && 
                         hostname !== '127.0.0.1' &&
                         !hostname.match(/^192\.168\./));
    
    if (isProduction) {
        // Use same origin for Railway deployment
        const baseUrl = `${window.location.protocol}//${window.location.host}/api/v1`;
        console.log('🚀 PRODUCTION MODE - Using Railway backend:', baseUrl);
        return baseUrl;
    }
    
    // Default: Local development
    const localUrl = 'http://127.0.0.1:8000/api/v1';
    console.log('💻 DEVELOPMENT MODE - Using local backend:', localUrl);
    return localUrl;
})();

console.log('📡 Final API Base URL:', API_BASE_URL);
console.log('🌍 Current hostname:', window.location.hostname);

// Get auth token from localStorage
function getAuthToken() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return user.token || null;
}

// Generic API request handler
async function apiRequest(endpoint, options = {}) {
    const token = getAuthToken();
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        ...options,
        headers
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        if (response.status === 401) {
            localStorage.removeItem('currentUser');
            window.location.href = '/login.html';
            throw new Error('Authentication required');
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error.message);
        throw error;
    }
}

// ==================== AUTH API ====================

const AuthAPI = {
    login: async (username, password) => {
        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        return result;
    },
    
    getCurrentUser: async () => {
        return apiRequest('/auth/me', {
            method: 'GET'
        });
    }
};

// ==================== PRODUCTS API ====================

let productsCache = null;
let productsCacheTime = 0;
const CACHE_DURATION = 30000; // 30 seconds

const ProductsAPI = {
    getAll: async (filters = {}) => {
        // Return cached products if fresh (within 30 seconds)
        const now = Date.now();
        if (productsCache && (now - productsCacheTime) < CACHE_DURATION && Object.keys(filters).length === 0) {
            console.log('📦 Using cached products');
            return productsCache;
        }
        
        const params = new URLSearchParams();
        if (filters.location_id) params.append('location_id', filters.location_id);
        if (filters.category) params.append('category', filters.category);
        if (filters.low_stock) params.append('low_stock', 'true');
        
        const queryString = params.toString();
        const endpoint = `/products/${queryString ? '?' + queryString : ''}`;
        
        const products = await apiRequest(endpoint, { method: 'GET' });
        
        // Cache unfiltered results
        if (Object.keys(filters).length === 0) {
            productsCache = products;
            productsCacheTime = now;
        }
        
        return products;
    },
    
    getById: async (productId) => {
        return apiRequest(`/products/${productId}`, { method: 'GET' });
    },
    
    create: async (productData) => {
        const result = await apiRequest('/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        // Clear cache when product is created
        productsCache = null;
        return result;
    },
    
    update: async (productId, productData) => {
        const result = await apiRequest(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify(productData)
        });
        // Clear cache when product is updated
        productsCache = null;
        return result;
    },
    
    delete: async (productId) => {
        const result = await apiRequest(`/products/${productId}`, {
            method: 'DELETE'
        });
        // Clear cache when product is deleted
        productsCache = null;
        return result;
    },
    
    getLocationStats: async (locationId) => {
        return apiRequest(`/products/location/${locationId}/stats`, {
            method: 'GET'
        });
    }
};

// ==================== LOCATIONS API ====================

const LocationsAPI = {
    getAll: async () => {
        // Note: /locations endpoint is NOT under /api/v1, so we need to call it directly
        const token = getAuthToken();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        
        const response = await fetch(`${API_BASE_URL.replace('/api/v1', '')}/locations`, { 
            method: 'GET',
            headers 
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch locations');
        }
        
        return response.json();
    },
    
    getById: async (locationId) => {
        return apiRequest(`/locations/${locationId}`, { method: 'GET' });
    },
    
    create: async (locationData) => {
        return apiRequest('/locations', {
            method: 'POST',
            body: JSON.stringify(locationData)
        });
    },
    
    update: async (locationId, locationData) => {
        return apiRequest(`/locations/${locationId}`, {
            method: 'PUT',
            body: JSON.stringify(locationData)
        });
    },
    
    delete: async (locationId) => {
        return apiRequest(`/locations/${locationId}`, {
            method: 'DELETE'
        });
    }
};

// ==================== HELPER FUNCTIONS ====================

// Sync products from backend to localStorage (for gradual migration)
async function syncProductsFromBackend() {
    try {
        const products = await ProductsAPI.getAll();
        localStorage.setItem('products', JSON.stringify(products));
        return products;
    } catch (error) {
        console.error('Failed to sync products:', error);
        // Fall back to localStorage
        return JSON.parse(localStorage.getItem('products') || '[]');
    }
}

// Save product to backend
async function saveProductToBackend(productData) {
    try {
        if (productData.id) {
            // Update existing product
            const { id, ...updateData } = productData;
            return await ProductsAPI.update(id, updateData);
        } else {
            // Create new product
            return await ProductsAPI.create(productData);
        }
    } catch (error) {
        console.error('Failed to save product:', error);
        throw error;
    }
}

// ==================== ACTIVITY LOGS API ====================

const ActivityLogsAPI = {
    getAll: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.location_id) params.append('location_id', filters.location_id);
        if (filters.action) params.append('action', filters.action);
        if (filters.limit) params.append('limit', filters.limit);
        
        const queryString = params.toString();
        const endpoint = `/activity-logs/${queryString ? '?' + queryString : ''}`;
        
        return await apiRequest(endpoint, { method: 'GET' });
    },
    
    create: async (logData) => {
        return await apiRequest('/activity-logs/', {
            method: 'POST',
            body: JSON.stringify(logData)
        });
    },
    
    clearAll: async () => {
        return await apiRequest('/activity-logs/all/', {
            method: 'DELETE'
        });
    }
};

// ==================== SALES API ====================

const SalesAPI = {
    getAll: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.location_id) params.append('location_id', filters.location_id);
        if (filters.start_date) params.append('start_date', filters.start_date);
        if (filters.end_date) params.append('end_date', filters.end_date);
        
        const queryString = params.toString();
        const endpoint = `/sales/${queryString ? '?' + queryString : ''}`;
        
        return await apiRequest(endpoint, { method: 'GET' });
    },
    
    create: async (saleData) => {
        return await apiRequest('/sales/', {
            method: 'POST',
            body: JSON.stringify(saleData)
        });
    },
    
    getById: async (saleId) => {
        return apiRequest(`/sales/${saleId}/`, { method: 'GET' });
    }
};

// Export APIs
window.AuthAPI = AuthAPI;
window.ProductsAPI = ProductsAPI;
window.ActivityLogsAPI = ActivityLogsAPI;
window.SalesAPI = SalesAPI;
window.syncProductsFromBackend = syncProductsFromBackend;
window.saveProductToBackend = saveProductToBackend;
