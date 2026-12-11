/* ==============================
   DOM Elements
============================== */

const productsList = document.getElementById("products-list");
const productsEmpty = document.getElementById("products-empty");

const searchInput = document.getElementById("products-search");
const categoryFilter = document.getElementById("products-category-filter");
const availabilityFilter = document.getElementById("products-availability-filter");

const addProductButton = document.getElementById("add-product-button");

/* Product Modal */

const productModal = document.getElementById("product-modal");
const productModalTitle = document.getElementById("product-modal-title");
const closeProductModalButton = document.getElementById("close-product-modal");
const cancelProductModalButton = document.getElementById("cancel-product-modal");

const productForm = document.getElementById("product-form");
const productNameInput = document.getElementById("product-name");
const productDescriptionInput = document.getElementById("product-description");
const productCategoryInput = document.getElementById("product-category");
const productPriceInput = document.getElementById("product-price");
const productIconInput = document.getElementById("product-icon");


/* ==============================
   Products State
============================== */

let allProducts = Menu.getProducts();
let allCategories = Menu.getCategories();

let searchQuery = "";
let selectedCategory = "all";
let selectedAvailability = "all";

let editingProductId = null;

/* ==============================
   Utility Functions
============================== */

function escapeProductHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function formatProductPrice(price) {
    return new Intl.NumberFormat("ru-RU").format(price) + " сом";
}

function getCategoryName(categoryId) {
    const category = allCategories.find(
        item => item.id === categoryId
    );

    return category ? category.name : "Unknown category";
}


/* ==============================
   Product Modal
============================== */

function populateProductCategorySelect() {
    productCategoryInput.innerHTML = `
        <option value="">Select category</option>
        ${allCategories.map(category => `
            <option value="${category.id}">
                ${escapeProductHTML(category.name)}
            </option>
        `).join("")}
    `;
}

function openProductModal(product = null) {
    productForm.reset();

    if (product) {
        editingProductId = product.id;
        productModalTitle.textContent = "Edit Product";

        productNameInput.value = product.name;
        productDescriptionInput.value = product.description;
        productCategoryInput.value = String(product.categoryId);
        productPriceInput.value = product.price;
        productIconInput.value = product.icon || "";
    } else {
        editingProductId = null;
        productModalTitle.textContent = "Add Product";
    }

    productModal.classList.remove("hidden");
    productNameInput.focus();
}

function closeProductModal() {
    productModal.classList.add("hidden");
    productForm.reset();
    editingProductId = null;
}


function handleProductFormSubmit(event) {
    event.preventDefault();

    const name = productNameInput.value.trim();
    const description = productDescriptionInput.value.trim();
    const categoryId = Number(productCategoryInput.value);
    const price = Number(productPriceInput.value);
    const icon = productIconInput.value.trim() || "🍽️";

    // Validate category
    const categoryExists = allCategories.some(
        category => category.id === categoryId
    );

    if (!categoryExists) {
        alert("Please select a valid category.");
        return;
    }

    // Validate price
    if (!Number.isFinite(price) || price <= 0) {
        alert("Price must be greater than zero.");
        return;
    }

    if (editingProductId !== null) {
        // Update existing product
        allProducts = allProducts.map(product => {
            if (product.id !== editingProductId) {
                return product;
            }

            return {
                ...product,
                name,
                description,
                categoryId,
                price,
                icon
            };
        });
    } else {
        // Create new product
        const newId = allProducts.length > 0
            ? Math.max(...allProducts.map(product => product.id)) + 1
            : 1;

        const newProduct = {
            id: newId,
            name,
            description,
            categoryId,
            price,
            icon,
            isAvailable: true
        };

        allProducts.push(newProduct);
    }

    Menu.saveProducts(allProducts);

    renderProducts();
    closeProductModal();
}


/* ==============================
   Filter Products
============================== */

