const room = new WebsimSocket();

let allProducts = [];
let editingProductId = null;

// Product categories (reduced to two)
const PRODUCT_CATEGORIES = {
    produit_seul: "Produit",
    manufacturee_seul: "Produit Manufacturée"
};

// Add extra security checks for image uploads
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Helper function to validate image file
function validateImageFile(file) {
    if (!file) return null; // image is optional
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return 'Veuillez télécharger uniquement des images JPG, PNG ou WebP';
    }
    if (file.size > MAX_IMAGE_SIZE) {
        return 'La taille de l\'image doit être inférieure à 5Mo';
    }
    return null;
}

// Secret admin code (kept in this file as requested). Keep this value private.
const ADMIN_SECRET = '54894961';

// Helper to check admin status
function isCurrentUserAdmin() {
    return localStorage.getItem('isAdmin') === '1';
}

// Improved validation helpers
function validateProductData(productData) {
    if (!productData.title || !productData.description || !productData.category || 
        !productData.price || !productData.quantity) {
        throw new Error('Tous les champs obligatoires doivent être remplis');
    }

    if (productData.price <= 0) {
        throw new Error('Le prix doit être supérieur à 0');
    }

    if (productData.quantity <= 0) {
        throw new Error('La quantité doit être supérieure à 0');
    }

    // Removed requirement that title must contain "Canadian Oil"
    return true;
}

// Function to render products
async function renderProducts(productsToRender = null) {
    const productContainer = document.getElementById('product-container');
    if (!productContainer) return;

    productContainer.innerHTML = '';

    try {
        if (!productsToRender) {
            allProducts = await room.collection('product').getList();
        } else {
            allProducts = productsToRender;
        }

        const productCountEl = document.querySelector('.product-count');
        if (productCountEl) {
            productCountEl.textContent = `(${allProducts.length} produits)`;
        }

        const adminMode = isCurrentUserAdmin();

        allProducts.forEach(product => {
            const productCard = document.createElement('div');
            productCard.classList.add('product-card');
            productCard.dataset.productId = product.id;

            // only admins can edit/delete products; cart removed
            const productActions = isCurrentUserAdmin() ?
                `<div class="product-actions">
                    <button class="add-to-wishlist"><i class="bi bi-heart"></i></button>
                    <button class="edit-product" data-id="${product.id}"><i class="bi bi-pencil"></i></button>
                    <button class="delete-product" data-id="${product.id}"><i class="bi bi-trash"></i></button>
                    <button class="order-product" data-id="${product.id}">Commander</button>
                 </div>` :
                `<div class="product-actions">
                    <button class="add-to-wishlist"><i class="bi bi-heart"></i></button>
                    <button class="order-product" data-id="${product.id}">Commander</button>
                 </div>`;

            const stars = '★'.repeat(5);
            const discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
            
            productCard.innerHTML = `
                <div class="product-image" style="background-image: url('${product.image}')">
                    ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
                </div>
                <div class="product-info">
                    <h3 class="product-title">
                        ${product.title}
                        <span class="seller-badge">Vendeur: ${product.username}</span>
                    </h3>
                    <div class="product-category">${PRODUCT_CATEGORIES[product.category] || product.category}</div>
                    <div class="product-price">
                        <span class="current-price">${parseFloat(product.price).toFixed(2)} GNF</span>
                        <span class="original-price">${parseFloat(product.originalPrice).toFixed(2)} GNF</span>
                        <span class="discount">-${discount}%</span>
                    </div>
                    <div class="rating">${stars} (5.0)</div>
                    <div class="quantity">En Stock: ${product.quantity || 0} unités</div>
                    ${productActions}
                </div>
            `;
            
            productContainer.appendChild(productCard);
        });
        
        setupProductActions();
        setupWishlistFunctionality();
        
        // Add edit and delete handlers only if admin
        if (!isCurrentUserAdmin()) return;
        
        document.querySelectorAll('.edit-product').forEach(button => {
            button.addEventListener('click', async (e) => {
                const productId = e.target.closest('.edit-product').dataset.id;
                editingProductId = productId;
                const product = allProducts.find(p => p.id === productId);
                
                // Switch to product modal and fill form
                document.getElementById('product-modal').style.display = 'block';
                document.getElementById('product-title').value = product.title;
                document.getElementById('product-description').value = product.description;
                document.getElementById('product-category').value = product.category;
                document.getElementById('product-price').value = product.price;
                document.getElementById('product-original-price').value = product.originalPrice;
                document.getElementById('product-quantity').value = product.quantity;
                
                // Show image preview
                const imagePreview = document.getElementById('image-preview');
                imagePreview.style.backgroundImage = `url(${product.image})`;
                imagePreview.classList.add('has-image');
            });
        });
        
        document.querySelectorAll('.delete-product').forEach(button => {
            button.addEventListener('click', async (e) => {
                if (confirm('Êtes-vous sûr de vouloir supprimer ce produit?')) {
                    const productId = e.target.closest('.delete-product').dataset.id;
                    try {
                        await room.collection('product').delete(productId);
                        renderProducts(); // Refresh the display
                    } catch (error) {
                        console.error('Erreur lors de la suppression du produit:', error);
                        alert('Erreur lors de la suppression du produit. Veuillez réessayer.');
                    }
                }
            });
        });

        // Order / Commander buttons (available for all users) - open WhatsApp with product details
        document.querySelectorAll('.order-product').forEach(button => {
            button.addEventListener('click', (e) => {
                const btn = e.target.closest('.order-product');
                const productId = btn.dataset.id;
                const product = allProducts.find(p => p.id === productId);
                const phone = '+224612844368';
                const text = product ? `Bonjour,%20je%20souhaite%20commander%20le%20produit%20:%20${encodeURIComponent(product.title)}%20(Ref:%20${productId})%20Prix:%20${product.price}%20GNF` : 'Bonjour,%20je%20souhaite%20passer%20une%20commande';
                const waUrl = `https://wa.me/${phone.replace(/\D/g,'')}?text=${text}`;
                window.open(waUrl, '_blank');
            });
        });
    } catch (error) {
        console.error('Erreur lors du rendu des produits:', error);
    }
}

