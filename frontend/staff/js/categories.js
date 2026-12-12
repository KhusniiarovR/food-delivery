/* ==============================
   DOM Elements
============================== */

const categoriesList = document.getElementById("categories-list");
const categoriesEmpty = document.getElementById("categories-empty");
const searchInput = document.getElementById("categories-search");

/* Category Modal */

const addCategoryButton = document.getElementById("add-category-button");
const categoryModal = document.getElementById("category-modal");
const categoryModalTitle = document.getElementById("category-modal-title");

const closeCategoryModalButton = document.getElementById("close-category-modal");
const cancelCategoryModalButton = document.getElementById("cancel-category-modal");

const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");


/* ==============================
   Categories State
============================== */

let allCategories = [];
let allProducts = [];
let searchQuery = "";
let editingCategoryId = null;


/* ==============================
   Utility Functions
============================== */

function escapeCategoryHTML(value) {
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
        categoryId: Number(product.category_id)
    };
}

async function loadCategoriesPage() {
    try {
        const [apiCategories, apiProducts] = await Promise.all([
            API.request("/categories/"),
            API.request("/products/")
        ]);

        allCategories = apiCategories.map(mapApiCategory);
        allProducts = apiProducts.map(mapApiProduct);

        renderCategories();
    } catch (error) {
        console.error("Failed to load categories:", error);
        alert("Failed to load categories. Please try again.");
    }
}


/* ==============================
   Category Modal
============================== */

function openCategoryModal(category = null) {
    categoryForm.reset();

    if (category) {
        editingCategoryId = category.id;
        categoryModalTitle.textContent = "Edit Category";
        categoryNameInput.value = category.name;
    } else {
        editingCategoryId = null;
        categoryModalTitle.textContent = "Add Category";
    }

    categoryModal.classList.remove("hidden");
    categoryNameInput.focus();
}

function closeCategoryModal() {
    categoryModal.classList.add("hidden");
    categoryForm.reset();
    editingCategoryId = null;
}


/* ==============================
   Category Form
============================== */

async function handleCategoryFormSubmit(event) {
    event.preventDefault();

    const name = categoryNameInput.value.trim();

    if (!name) {
        alert("Category name cannot be empty.");
        return;
    }

    // Prevent duplicate names
    const duplicateExists = allCategories.some(category =>
        category.name.toLowerCase() === name.toLowerCase() &&
        category.id !== editingCategoryId
    );

    if (duplicateExists) {
        alert("A category with this name already exists.");
        return;
    }

	try {
	    if (editingCategoryId !== null) {
		const updatedCategory = await API.request(
		    `/categories/${editingCategoryId}`,
		    {
			method: "PATCH",
			body: { name }
		    }
		);

		allCategories = allCategories.map(category =>
		    category.id === editingCategoryId
			? mapApiCategory(updatedCategory)
			: category
		);
	    } else {
		const createdCategory = await API.request("/categories/", {
		    method: "POST",
		    body: { name }
		});

		allCategories.push(mapApiCategory(createdCategory));
	    }
	} catch (error) {
	    console.error("Failed to save category:", error);
	    alert(error.message || "Failed to save category.");
	    return;
	}

    renderCategories();
    closeCategoryModal();
}


/* ==============================
   Filter Categories
============================== */

function getFilteredCategories() {
    return allCategories.filter(category =>
        category.name.toLowerCase().includes(searchQuery)
    );
}


/* ==============================
   Render Categories
============================== */

