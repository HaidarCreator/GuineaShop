// Global user state (cart removed per request)
let currentUser = null;

// Category images fade animation
function setupCategoryAnimation() {
    const categories = document.querySelectorAll('.category');
    
    categories.forEach(category => {
        category.addEventListener('mouseenter', () => {
            const image = category.querySelector('.category-image');
            image.style.transition = 'transform 0.5s ease';
            image.style.transform = 'scale(1.1)';
        });
        
        category.addEventListener('mouseleave', () => {
            const image = category.querySelector('.category-image');
            image.style.transform = 'scale(1)';
        });
    });
}

// Mobile navigation functionality
function setupMobileNav() {
    const navItems = document.querySelectorAll('.mobile-nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
        });
    });
}

// Listen for the top admin code input and toggle admin mode.
function setupAdminCodeListener() {
    const topAdminInput = document.getElementById('top-admin-code');
    if (!topAdminInput) return;

    const ADMIN_SECRET = '54894961'; // same secret used in products.js

    function evaluateAdminCode() {
        const entered = (topAdminInput.value || '').trim();
        if (entered && entered === ADMIN_SECRET) {
            localStorage.setItem('isAdmin', '1');
        } else {
            localStorage.removeItem('isAdmin');
        }
        // Re-render products to update which actions are visible
        if (window.productModule && typeof window.productModule.renderProducts === 'function') {
            window.productModule.renderProducts();
            updateProductCounts();
        }
    }

    // Evaluate on input and when focus is lost, so admin can type code and see immediate effect
    topAdminInput.addEventListener('input', evaluateAdminCode);
    topAdminInput.addEventListener('blur', evaluateAdminCode);
}

// Modal functionality
function setupModals() {
    const loginModal = document.getElementById('login-modal');
    const productModal = document.getElementById('product-modal');
    const profileIcon = document.getElementById('profile-icon');
    const sellProductLink = document.getElementById('sell-product-link');
    const topAdminInput = document.getElementById('top-admin-code');
    const closeBtns = document.querySelectorAll('.close');
    
    // Open login modal when profile icon is clicked
    profileIcon.addEventListener('click', (e) => {
        e.preventDefault();
        loginModal.style.display = 'block';
    });
    
    // Open product modal when sell product link is clicked
    sellProductLink.addEventListener('click', (e) => {
        e.preventDefault();
        
        // if not logged in, ask to login (selling requires login)
        if (!currentUser) {
            loginModal.style.display = 'block';
            alert('Veuillez vous connecter pour vendre des produits');
            return;
        }
        
        // copy top admin code into product modal admin-code field for convenience
        if (topAdminInput) {
            const productAdminInput = document.getElementById('admin-code');
            if (productAdminInput) productAdminInput.value = topAdminInput.value || '';
        }
        
        productModal.style.display = 'block';
    });
    
    // Close modals when X is clicked
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            loginModal.style.display = 'none';
            productModal.style.display = 'none';
        });
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === loginModal) {
            loginModal.style.display = 'none';
        }
        if (e.target === productModal) {
            productModal.style.display = 'none';
        }
    });
}

// Tab functionality for login/register
function setupTabsFunctionality() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            
            // Remove active class from all buttons and contents
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Add active class to clicked button and corresponding content
            btn.classList.add('active');
            
            if (tabId === 'my-products') {
                // Render my products when tab is selected
                window.productModule.renderMyProducts();
                document.getElementById('my-products-tab').classList.add('active');
            } else if (tabId === 'new-product') {
                document.getElementById('new-product-tab').classList.add('active');
            } else {
                document.getElementById(`${tabId}-tab`).classList.add('active');
            }
        });
    });
}