function getFilteredProducts() {
    return allProducts.filter(product => {

        const matchesSearch =
            product.name.toLowerCase().includes(searchQuery) ||
            product.description.toLowerCase().includes(searchQuery);

        const matchesCategory =
            selectedCategory === "all" ||
            product.categoryId === Number(selectedCategory);

        const isAvailable = product.isAvailable !== false;

        const matchesAvailability =
            selectedAvailability === "all" ||
            (selectedAvailability === "available" && isAvailable) ||
            (selectedAvailability === "unavailable" && !isAvailable);

        return (
            matchesSearch &&
            matchesCategory &&
            matchesAvailability
        );
    });
}


/* ==============================
   Render Products
============================== */

function renderProducts() {
    const filteredProducts = getFilteredProducts();

    productsList.innerHTML = "";

    if (filteredProducts.length === 0) {
        productsEmpty.hidden = false;
        return;
    }

    productsEmpty.hidden = true;

    productsList.innerHTML = filteredProducts.map(product => {
        const categoryName = getCategoryName(product.categoryId);
        const isAvailable = product.isAvailable !== false;

        return `
            <article class="management-card">

                <div class="management-card__content">

                    <div class="management-card__header">
                        <h3>${escapeProductHTML(product.name)}</h3>

                        <span class="management-status ${
                            isAvailable
                                ? "management-status--available"
                                : "management-status--unavailable"
                        }">
                            ${isAvailable ? "Available" : "Unavailable"}
                        </span>
                    </div>

                    <p class="management-card__description">
                        ${escapeProductHTML(product.description)}
                    </p>

                    <div class="management-card__details">
                        <span>${escapeProductHTML(categoryName)}</span>
                        <strong>${formatProductPrice(product.price)}</strong>
                    </div>

                </div>

                <div class="management-card__actions">
                    <button
                        type="button"
                        class="button button--secondary"
                        data-action="edit"
                        data-product-id="${product.id}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="button button--secondary"
                        data-action="toggle"
                        data-product-id="${product.id}"
                    >
                        ${isAvailable ? "Disable" : "Enable"}
                    </button>
                </div>

            </article>
        `;
    }).join("");
}


/* ==============================
   Populate Category Filter
============================== */

function populateCategoryFilter() {
    categoryFilter.innerHTML = `
        <option value="all">All categories</option>
        ${allCategories.map(category => `
            <option value="${category.id}">
                ${escapeProductHTML(category.name)}
            </option>
        `).join("")}
    `;
}


/* ==============================
   Event Listeners
============================== */

function initProductEvents() {

    // Search
    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderProducts();
    });

    // Category filter
    categoryFilter.addEventListener("change", () => {
        selectedCategory = categoryFilter.value;
        renderProducts();
    });

    // Availability filter
    availabilityFilter.addEventListener("change", () => {
        selectedAvailability = availabilityFilter.value;
        renderProducts();
    });

    // Open modal for adding a product
    addProductButton.addEventListener("click", () => {
        openProductModal();
    });

    // Close modal
    closeProductModalButton.addEventListener("click", closeProductModal);
    cancelProductModalButton.addEventListener("click", closeProductModal);

    // Close modal when clicking outside
    productModal.addEventListener("click", event => {
        if (event.target === productModal) {
            closeProductModal();
        }
    });

    // Close modal with Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !productModal.classList.contains("hidden")) {
            closeProductModal();
        }
    });

    // Populate categories in the modal
    populateProductCategorySelect();

    productForm.addEventListener("submit", handleProductFormSubmit);

	productsList.addEventListener("click", event => {
	    const button = event.target.closest("button[data-action='edit']");

	    if (!button) return;

	    const productId = Number(button.dataset.productId);

	    const product = allProducts.find(
		item => item.id === productId
	    );

	    if (!product) return;

	    openProductModal(product);
	});

	productsList.addEventListener("click", event => {
	    const button = event.target.closest("button[data-action='toggle']");

	    if (!button) return;

	    const productId = Number(button.dataset.productId);

	    allProducts = allProducts.map(product => {
		if (product.id !== productId) {
		    return product;
		}

		return {
		    ...product,
		    isAvailable: product.isAvailable === false
		};
	    });

	    Menu.saveProducts(allProducts);
	    renderProducts();
	});
}


/* ==============================
   Initialize Products Page
============================== */

function initProductsPage() {
    populateCategoryFilter();
    renderProducts();
    initProductEvents();
}

initProductsPage();
