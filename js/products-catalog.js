// Products Catalog Logic - Mokpokpo
// This file handles product display and cart functionality for the products page

document.addEventListener('DOMContentLoaded', () => {
    console.log('Products catalog page loaded');
    
    // Check authentication
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
        console.warn('No token found, redirecting to login');
        window.location.href = 'login.html';
        return;
    }

    // Initialize products page
    initProductsCatalog();
    updateCartCount();
    
    // Mobile sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });
    }
});

// Initialize products catalog
async function initProductsCatalog() {
    try {
        // Load user info first
        await loadUserInfo();
        
        // Fetch and display products
        await fetchAndDisplayProducts();
        
        // Initialize filters
        initProductFilters();
        
        // Initialize view toggle (grid/list)
        initViewToggle();
        
    } catch (error) {
        console.error('Error initializing products catalog:', error);
    }
}

// Load user info for display
async function loadUserInfo() {
    try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const user = await response.json();
            console.log('User loaded:', user.email);
            
            const fullName = `${user.prenom || ''} ${user.nom || ''}`.trim() || 'Client';
            
            // Update sidebar user display
            const userNameDisplay = document.getElementById('userNameDisplay');
            if (userNameDisplay) {
                userNameDisplay.textContent = fullName;
            }
            
            // Update header user display
            const dashboardUserName = document.getElementById('dashboardUserName');
            const dashboardUserEmail = document.getElementById('dashboardUserEmail');
            if (dashboardUserName) dashboardUserName.textContent = fullName;
            if (dashboardUserEmail) dashboardUserEmail.textContent = user.email || '';
            
            localStorage.setItem('currentUser', JSON.stringify(user));
            return user;
        } else if (response.status === 401) {
            console.error('Unauthorized, redirecting to login');
            logout();
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
    return null;
}

