// Mokpokpo Frontend Logic
// API_URL is defined in auth.js

document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    checkAuth();
    initScrollEffects();
    initNavbarAnimation();
    
    // Handle login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        handleLogin(loginForm);
    }
    
    // Handle register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        handleRegister(registerForm);
    }
});

// Navbar scroll animation
function initNavbarAnimation() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

// Scroll animations for elements
function initScrollEffects() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // Observe feature cards and product cards
    document.querySelectorAll('.feature-card, .card-product, .stat-item').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
}

function handleLogin(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('loginError');
        const errorMessage = document.getElementById('errorMessage');
        const submitBtn = form.querySelector('button[type="submit"]');
        
        // Reset error and loading state
        if (errorDiv) errorDiv.classList.add('d-none');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Connexion en cours...';
        }

        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Login successful, saving token');
                localStorage.setItem('token', data.access_token);
                
                // Fetch and save user info immediately
                try {
                    const userResponse = await fetch(`${API_URL}/auth/me`, {
                        headers: {
                            'Authorization': `Bearer ${data.access_token}`
                        }
                    });
                    
                    if (userResponse.ok) {
                        const user = await userResponse.json();
                        localStorage.setItem('currentUser', JSON.stringify(user));
                        console.log('User info saved:', user.email);
                    }
                } catch (error) {
                    console.error('Error fetching user info:', error);
                }
                
                // Success animation
                if (submitBtn) {
                    submitBtn.classList.remove('btn-primary');
                    submitBtn.classList.add('btn-success');
                    submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="me-2"><polyline points="20 6 9 17 4 12"></polyline></svg>Connexion réussie!';
                }
                
                setTimeout(() => {
                    // Redirect based on user role
                    if (user.role === 'GEST_COMMERCIAL') {
                        window.location.href = 'commercial-dashboard.html';
                    } else if (user.role === 'GEST_STOCK') {
                        window.location.href = 'stock-dashboard.html';
                    } else {
                        window.location.href = 'dashboard.html';
                    }
                }, 1000);
            } else {
                const data = await response.json();
                if (errorDiv) {
                    const msg = errorMessage || errorDiv;
                    msg.textContent = data.detail || 'Identifiant ou mot de passe incorrect';
                    errorDiv.classList.remove('d-none');
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            if (errorDiv) {
                const msg = errorMessage || errorDiv;
                msg.textContent = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
                errorDiv.classList.remove('d-none');
            }
        } finally {
            if (submitBtn && !submitBtn.classList.contains('btn-success')) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Se connecter';
            }
        }
    });
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const badges = document.querySelectorAll('.cart-badge');
    badges.forEach(badge => {
        badge.textContent = cartCount;
        badge.style.display = cartCount === 0 ? 'none' : 'flex';
    });
}

// Simple authentication check placeholder
function checkAuth() {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    const currentUserSession = sessionStorage.getItem('currentUser');
    const currentUserLocal = localStorage.getItem('currentUser');
    const currentUser = currentUserSession ? JSON.parse(currentUserSession) : (currentUserLocal ? JSON.parse(currentUserLocal) : null);
    
    const authLinks = document.getElementById('auth-links');
    const userLinks = document.getElementById('user-links');
    
    if (authLinks && userLinks) {
        if (token && currentUser) {
            authLinks.classList.add('d-none');
            userLinks.classList.remove('d-none');
            
            // Load user name if available
            const userNameDisplay = document.getElementById('userNameDisplay');
            if (userNameDisplay) {
                userNameDisplay.textContent = currentUser.prenom || 'Mon Compte';
            }
        } else {
            authLinks.classList.remove('d-none');
            userLinks.classList.add('d-none');
        }
    }
}

// Add logout function
function logout() {
    // Clear all auth data
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    
    // Redirect to home
    window.location.href = 'index.html';
}

function handleRegister(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const firstName = document.getElementById('firstName').value;
        const lastName = document.getElementById('lastName').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const typeSelect = document.getElementById('type');
        const type = typeSelect ? typeSelect.value : 'client';
        
        const errorDiv = document.getElementById('registerError');
        const submitBtn = form.querySelector('button[type="submit"]');

        const roleMapping = {
            'client': 'CLIENT',
            'commercial': 'GEST_COMMERCIAL',
            'stock': 'GEST_STOCK'
        };

        if (errorDiv) errorDiv.classList.add('d-none');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Inscription...';
        }

        const payload = {
            nom: lastName,
            prenom: firstName,
            email: email,
            mot_de_passe: password,
            role: roleMapping[type] || 'CLIENT'
        };

        try {
            const response = await fetch(`${API_URL}/utilisateurs/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                window.location.href = 'login.html';
            } else {
                const data = await response.json();
                if (errorDiv) {
                    errorDiv.textContent = data.detail || 'Erreur lors de l\'inscription';
                    errorDiv.classList.remove('d-none');
                }
            }
        } catch (error) {
            console.error('Registration error:', error);
            if (errorDiv) {
                errorDiv.textContent = 'Impossible de contacter le serveur.';
                errorDiv.classList.remove('d-none');
            }
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'S\'inscrire';
            }
        }
    });
}