// Handle login form submission
function setupLoginFunctionality() {
    const loginForm = document.getElementById('login-form');
    
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        
        // Simple validation
        if (!email || !password) {
            alert('Please fill in all fields');
            return;
        }
        
        // Simulate login (in a real app, this would be an API call)
        currentUser = {
            email: email,
            name: email.split('@')[0]
        };
        
        alert(`Welcome back, ${currentUser.name}!`);
        document.getElementById('login-modal').style.display = 'none';
        
        // Update UI to show logged in state
        updateUIForLoggedInUser();
    });
}

// Handle registration form submission
function setupRegisterFunctionality() {
    const registerForm = document.getElementById('register-form');
    
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;
        
        // Simple validation
        if (!name || !email || !password || !confirmPassword) {
            alert('Please fill in all fields');
            return;
        }
        
        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }
        
        // Simulate registration (in a real app, this would be an API call)
        currentUser = {
            name: name,
            email: email
        };
        
        alert(`Welcome, ${currentUser.name}! Your account has been created.`);
        document.getElementById('login-modal').style.display = 'none';
        
        // Update UI to show logged in state
        updateUIForLoggedInUser();
    });
}

// Update UI elements to reflect logged in state
function updateUIForLoggedInUser() {
    if (currentUser) {
        // Update profile icon or add a username display
        document.getElementById('profile-icon').innerHTML = `<i class="bi bi-person-check"></i>`;
    }
}

// Function to render my products in the modal
async function renderMyProducts() {
    window.productModule.renderMyProducts();
}

// Update updateProductCounts function with better error handling 
async function updateProductCounts() {
    try {
        const allProducts = await window.productModule.getAllProducts();
        // safe current username retrieval
        const currentUsername = room?.party?.client?.username || (window.currentUser && window.currentUser.name) || null;
        const myProducts = currentUsername ? allProducts.filter(p => p.username === currentUsername) : [];

        // Update counts with null checks
        const myProductCount = document.getElementById('my-product-count');
        const productCount = document.querySelector('.product-count');

        if (myProductCount) {
            myProductCount.textContent = myProducts.length;
        }

        if (productCount) {
            productCount.textContent = `(${allProducts.length} products)`;
        }
    } catch (error) {
        console.error('Error updating product counts:', error);
    }
}

// Update search functionality
function setupSearch() {
    const searchInput = document.querySelector('.search-bar input');
    const searchButton = document.querySelector('.search-bar button');

    async function performSearch() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        
        if (searchTerm === '') {
            await window.productModule.renderProducts(); // Show all products if search is empty
            return;
        }

        const allProducts = await window.productModule.getAllProducts();
        const filteredProducts = allProducts.filter(product => {
            return (
                (product.title?.toLowerCase().includes(searchTerm) || false) ||
                (product.description?.toLowerCase().includes(searchTerm) || false) ||
                (product.category?.toLowerCase().includes(searchTerm) || false)
            );
        });

        await window.productModule.renderProducts(filteredProducts);
    }

    searchButton.addEventListener('click', (e) => {
        e.preventDefault();
        performSearch();
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSearch();
        }
    });
}

function setupCategoryFiltering() {
    const categories = document.querySelectorAll('.category');
    
    categories.forEach(category => {
        category.addEventListener('click', async () => {
            const categoryName = category.querySelector('h3').textContent.toLowerCase();
            
            const allProducts = await window.productModule.getAllProducts();
            const filteredProducts = allProducts.filter(product => {
                return product.category.toLowerCase() === categoryName;
            });

            await window.productModule.renderProducts(filteredProducts);
            
            // Visual feedback
            categories.forEach(cat => cat.classList.remove('active'));
            category.classList.add('active');
        });
    });
}

// Initial load of products
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.productModule.renderProducts();
        setupCategoryAnimation();
        setupMobileNav();
        setupAdminCodeListener();
        setupModals();
        setupTabsFunctionality();
        setupLoginFunctionality();
        setupRegisterFunctionality();
        setupSearch();
        setupCategoryFiltering();
        await updateProductCounts();
        window.productModule.setupProductSubmissionFunctionality();
    } catch (error) {
        console.error('Error during initialization:', error);
    }
});