function renderCategories() {
    const filteredCategories = getFilteredCategories();

    categoriesList.innerHTML = "";

    if (filteredCategories.length === 0) {
        categoriesEmpty.hidden = false;
        return;
    }

    categoriesEmpty.hidden = true;

    categoriesList.innerHTML = filteredCategories.map(category => {
	const productsCount = allProducts.filter(
	    product => product.categoryId === category.id
	).length;

        return `
            <article class="management-card">

                <div class="management-card__content">

			<div class="management-card__header">
			    <h3>${escapeCategoryHTML(category.name)}</h3>

			    <span class="management-status ${
				category.isAvailable === false
				    ? "management-status--unavailable"
				    : "management-status--available"
			    }">
				${category.isAvailable === false ? "Not Available" : "Available"}
			    </span>
			</div>

                    <div class="management-card__details">
                        <span>
                            ${productsCount} ${productsCount === 1 ? "product" : "products"}
                        </span>
                    </div>

                </div>

		<div class="management-card__actions">
		    <button
			type="button"
			class="button button--secondary"
			data-action="edit"
			data-category-id="${category.id}"
		    >
			Edit
		    </button>

		    <button
			type="button"
			class="button button--secondary"
			data-action="toggle"
			data-category-id="${category.id}"
		    >
			${category.isAvailable === false ? "Enable" : "Disable"}
		    </button>

		    <button
			type="button"
			class="button button--secondary"
			data-action="delete"
			data-category-id="${category.id}"
		    >
			Delete
		    </button>
		</div>

            </article>
        `;
    }).join("");
}


/* ==============================
   Event Listeners
============================== */

function initCategoryEvents() {

    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderCategories();
    });

    // Open modal for adding a category
    addCategoryButton.addEventListener("click", () => {
        openCategoryModal();
    });

    // Close modal
    closeCategoryModalButton.addEventListener("click", closeCategoryModal);
    cancelCategoryModalButton.addEventListener("click", closeCategoryModal);

    // Close modal when clicking outside
    categoryModal.addEventListener("click", event => {
        if (event.target === categoryModal) {
            closeCategoryModal();
        }
    });

    // Close modal with Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !categoryModal.classList.contains("hidden")) {
            closeCategoryModal();
        }
    });

    categoryForm.addEventListener("submit", handleCategoryFormSubmit);

	/* ==============================
	   Delete Category
	============================== */

	async function deleteCategory(categoryId) {
	    const category = allCategories.find(
		item => item.id === categoryId
	    );

	    if (!category) return;

		const productsCount = allProducts.filter(
		    product => product.categoryId === categoryId
		).length;

	    if (productsCount > 0) {
		alert(
		    `Cannot delete "${category.name}". ` +
		    `This category contains ${productsCount} products.`
		);
		return;
	    }

	    const confirmed = confirm(
		`Are you sure you want to delete "${category.name}"?`
	    );

	    if (!confirmed) return;

		try {
		    await API.request(`/categories/${categoryId}`, {
			method: "DELETE"
		    });

		    allCategories = allCategories.filter(
			item => item.id !== categoryId
		    );

		    renderCategories();
		} catch (error) {
		    console.error("Failed to delete category:", error);
		    alert(error.message || "Failed to delete category.");
		}
	}

	categoriesList.addEventListener("click", async event => {
	    const button = event.target.closest("button[data-action]");

	    if (!button) return;

	    const categoryId = Number(button.dataset.categoryId);
	    const action = button.dataset.action;

	    if (action === "edit") {
		const category = allCategories.find(
		    item => item.id === categoryId
		);

		if (!category) return;

		openCategoryModal(category);
	    }

		if (action === "toggle") {
		    const category = allCategories.find(
			item => item.id === categoryId
		    );

		    if (!category) return;

		    try {
			const updatedCategory = await API.request(
			    `/categories/${categoryId}`,
			    {
				method: "PATCH",
				body: {
				    is_active: category.isAvailable === false
				}
			    }
			);

			allCategories = allCategories.map(item =>
			    item.id === categoryId
				? mapApiCategory(updatedCategory)
				: item
			);

			renderCategories();
		    } catch (error) {
			console.error("Failed to update category status:", error);
			alert(error.message || "Failed to update category status.");
		    }
		}

		if (action === "delete") {
		    deleteCategory(categoryId);
		}
	});
}


/* ==============================
   Initialize Categories Page
============================== */

function initCategoriesPage() {
    initCategoryEvents();
    loadCategoriesPage();
}

initCategoriesPage();
