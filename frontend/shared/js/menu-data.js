
/* ==============================
   Menu Data (Temporary)
============================== */

let categories = [
    { id: 1, name: "Burgers" },
    { id: 2, name: "Pizza" },
    { id: 3, name: "Salads" },
    { id: 4, name: "Desserts" },
    { id: 5, name: "Drinks" }
];

let products = [
    {
        id: 1,
        categoryId: 1,
        name: "Classic Burger",
        description: "Beef patty, cheese, lettuce and special sauce.",
        price: 450,
        icon: "🍔"
    },
    {
        id: 2,
        categoryId: 1,
        name: "Double Burger",
        description: "Two beef patties with cheddar cheese.",
        price: 590,
        icon: "🍔"
    },
    {
        id: 3,
        categoryId: 1,
        name: "Chicken Burger",
        description: "Crispy chicken, fresh vegetables and sauce.",
        price: 420,
        icon: "🍗"
    },
    {
        id: 4,
        categoryId: 2,
        name: "Pepperoni Pizza",
        description: "Mozzarella, pepperoni and tomato sauce.",
        price: 650,
        icon: "🍕"
    },
    {
        id: 5,
        categoryId: 2,
        name: "Four Cheese Pizza",
        description: "A combination of four delicious cheeses.",
        price: 720,
        icon: "🍕"
    },
    {
        id: 6,
        categoryId: 3,
        name: "Caesar Salad",
        description: "Chicken, lettuce, parmesan and Caesar dressing.",
        price: 380,
        icon: "🥗"
    },
    {
        id: 7,
        categoryId: 4,
        name: "Chocolate Cake",
        description: "Soft chocolate cake with rich cream.",
        price: 250,
        icon: "🍰"
    },
    {
        id: 8,
        categoryId: 5,
        name: "Cola",
        description: "Refreshing carbonated drink.",
        price: 100,
        icon: "🥤"
    }
];


/* ==============================
   Local Storage Initialization
============================== */

const PRODUCTS_STORAGE_KEY = "food-house-products";
const CATEGORIES_STORAGE_KEY = "food-house-categories";

function initializeMenuStorage() {
    const savedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    const savedCategories = localStorage.getItem(CATEGORIES_STORAGE_KEY);

    if (savedProducts === null) {
        localStorage.setItem(
            PRODUCTS_STORAGE_KEY,
            JSON.stringify(products)
        );
    } else {
        products = JSON.parse(savedProducts);
    }

    if (savedCategories === null) {
        localStorage.setItem(
            CATEGORIES_STORAGE_KEY,
            JSON.stringify(categories)
        );
    } else {
        categories = JSON.parse(savedCategories);
    }
}

initializeMenuStorage();


/* ==============================
   Public Menu API
============================== */

window.Menu = {
    getCategories() {
        return categories;
    },

    getProducts() {
        return products;
    },

    setData(newCategories, newProducts) {
        categories = newCategories;
        products = newProducts;
    },

    getProductById(productId) {
        return products.find(
            product => product.id === Number(productId)
        );
    },

    saveProducts(newProducts) {
        products = newProducts;

        localStorage.setItem(
            PRODUCTS_STORAGE_KEY,
            JSON.stringify(products)
        );
    },

    saveCategories(newCategories) {
        categories = newCategories;

        localStorage.setItem(
            CATEGORIES_STORAGE_KEY,
            JSON.stringify(categories)
        );
    }
};