// Fetch products from API
async function fetchAndDisplayProducts() {
    const container = document.getElementById('products-container');
    if (!container) return;

    try {
        console.log('Fetching products from API...');
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

        // Fetch products
        const response = await fetch(`${API_URL}/produits/`, {
            headers: authHeaders
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        let products = await response.json();
        console.log(`? Loaded ${products.length} products from API`);
        
        if (products.length > 0) {
            console.log('?? First product data:', products[0]);
            console.log('?? All available fields:', Object.keys(products[0]));
        }

        // Process products to ensure stock values are present
        const processedProducts = products.map((product, index) => {
            // Get stock from whichever field is available
            let stock = 0;
            
            // Try different possible stock field names
            if (product.quantite_stock !== undefined && product.quantite_stock !== null) {
                stock = Number(product.quantite_stock);
            } else if (product.quantite_disponible !== undefined && product.quantite_disponible !== null) {
                stock = Number(product.quantite_disponible);
            } else if (product.stock !== undefined && product.stock !== null) {
                stock = Number(product.stock);
            } else if (product.quantite !== undefined && product.quantite !== null) {
                stock = Number(product.quantite);
            }

            // Ensure stock is a valid positive number
            stock = Number.isFinite(stock) && stock >= 0 ? Math.floor(stock) : 0;

            const processed = {
                ...product,
                quantite_stock: stock,
                id_produit: product.id_produit || product.id || index
            };

            console.log(`Product ${index}: ${product.nom_produit || 'Unknown'} - Stock: ${stock}`);
            return processed;
        });

        console.log('? Product processing completed');
        console.log('Sample product with stock:', processedProducts[0]);

        // Store products globally for filtering
        window.allProducts = processedProducts;
        
        // Update products count
        updateProductsCount(processedProducts.length);
        
        // Populate categories dropdown
        populateCategoryFilter(processedProducts);
        
        // Display all products initially
        displayProducts(processedProducts);
        
    } catch (error) {
        console.error('Error fetching products:', error);
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger d-flex align-items-center rounded-4 shadow-sm" role="alert">
                    <i class="fas fa-exclamation-triangle me-3"></i>
                    <div>
                        <strong>Erreur de chargement</strong>
                        <p class="mb-0 small">Impossible de charger le catalogue. Veuillez réessayer plus tard.</p>
                    </div>
                </div>
            </div>
        `;
    }
}

function normalizeStockValue(value) {
    if (value === null || value === undefined) {
        return null;
    }
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : null;
}

// Display products in the container
function displayProducts(products) {
    const container = document.getElementById('products-container');
    const noResults = document.getElementById('noResults');

    if (!container) return;

    // Clear container
    container.innerHTML = '';

    // Check if products is empty
    if (!products || products.length === 0) {
        if (noResults) {
            noResults.classList.remove('d-none');
        }
        updateProductsCount(0);
        return;
    }

    if (noResults) {
        noResults.classList.add('d-none');
    }

    // Product images mapping (fallback if url_image is empty)
    const productImages = {
        'basilic': 'https://images.unsplash.com/photo-1628016851899-c0f3afae6c6b?w=400&h=300&fit=crop',
        'moringa': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=300&fit=crop',
        'aloe': 'https://images.unsplash.com/photo-1509587584298-0f3b3a3a1797?w=400&h=300&fit=crop',
        'citronnelle': 'https://images.unsplash.com/photo-1587334207976-baaa13012ee4?w=400&h=300&fit=crop',
        'gingembre': 'https://images.unsplash.com/photo-1599909533556-e7c7976f3b30?w=400&h=300&fit=crop',
        'menthe': 'https://images.unsplash.com/photo-1628016851899-c0f3afae6c6b?w=400&h=300&fit=crop',
        'curcuma': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=300&fit=crop',
        'default': 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400&h=300&fit=crop'
    };
    
    // Category badge colors
    const categoryColors = {
        'Aromatique': 'info',
        'Aromatique & Médicinale': 'primary',
        'Plantes Médicinales': 'success',
        'Herbes Aromatiques': 'info',
        'Superaliments': 'warning',
        'Épices': 'danger'
    };
    
    // Render each product
    products.forEach((product) => {
        // Determine image URL
        let imageUrl = productImages.default;
        if (product.url_image && product.url_image.trim() !== "") {
            imageUrl = product.url_image;
        } else {
            const productName = product.nom_produit.toLowerCase();
            for (const [key, url] of Object.entries(productImages)) {
                if (productName.includes(key)) {
                    imageUrl = url;
                    break;
                }
            }
        }
        
        // Get category and badge color
        const category = product.type_produit || 'Autre';
        const badgeColor = categoryColors[category] || 'secondary';
        
        // Get stock quantity - use the value we already processed
        let stock = Number(product.quantite_stock);
        if (!Number.isFinite(stock) || stock < 0) {
            stock = 0;
        }
        stock = Math.floor(stock);
        
        const isOutOfStock = stock <= 0;
        
        console.log(`?? Displaying: ${product.nom_produit} | Stock: ${stock} | ID: ${product.id_produit}`);
        
        // Format price
        const price = typeof product.prix_unitaire === 'number' 
            ? product.prix_unitaire.toLocaleString('fr-FR') 
            : product.prix_unitaire;
        
        // Create product card HTML
        const cardHtml = `
            <div class="col-sm-6 col-lg-4 col-xl-3">
                <div class="card h-100 rounded-4 product-card">
                    <img src="${imageUrl}" class="card-img-top" alt="${product.nom_produit}" loading="lazy" style="height: 190px; object-fit: cover; ${isOutOfStock ? 'filter: grayscale(40%); opacity: 0.7;' : ''}">
                    <div class="card-body d-flex flex-column p-3">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="fw-semibold mb-0 text-truncate" title="${product.nom_produit}">${product.nom_produit}</h6>
                            <span class="badge bg-${badgeColor}">${category}</span>
                        </div>
                        <div class="text-success fw-bold mb-2">${price} FCFA</div>
                        <div class="product-stock ${isOutOfStock ? 'text-danger' : 'text-muted'} mb-3">
                            <i class="fas fa-box me-1"></i>Stock : <span class="fw-semibold">${stock}</span>
                        </div>
                        ${isOutOfStock
                            ? '<button class="btn btn-outline-secondary w-100" disabled><i class="fas fa-ban me-1"></i>Rupture de stock</button>'
                            : `<button class="btn btn-success w-100" onclick="addToCart(${product.id_produit})" style="cursor: pointer;"><i class="fas fa-shopping-cart me-1"></i>Ajouter au panier</button>`
                        }
                    </div>
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('beforeend', cardHtml);
    });
}

// Populate category filter dropdown
function populateCategoryFilter(products) {
    const categoryFilter = document.getElementById('categoryFilter');
    if (!categoryFilter) return;
    
    // Extract unique categories
    const categories = [...new Set(products.map(p => p.type_produit).filter(Boolean))];
    categories.sort();
    
    // Keep the "Toutes catégories" option and add dynamic categories
    let options = '<option value="">Toutes catégories</option>';
    categories.forEach(cat => {
        options += `<option value="${cat}">${cat}</option>`;
    });
    
    categoryFilter.innerHTML = options;
}

// Initialize product filters
function initProductFilters() {
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                applyFilters();
            }, 300);
        });
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', () => {
            applyFilters();
        });
    }
}

