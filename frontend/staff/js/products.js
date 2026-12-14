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
const productImageUrlInput = document.getElementById("product-image-url");


/* ==============================
   Products State
============================== */

let allProducts = [];
let allCategories = [];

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


function mapApiCategory(category) {
    return {
        id: Number(category.id),
        name: category.name,
        isAvailable: category.is_active
    };
}

function mapApiProduct(product) {
    return {
        id: Number(product.id),
        categoryId: Number(product.category_id),
        name: product.name,
        description: product.description || "",
        price: Number(product.price),
        icon: "🍽",
        imageUrl: product.image_url,
        isAvailable: product.is_available
    };
}


async function loadProductsPage() {
    try {
        const [apiCategories, apiProducts] = await Promise.all([
            API.request("/categories/"),
            API.request("/products/")
        ]);

        allCategories = apiCategories.map(mapApiCategory);
        allProducts = apiProducts.map(mapApiProduct);

        populateCategoryFilter();
        populateProductCategorySelect();
        renderProducts();

    } catch (error) {
        console.error("Failed to load products:", error);

        productsList.innerHTML = "";
        productsEmpty.hidden = false;
        productsEmpty.querySelector("h3").textContent =
            "Failed to load products";
        productsEmpty.querySelector("p").textContent =
            "Please refresh the page and try again.";
    }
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
        productImageUrlInput.value = product.imageUrl || "";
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


async function handleProductFormSubmit(event) {
    event.preventDefault();

    const name = productNameInput.value.trim();
    const description = productDescriptionInput.value.trim();
    const categoryId = Number(productCategoryInput.value);
    const price = Number(productPriceInput.value);
    const imageUrl = productImageUrlInput.value.trim();

    // Validate category
    const categoryExists = allCategories.some(
        category => category.id === categoryId
    );

    if (!categoryExists) {
        alert("Please select a valid category.");
        return;
    }

    // Validate price
    if (!Number.isFinite(price) || price < 0) {
	alert("Price cannot be negative.");
        return;
    }

	try {
	    const productData = {
		name,
		description,
		category_id: categoryId,
		price,
		image_url: imageUrl || null
	    };

	    if (editingProductId !== null) {
		const updatedProduct = await API.request(
		    `/products/${editingProductId}`,
		    {
			method: "PATCH",
			body: productData
		    }
		);

		allProducts = allProducts.map(product =>
		    product.id === editingProductId
			? mapApiProduct(updatedProduct)
			: product
		);

	    } else {
		const createdProduct = await API.request(
		    "/products/",
		    {
			method: "POST",
			body: productData
		    }
		);

		allProducts.push(mapApiProduct(createdProduct));
	    }

	    renderProducts();
	    closeProductModal();

	} catch (error) {
	    console.error("Failed to save product:", error);
	    alert(error.message || "Failed to save product.");
	}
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

	productsList.addEventListener("click", async event => {
	    const button = event.target.closest("button[data-action='toggle']");

	    if (!button) return;

	    const productId = Number(button.dataset.productId);

	    const product = allProducts.find(
		item => item.id === productId
	    );

	    if (!product) return;

	    const newAvailability = !product.isAvailable;

	    try {
		const updatedProduct = await API.request(
		    `/products/${productId}`,
		    {
			method: "PATCH",
			body: {
			    is_available: newAvailability
			}
		    }
		);

		allProducts = allProducts.map(item =>
		    item.id === productId
			? mapApiProduct(updatedProduct)
			: item
		);

		renderProducts();

	    } catch (error) {
		console.error("Failed to update product availability:", error);
		alert(error.message || "Failed to update product availability.");
	    }
	});
}


/* ==============================
   Initialize Products Page
============================== */

function initProductsPage() {
    initProductEvents();
    loadProductsPage();
}

initProductsPage();