// Add new function to handle product actions
function setupProductActions() {
    // Existing cart and wishlist functionality...
    setupWishlistFunctionality();
    
    // Add edit and delete handlers only if admin
    if (!isCurrentUserAdmin()) return;
    
    document.querySelectorAll('.edit-product').forEach(button => {
        button.addEventListener('click', async (e) => {
            const productId = e.target.closest('.edit-product').dataset.id;
            editingProductId = productId;
            const product = allProducts.find(p => p.id === productId);
            
            // Switch to product modal and fill form
            document.getElementById('product-modal').style.display = 'block';
            document.getElementById('product-title').value = product.title;
            document.getElementById('product-description').value = product.description;
            document.getElementById('product-category').value = product.category;
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-original-price').value = product.originalPrice;
            document.getElementById('product-quantity').value = product.quantity;
            
            // Show image preview
            const imagePreview = document.getElementById('image-preview');
            imagePreview.style.backgroundImage = `url(${product.image})`;
            imagePreview.classList.add('has-image');
        });
    });
    
    document.querySelectorAll('.delete-product').forEach(button => {
        button.addEventListener('click', async (e) => {
            if (confirm('Êtes-vous sûr de vouloir supprimer ce produit?')) {
                const productId = e.target.closest('.delete-product').dataset.id;
                try {
                    await room.collection('product').delete(productId);
                    renderProducts(); // Refresh the display
                } catch (error) {
                    console.error('Erreur lors de la suppression du produit:', error);
                    alert('Erreur lors de la suppression du produit. Veuillez réessayer.');
                }
            }
        });
    });

    // Order / Commander buttons (available for all users) - open WhatsApp with product details
    document.querySelectorAll('.order-product').forEach(button => {
        button.addEventListener('click', (e) => {
            const btn = e.target.closest('.order-product');
            const productId = btn.dataset.id;
            const product = allProducts.find(p => p.id === productId);
            const phone = '+224612844368';
            const text = product ? `Bonjour,%20je%20souhaite%20commander%20le%20produit%20:%20${encodeURIComponent(product.title)}%20(Ref:%20${productId})%20Prix:%20${product.price}%20GNF` : 'Bonjour,%20je%20souhaite%20passer%20une%20commande';
            const waUrl = `https://wa.me/${phone.replace(/\D/g,'')}?text=${text}`;
            window.open(waUrl, '_blank');
        });
    });
}

// Wishlist functionality
function setupWishlistFunctionality() {
    const wishlistButtons = document.querySelectorAll('.add-to-wishlist');
    
    wishlistButtons.forEach(button => {
        button.addEventListener('click', () => {
            button.classList.toggle('active');
            
            if (button.classList.contains('active')) {
                button.innerHTML = '<i class="bi bi-heart-fill"></i>';
                button.style.backgroundColor = '#ffdde1';
            } else {
                button.innerHTML = '<i class="bi bi-heart"></i>';
                button.style.backgroundColor = '';
            }
        });
    });
}