// Apply filters to products
function applyFilters() {
    if (!window.allProducts || window.allProducts.length === 0) {
        console.warn('No products available to filter');
        return;
    }
    
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    
    const searchTerm = searchInput?.value.toLowerCase().trim() || '';
    const selectedCategory = categoryFilter?.value || '';
    
    // Filter products
    let filtered = window.allProducts.filter(product => {
        // Search filter - check multiple fields
        const matchesSearch = !searchTerm || 
            product.nom_produit.toLowerCase().includes(searchTerm) ||
            (product.description || '').toLowerCase().includes(searchTerm) ||
            (product.nom_scientifique || '').toLowerCase().includes(searchTerm) ||
            (product.usage || '').toLowerCase().includes(searchTerm) ||
            (product.type_produit || '').toLowerCase().includes(searchTerm);
        
        // Category filter
        const matchesCategory = !selectedCategory || product.type_produit === selectedCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    console.log(`Filtered: ${filtered.length} of ${window.allProducts.length} products`);
    
    // Update count
    updateProductsCount(filtered.length);
    
    // Display filtered products
    displayProducts(filtered);
}

// Update products count display
function updateProductsCount(count) {
    const productsCount = document.getElementById('productsCount');
    if (productsCount) {
        productsCount.textContent = `${count} produit${count > 1 ? 's' : ''} trouvé${count > 1 ? 's' : ''}`;
    }
}

// Initialize view toggle (grid/list)
function initViewToggle() {
    const gridViewBtn = document.getElementById('gridView');
    const listViewBtn = document.getElementById('listView');
    const container = document.getElementById('products-container');
    
    if (gridViewBtn && listViewBtn && container) {
        gridViewBtn.addEventListener('click', () => {
            container.classList.remove('list-view');
            gridViewBtn.classList.add('active');
            listViewBtn.classList.remove('active');
        });
        
        listViewBtn.addEventListener('click', () => {
            container.classList.add('list-view');
            listViewBtn.classList.add('active');
            gridViewBtn.classList.remove('active');
        });
    }
}

// Add to cart function
function addToCart(productId) {
    console.log(`?? Add to cart button clicked for product ID: ${productId}`);
    
    // Get product from allProducts
    const product = window.allProducts?.find(p => {
        return (p.id_produit === productId || p.id === productId || Number(p.id_produit) === Number(productId) || Number(p.id) === Number(productId));
    });
    
    if (!product) {
        console.error('? Product not found:', productId);
        showNotification('Erreur: Produit non trouvé', 'danger');
        return;
    }

    console.log(`? Found product: ${product.nom_produit}`);
    
    // Get stock quantity
    const stock = Number(product.quantite_stock) || 0;
    console.log(`?? Product stock: ${stock}`);
    
    // Check if product is out of stock
    if (stock <= 0) {
        console.warn('?? Product out of stock');
        showNotification('Ce produit est en rupture de stock', 'warning');
        return;
    }
    
    // Get current cart
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    // Check if product already in cart
    const existingItemIndex = cart.findIndex(item => item.id === productId);
    
    if (existingItemIndex !== -1) {
        // Check if we can add more (don't exceed stock)
        const currentQty = cart[existingItemIndex].quantity;
        if (currentQty >= stock) {
            showNotification(`Stock maximum atteint (${stock} disponible${stock > 1 ? 's' : ''})`, 'warning');
            return;
        }
        
        // Increment quantity
        cart[existingItemIndex].quantity += 1;
        console.log(`? Increased quantity for ${product.nom_produit} to ${cart[existingItemIndex].quantity}`);
    } else {
        // Determine image URL
        const productImages = {
            'basilic': 'https://images.unsplash.com/photo-1628016851899-c0f3afae6c6b?w=400&h=300&fit=crop',
            'moringa': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=300&fit=crop',
            'aloe': 'https://images.unsplash.com/photo-1509587584298-0f3b3a3a1797?w=400&h=300&fit=crop',
            'citronnelle': 'https://images.unsplash.com/photo-1587334207976-baaa13012ee4?w=400&h=300&fit=crop',
            'gingembre': 'https://images.unsplash.com/photo-1599909533556-e7c7976f3b30?w=400&h=300&fit=crop',
            'menthe': 'https://images.unsplash.com/photo-1628016851899-c0f3afae6c6b?w=400&h=300&fit=crop',
            'curcuma': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=300&fit=crop',
            'default': 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400&h=300&fit=crop'
        };
        
        let imageUrl = productImages.default;
        if (product.url_image && product.url_image.trim() !== "") {
            imageUrl = product.url_image;
        } else {
            const productName = product.nom_produit.toLowerCase();
            for (const [key, url] of Object.entries(productImages)) {
                if (productName.includes(key)) {
                    imageUrl = url;
                    break;
                }
            }
        }
        
        // Add new item to cart
        const cartItem = {
            id: productId,
            name: product.nom_produit,
            price: parseFloat(product.prix_unitaire) || 0,
            quantity: 1,
            image: imageUrl,
            stock: stock,
            category: product.type_produit || 'Autre'
        };
        
        cart.push(cartItem);
        console.log(`? Added ${product.nom_produit} to cart`, cartItem);
    }
    
    // Save cart to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    console.log('?? Cart saved to localStorage');
    
    // Update cart count
    updateCartCount();
    
    // Show success notification
    showNotification(`${product.nom_produit} ajouté au panier ?`, 'success');
}

// Animate add to cart button
function animateAddToCartButton(button) {
    const btn = button.closest('button');
    if (!btn) return;
    
    const originalHTML = btn.innerHTML;
    const originalClass = btn.className;
    
    btn.innerHTML = '<i class="fas fa-check me-2"></i>Ajouté!';
    btn.className = 'btn btn-success w-100 rounded-pill';
    btn.disabled = true;
    
    setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.className = originalClass;
        btn.disabled = false;
    }, 1500);
}

