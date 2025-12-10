// Content security and validation rules
const ALLOWED_CATEGORIES = ['produit_seul', 'manufacturee_seul'];

// Keywords that indicate inappropriate/adult content
const ADULT_CONTENT_KEYWORDS = [
    'adult', 'xxx', 'porn', 'sex', 'drugs', 'weapon', 'cigarette', 'alcohol'
];

// Keywords that indicate non-Liqui Moly products
const NON_LIQUI_MOLY_KEYWORDS = [
    'toyota', 'mercedes', 'bmw', 'food', 'clothes', 'shoes', 'phone', 'computer',
    'furniture', 'jewelry', 'watch', 'book', 'toy', 'game', 'music', 'movie'
];

class ContentSecurityBot {
    static validateProduct(productData) {
        // Check category
        if (!ALLOWED_CATEGORIES.includes(productData.category)) {
            throw new Error('Catégorie non valide. Seuls les produits Liqui Moly sont autorisés.');
        }

        // Convert text to lowercase for checking
        const textToCheck = `${productData.title} ${productData.description}`.toLowerCase();

        // Check for adult content
        if (ADULT_CONTENT_KEYWORDS.some(keyword => textToCheck.includes(keyword))) {
            throw new Error('Contenu interdit (+18) détecté. Publication refusée.');
        }

        // Check if product appears to be non-Canadian-Oil (message tweak)
        if (NON_LIQUI_MOLY_KEYWORDS.some(keyword => textToCheck.includes(keyword))) {
            throw new Error('Impossible de vendre ce produit. Seuls les produits Canadian Oil sont autorisés.');
        }

        // Title content requirement removed — any valid title is allowed

        return true;
    }
}

window.ContentSecurityBot = ContentSecurityBot;