// Update setupProductSubmissionFunctionality with security validation
async function setupProductSubmissionFunctionality() {
    const productForm = document.getElementById('product-form');
    if (!productForm) return;

    // Setup image preview with error handling
    const productImage = document.getElementById('product-image');
    const imagePreview = document.getElementById('image-preview');
    
    if (productImage && imagePreview) {
        productImage.addEventListener('change', function() {
            const file = this.files[0];
            if (!file) return;

            const error = validateImageFile(file);
            if (error) {
                alert(error);
                this.value = '';
                imagePreview.style.backgroundImage = '';
                imagePreview.classList.remove('has-image');
                imagePreview.innerHTML = 'L\'aperçu sera affiché ici';
                return;
            }
            
            const reader = new FileReader();
            reader.onload = function(e) {
                imagePreview.style.backgroundImage = `url(${e.target.result})`;
                imagePreview.classList.add('has-image');
                imagePreview.innerHTML = '';
            };
            reader.onerror = function() {
                alert('Erreur lors de la lecture de l\'image');
                productImage.value = '';
            };
            reader.readAsDataURL(file);
        });
    }

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            const productData = {
                title: document.getElementById('product-title')?.value?.trim(),
                description: document.getElementById('product-description')?.value?.trim(),
                category: document.getElementById('product-category')?.value,
                price: parseFloat(document.getElementById('product-price')?.value || '0'),
                originalPrice: parseFloat(document.getElementById('product-original-price')?.value || '0'),
                quantity: parseInt(document.getElementById('product-quantity')?.value || '0', 10)
            };

            // Read admin code (optional). If it matches ADMIN_SECRET, enable override to bypass title rule.
            const enteredAdminCode = document.getElementById('admin-code')?.value?.trim();
            // Require correct admin code to publish products
            if (!enteredAdminCode || enteredAdminCode !== ADMIN_SECRET) {
                throw new Error('Code admin invalide ou manquant. La publication est réservée aux administrateurs.');
            }
            productData.adminOverride = true;
            // Persist admin status locally so admin actions are enabled
            localStorage.setItem('isAdmin', '1');

            // Validate basic product data
            validateProductData(productData);

            // Security validation
            try {
                window.ContentSecurityBot.validateProduct(productData);
            } catch (error) {
                alert(error.message);
                return;
            }

            // Handle image upload (image is optional)
            const imageFile = document.getElementById('product-image')?.files[0] || null;
            if (imageFile) {
                try {
                    productData.image = await window.websim.upload(imageFile);
                } catch (error) {
                    throw new Error('Erreur lors du téléchargement de l\'image. Veuillez réessayer.');
                }
            } else if (editingProductId) {
                const existingProduct = allProducts.find(p => p.id === editingProductId);
                if (existingProduct) {
                    productData.image = existingProduct.image;
                }
            } else {
                // If no image provided for a new product, use a neutral placeholder
                productData.image = productData.image || 'https://via.placeholder.com/600x400?text=No+Image';
            }

            // Save the product
            if (editingProductId) {
                await room.collection('product').update(editingProductId, productData);
                alert('Produit mis à jour avec succès!');
                editingProductId = null;
            } else {
                productData.badge = "New";
                await room.collection('product').create(productData);
                alert('Produit publié avec succès!');
            }

            // Reset form and UI
            productForm.reset();
            if (imagePreview) {
                imagePreview.style.backgroundImage = '';
                imagePreview.classList.remove('has-image');
                imagePreview.innerHTML = 'L\'aperçu sera affiché ici';
            }
            document.getElementById('product-modal').style.display = 'none';

            // Refresh displays
            await renderProducts();
            updateProductCounts();

        } catch (error) {
            alert(error.message || 'Une erreur s\'est produite. Veuillez réessayer.');
            console.error('Error submitting product:', error);
        }
    });

    // Subscribe to product updates
    try {
        room.collection('product').subscribe((products) => {
            if (Array.isArray(products)) {
                allProducts = products;
                renderProducts();
                updateProductCounts();
            }
        });
    } catch (error) {
        console.error('Error setting up product subscription:', error);
    }
}

// Update getAllProducts to return a promise that resolves with products
async function getAllProducts() {
    try {
        return await room.collection('product').getList() || [];
    } catch (error) {
        console.error('Error getting products:', error);
        return [];
    }
}

// Update the productModule export
const productModule = {
    renderProducts,
    getAllProducts,
    PRODUCT_CATEGORIES,
    setupProductSubmissionFunctionality,
    renderMyProducts: async () => {
        try {
            const myProductsList = document.getElementById('my-products-list');
            if (!myProductsList) return;

            const products = await getAllProducts();
            const currentUsername = room?.party?.client?.username || null;
            const myProducts = currentUsername ? products.filter(p => p.username === currentUsername) : [];

            myProductsList.innerHTML = '';

            myProducts.forEach(product => {
                const productItem = document.createElement('div');
                productItem.classList.add('my-product-item');
                // Only admins can see the delete button
                const showDelete = isCurrentUserAdmin();
                productItem.innerHTML = `
                    <div class="my-product-image" style="background-image: url('${product.image}')"></div>
                    <div class="my-product-info">
                        <h3>${product.title}</h3>
                        <p>Prix: ${product.price} GNF</p>
                        <p>Quantité: ${product.quantity || 0} unités</p>
                    </div>
                    <div class="my-product-actions">
                        <button class="edit-product" data-id="${product.id}">Modifier</button>
                        ${showDelete ? `<button class="delete-product" data-id="${product.id}">Supprimer</button>` : ''}
                    </div>
                `;
                myProductsList.appendChild(productItem);
            });

            // Update product counts
            const myProductCount = document.getElementById('my-product-count');
            if (myProductCount) {
                myProductCount.textContent = myProducts.length;
            }
        } catch (error) {
            console.error('Error rendering my products:', error);
        }
    }
};

// Set window.productModule before any calls to it
window.productModule = productModule;
window.cartItems = [];
window.room = room;