// Toggle favorite
function toggleFavorite(button, productId) {
    const icon = button.querySelector('i');
    const isFavorite = icon.classList.contains('fas');
    
    if (isFavorite) {
        icon.classList.remove('fas');
        icon.classList.add('far');
        removeFavorite(productId);
    } else {
        icon.classList.add('fas');
        icon.classList.remove('far');
        addFavorite(productId);
    }
}

// Add to favorites
function addFavorite(productId) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    if (!favorites.includes(productId)) {
        favorites.push(productId);
        localStorage.setItem('favorites', JSON.stringify(favorites));
        showNotification('Ajouté aux favoris', 'info');
    }
}

// Remove from favorites
function removeFavorite(productId) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    favorites = favorites.filter(id => id !== productId);
    localStorage.setItem('favorites', JSON.stringify(favorites));
    showNotification('Retiré des favoris', 'info');
}

// Load and apply favorites
function loadFavorites() {
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    favorites.forEach(id => {
        const button = document.querySelector(`button[onclick="toggleFavorite(this, ${id})"]`);
        if (button) {
            const icon = button.querySelector('i');
            if (icon) {
                icon.classList.remove('far');
                icon.classList.add('fas');
            }
        }
    });
}

// Update cart count badges
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const cartBadges = document.querySelectorAll('.cart-badge, #sidebarCartCount');
    cartBadges.forEach(badge => {
        badge.textContent = totalItems;
        if (totalItems > 0) {
            badge.style.display = 'flex';
            badge.classList.add('pulse');
            setTimeout(() => badge.classList.remove('pulse'), 600);
        } else {
            badge.style.display = 'none';
        }
    });
}

// Show notification
function showNotification(message, type = 'info') {
    // Create toast notification
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} position-fixed top-0 end-0 m-3 shadow-lg fade show`;
    toast.style.zIndex = '9999';
    toast.style.minWidth = '250px';
    toast.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'} me-2"></i>
            <span>${message}</span>
            <button type="button" class="btn-close ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Logout function
function logout() {
    // Clear all authentication data
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('currentUser');
    
    // Redirect to login
    window.location.href = 'login.html';
}
