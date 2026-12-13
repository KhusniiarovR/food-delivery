/* ==============================
   Menu State
============================== */

let selectedCategory = null;
let searchQuery = "";


/* ==============================
   DOM Elements
============================== */

const categoryList = document.getElementById("category-list");
const productsGrid = document.getElementById("products-grid");

const categoryTitle = document.getElementById("category-title");
const productsCount = document.getElementById("products-count");

const searchInput = document.getElementById("search-input");


/* ==============================
   Utility Functions
============================== */

function escapeHTML(value) {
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

function formatPrice(price) {
    return new Intl.NumberFormat("ru-RU").format(price) + " сом";
}


/* ==============================
   Render Categories
============================== */

function renderCategories() {
    const availableCategories = categories.filter(
        category => category.isAvailable !== false
    );

    const visibleCategories = [
        { id: null, name: "All Items" },
        ...availableCategories
    ];

    categoryList.innerHTML = visibleCategories.map(category => {
        const isActive = selectedCategory === category.id;

        return `
            <button
                type="button"
                class="category-item ${isActive ? "active" : ""}"
                data-category-id="${category.id ?? "all"}"
            >
                ${escapeHTML(category.name)}
            </button>
        `;
    }).join("");
}


/* ==============================
   Filter Products
============================== */

function getFilteredProducts() {
    return products.filter(product => {

        const category = categories.find(
            item => item.id === product.categoryId
        );

        const isProductAvailable = product.isAvailable !== false;
        const isCategoryAvailable =
            category && category.isAvailable !== false;

        const matchesCategory =
            selectedCategory === null ||
            product.categoryId === selectedCategory;

        const query = searchQuery.toLowerCase();

        const matchesSearch =
            product.name.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query);

        return (
            isProductAvailable &&
            isCategoryAvailable &&
            matchesCategory &&
            matchesSearch
        );
    });
}


/* ==============================
   Render Products
============================== */

function renderProducts() {
    const filteredProducts = getFilteredProducts();

    const selectedCategoryData = categories.find(
        category => category.id === selectedCategory
    );

    categoryTitle.textContent =
        selectedCategoryData?.name ?? "All Items";

    productsCount.textContent =
        `${filteredProducts.length} products available`;

    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = `
            <p class="empty-message">
                No products found.
            </p>
        `;

        return;
    }

    productsGrid.innerHTML = filteredProducts.map(product => `
        <article class="product-card">

		${product.imageUrl ? `
		    <img
			class="product-card__image"
			src="${escapeHTML(product.imageUrl)}"
			alt="${escapeHTML(product.name)}"
			loading="lazy"
			onerror="this.replaceWith(Object.assign(document.createElement('div'), {
			    className: 'product-card__image product-card__image-placeholder',
			    textContent: '🍽'
			}))"
		    >
		` : `
		    <div class="product-card__image product-card__image-placeholder">
			${escapeHTML(product.icon || "🍽")}
		    </div>
		`}

            <div class="product-card__content">

                <h3 class="product-card__name">
                    ${escapeHTML(product.name)}
                </h3>

                <p class="product-card__description">
                    ${escapeHTML(product.description)}
                </p>

                <div class="product-card__footer">

                    <span class="product-card__price">
                        ${formatPrice(product.price)}
                    </span>

                    <button
                        type="button"
                        class="product-card__add"
                        data-product-id="${product.id}"
                    >
                        + Add
                    </button>

                </div>

            </div>

        </article>
    `).join("");
}


/* ==============================
   Event Listeners
============================== */

function initMenuEvents() {

    // Category selection
    categoryList.addEventListener("click", event => {
        const button = event.target.closest("[data-category-id]");

        if (!button) {
            return;
        }

        const categoryId = button.dataset.categoryId;

        selectedCategory =
            categoryId === "all" ? null : Number(categoryId);

        renderCategories();
        renderProducts();
    });


    // Product search
    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim();

        renderProducts();
    });


    // Add product to cart
    productsGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-product-id]");

        if (!button) {
            return;
        }

        const productId = Number(button.dataset.productId);

        window.dispatchEvent(
            new CustomEvent("cart:add", {
                detail: { productId }
            })
        );
    });
}


/* ==============================
   Initialize Menu
============================== */

function initMenu() {
    selectedCategory = null;

    renderCategories();
    renderProducts();

    initMenuEvents();
}
