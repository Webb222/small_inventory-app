// Check authentication
requireAuth(['worker', 'depot']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

let selectedImageBase64 = null;
let pendingProductData = null; // Store product data for confirmation

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadProducts();
    setupEventListeners();
    setupSummaryModal();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
    
    // Update labels based on location type
    const isDepot = user.locationName && 
                    (user.locationName.toLowerCase().includes('depot') || 
                     user.locationName.toLowerCase().includes('ido shop'));
    
    if (isDepot) {
        document.getElementById('quantityLabel').textContent = 'Initial Quantity (Cartons)';
        document.getElementById('minStockLabel').textContent = 'Reorder Level (Min Stock in Cartons)';
        document.getElementById('minStockHint').textContent = 'Alert when carton stock drops below this level';
    } else {
        document.getElementById('quantityLabel').textContent = 'Initial Quantity (Pieces)';
        document.getElementById('minStockLabel').textContent = 'Reorder Level (Min Stock in Pieces)';
        document.getElementById('minStockHint').textContent = 'Alert when piece stock drops below this level';
    }
}

function setupEventListeners() {
    // Auto-generate SKU when category changes
    document.getElementById('productCategory').addEventListener('change', generateSKU);
    
    // Auto-suggest product name when fields change
    document.getElementById('productBrand').addEventListener('change', suggestProductName);
    document.getElementById('productCategory').addEventListener('change', suggestProductName);
    document.getElementById('productLiters').addEventListener('input', suggestProductName);
    
    // Calculate total pieces when quantity or units per carton changes
    document.getElementById('productQuantity').addEventListener('input', updateTotalPieces);
    document.getElementById('unitsPerCarton').addEventListener('input', updateTotalPieces);
    
    // Image file selection
    document.getElementById('productImage').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            // Check file size (max 2MB)
            if (file.size > 2 * 1024 * 1024) {
                alert('Image file is too large! Please choose an image under 2MB.');
                e.target.value = '';
                return;
            }

            // Read and preview image
            const reader = new FileReader();
            reader.onload = function(event) {
                selectedImageBase64 = event.target.result;
                document.getElementById('previewImg').src = selectedImageBase64;
                document.getElementById('imagePreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    // Form submit
    document.getElementById('addStockForm').addEventListener('submit', function(e) {
        e.preventDefault();
        showProductSummary(); // Show summary instead of saving directly
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', function() {
        document.getElementById('addStockForm').reset();
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('productSKU').value = '';
        selectedImageBase64 = null;
    });

    // Note: Logout button uses inline onclick handler in HTML
}

function suggestProductName() {
    const brand = document.getElementById('productBrand').value;
    const category = document.getElementById('productCategory').value;
    const liters = document.getElementById('productLiters').value;
    
    // Only suggest if user hasn't manually typed something
    const nameInput = document.getElementById('productName');
    
    if (brand && category && liters) {
        const suggestion = `${brand} ${category} ${liters}L`;
        // Update placeholder, don't force change actual value
        nameInput.placeholder = `e.g., ${suggestion}`;
    }
}

async function generateSKU() {
    const category = document.getElementById('productCategory').value;
    
    if (!category) {
        document.getElementById('productSKU').value = '';
        return;
    }
    
    // Get location prefix based on user location ID
    const locationPrefixes = {
        1: 'OTN',  // Otun Ekiti
        2: 'IKR',  // Ikere Ekiti
        3: 'ADO',  // Ado Ekiti
        4: 'OYE'   // Oye Ekiti
    };
    
    const locationPrefix = locationPrefixes[userLocation] || 'LOC';
    
    // Get category prefix (first 3 letters)
    const categoryPrefix = category.substring(0, 3).toUpperCase();
    
    // Count existing products in this category at this location
    const allProducts = await getProducts();
    const products = allProducts.filter(p => 
        p.location_id === userLocation && 
        p.category === category
    );
    
    // Generate sequential number (pad with zeros)
    const sequenceNumber = String(products.length + 1).padStart(3, '0');
    
    // Final SKU format: LOCATION-CATEGORY-NUMBER (e.g., OTN-ENG-001)
    const sku = `${locationPrefix}-${categoryPrefix}-${sequenceNumber}`;
    
    document.getElementById('productSKU').value = sku;
}

function updateTotalPieces() {
    const quantity = parseInt(document.getElementById('productQuantity').value) || 0;
    const unitsPerCarton = parseInt(document.getElementById('unitsPerCarton').value) || 12;
    const totalPieces = quantity * unitsPerCarton;
    
    document.getElementById('totalPieces').textContent = totalPieces.toLocaleString();
    
    // Update quantity hint based on user location
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const isDepot = user.locationName && 
                    (user.locationName.toLowerCase().includes('depot') || 
                     user.locationName.toLowerCase().includes('ido shop'));
    
    const quantityHint = document.getElementById('quantityHint');
    if (isDepot) {
        quantityHint.textContent = `${quantity} cartons = ${totalPieces.toLocaleString()} pieces total`;
    } else {
        quantityHint.textContent = `${quantity} pieces`;
    }
}


async function loadProducts() {
    const allProducts = await getProducts();
    const products = allProducts
        .filter(p => p.location_id === userLocation)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const grid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-tertiary);">
                <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p>No products added yet. Add your first product above!</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = products.map(product => {
        const stockStatus = product.quantity === 0 ? 'Out of Stock' : 
                           product.quantity <= product.reorderLevel ? 'Low Stock' : 
                           'In Stock';
        const stockClass = product.quantity === 0 ? 'danger' : 
                          product.quantity <= product.reorderLevel ? 'warning' : 
                          'success';
        
        return `
            <div class="product-card" style="background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; transition: var(--transition);">
                <div class="product-image" style="width: 100%; height: 140px; overflow: hidden; background: var(--bg-tertiary);">
                    <img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; object-position: center 30%;">
                </div>
                <div style="padding: 0.65rem; background: var(--bg-secondary);">
                    <h4 style="margin: 0 0 0.3rem 0; font-size: 0.85rem; color: var(--text-primary); font-weight: 600; line-height: 1.2;">${product.name}</h4>
                    <p style="margin: 0 0 0.25rem 0; font-size: 0.7rem; color: var(--text-secondary);">
                        <i class="fas fa-barcode" style="font-size: 0.65rem;"></i> ${product.sku}
                    </p>
                    <p style="margin: 0 0 0.4rem 0; font-size: 0.7rem; color: var(--text-secondary);">
                        <i class="fas fa-folder" style="font-size: 0.65rem;"></i> ${product.category}
                    </p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.4rem; padding-top: 0.4rem; border-top: 1px solid var(--border);">
                        <div>
                            <p style="margin: 0; font-size: 0.6rem; color: var(--text-secondary); text-transform: uppercase;">Price</p>
                            <p style="margin: 0.15rem 0 0 0; font-size: 0.85rem; font-weight: 700; color: var(--primary);">₦${product.price.toLocaleString('en-NG')}</p>
                        </div>
                        <div style="text-align: right;">
                            <p style="margin: 0; font-size: 0.6rem; color: var(--text-secondary); text-transform: uppercase;">Stock</p>
                            <p style="margin: 0.15rem 0 0 0; font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">${product.quantity}</p>
                        </div>
                    </div>
                    <div style="margin-top: 0.4rem;">
                        <span class="badge badge-${stockClass}" style="display: inline-block; padding: 0.2rem 0.5rem; border-radius: 12px; font-size: 0.6rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px;">
                            ${stockStatus}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Add hover effect
    document.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-4px)';
            this.style.boxShadow = 'var(--shadow-lg)';
        });
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
}


// Setup summary modal event listeners
function setupSummaryModal() {
    const modal = document.getElementById('productSummaryModal');
    const closeBtn = document.getElementById('closeSummaryModal');
    const editBtn = document.getElementById('editSummaryBtn');
    const confirmBtn = document.getElementById('confirmSaveBtn');
    
    // Close modal
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
        pendingProductData = null;
    });
    
    // Edit - close modal and return to form
    editBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    // Confirm and save
    confirmBtn.addEventListener('click', async () => {
        if (pendingProductData) {
            modal.style.display = 'none';
            await saveProduct(pendingProductData);
        }
    });
    
    // Close on overlay click
    modal.querySelector('.modal-overlay').addEventListener('click', () => {
        modal.style.display = 'none';
        pendingProductData = null;
    });
}

// Show product summary modal
function showProductSummary() {
    const productName = document.getElementById('productName').value.trim();
    const productSKU = document.getElementById('productSKU').value.trim() || 'Auto-generated';
    const oilType = document.getElementById('oilType').value;
    const productBrand = document.getElementById('productBrand').value;
    const productCategory = document.getElementById('productCategory').value;
    const productLiters = parseFloat(document.getElementById('productLiters').value);
    const productPrice = parseFloat(document.getElementById('productPrice').value);
    const productUnitType = document.getElementById('productUnitType').value;
    const productQuantity = parseInt(document.getElementById('productQuantity').value);
    const unitsPerCarton = parseInt(document.getElementById('unitsPerCarton').value);
    const productMinStock = parseInt(document.getElementById('productMinStock').value);
    
    // Validate all required fields
    if (!productName || !oilType || !productBrand || !productCategory || 
        isNaN(productLiters) || isNaN(productPrice) || isNaN(productQuantity)) {
        alert('Please fill in all required fields correctly');
        return;
    }
    
    // Validate liters range
    if (productLiters < 1 || productLiters > 25) {
        alert('Volume must be between 1L and 25L');
        return;
    }
    
    // Calculate total pieces
    const totalPieces = productQuantity * unitsPerCarton;
    
    // Store product data for confirmation
    pendingProductData = {
        name: productName,
        sku: productSKU,
        oil_type: oilType,
        brand: productBrand,
        category: productCategory,
        liters: productLiters,
        price: productPrice,
        unit_type: productUnitType,
        quantity: productQuantity,
        units_per_carton: unitsPerCarton,
        reorder_level: productMinStock,
        total_pieces: totalPieces
    };
    
    // Update summary modal content
    document.getElementById('summaryProductName').textContent = productName;
    document.getElementById('summarySKU').textContent = productSKU;
    document.getElementById('summaryOilType').textContent = oilType;
    document.getElementById('summaryBrand').textContent = productBrand;
    document.getElementById('summaryCategory').textContent = productCategory;
    document.getElementById('summaryLiters').textContent = `${productLiters}L`;
    document.getElementById('summaryQuantity').textContent = productQuantity.toLocaleString();
    document.getElementById('summaryTotalPieces').textContent = totalPieces.toLocaleString();
    document.getElementById('summaryPrice').textContent = `₦${productPrice.toLocaleString('en-NG', {minimumFractionDigits: 2})}`;
    
    // Show modal
    document.getElementById('productSummaryModal').style.display = 'flex';
}

// Save product (called after confirmation)
async function saveProduct(productData) {
    const confirmBtn = document.getElementById('confirmSaveBtn');
    const editBtn = document.getElementById('editSummaryBtn');
    const originalText = confirmBtn.innerHTML;
    
    // Disable both buttons and show loading state
    confirmBtn.disabled = true;
    editBtn.disabled = true;
    confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    confirmBtn.style.opacity = '0.7';
    confirmBtn.style.cursor = 'not-allowed';
    
    try {
        // Auto-generate SKU if needed
        let sku = productData.sku;
        if (sku === 'Auto-generated') {
            await generateSKU();
            sku = document.getElementById('productSKU').value.trim();
        }

        // Check if SKU already exists
        const products = await getProducts();
        if (products.some(p => p.sku === sku)) {
            alert('A product with this SKU already exists!');
            document.getElementById('productSummaryModal').style.display = 'none';
            return;
        }

        // Create new product object for API
        const newProduct = {
            name: productData.name,
            sku: sku,
            oil_type: productData.oil_type,
            brand: productData.brand,
            category: productData.category,
            liters: productData.liters,
            price: productData.price,
            unit_type: productData.unit_type,
            quantity: productData.quantity,
            units_per_carton: productData.units_per_carton,
            reorder_level: productData.reorder_level,
            image: selectedImageBase64 || 'https://via.placeholder.com/400x300?text=No+Image',
            location_id: userLocation
        };

        // Save product to database via API
        console.log('💾 Saving product to database:', newProduct);
        const savedProduct = await window.ProductsAPI.create(newProduct);
        console.log('✅ Product saved successfully:', savedProduct);

        // Log activity
        await addActivityLog('product_add', `Added new product: ${productData.name}`, {
            sku: sku,
            oil_type: productData.oil_type,
            brand: productData.brand,
            category: productData.category,
            liters: productData.liters,
            quantity: productData.quantity,
            price: productData.price
        });

        // Close modal
        document.getElementById('productSummaryModal').style.display = 'none';

        // Show success message
        alert(`✅ Product added successfully!\n\n${productData.name}\n${productData.brand} - ${productData.category}\n${productData.liters}L - ₦${productData.price.toLocaleString()}`);

        // Reset form and reload
        document.getElementById('addStockForm').reset();
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('productSKU').value = '';
        selectedImageBase64 = null;
        pendingProductData = null;
        await loadProducts();
    } catch (error) {
        console.error('❌ Failed to save product:', error);
        alert('Failed to save product. Please try again.');
        document.getElementById('productSummaryModal').style.display = 'none';
    } finally {
        // Re-enable buttons
        confirmBtn.disabled = false;
        editBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
        confirmBtn.style.opacity = '1';
        confirmBtn.style.cursor = 'pointer';
    }
}
