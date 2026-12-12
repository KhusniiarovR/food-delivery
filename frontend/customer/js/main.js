
/* ==============================
   Application Initialization
============================== */

document.addEventListener("DOMContentLoaded", async () => {
    const profileLink = document.getElementById("profile-link");

    try {
        const [apiCategories, apiProducts] = await Promise.all([
            API.request("/categories/"),
            API.request("/products/")
        ]);

        const categories = apiCategories.map(category => ({
            id: Number(category.id),
            name: category.name,
            isAvailable: category.is_active
        }));

        const products = apiProducts.map(product => ({
            id: Number(product.id),
            categoryId: Number(product.category_id),
            name: product.name,
            description: product.description || "",
            price: Number(product.price),
            icon: "🍽️",
            imageUrl: product.image_url,
            isAvailable: product.is_available
        }));

        Menu.setData(categories, products);

        initMenu();
        initCart();

    } catch (error) {
        console.error("Failed to initialize menu:", error);

        document.getElementById("products-grid").innerHTML = `
            <p class="empty-message">
                Failed to load menu. Please refresh the page.
            </p>
        `;
    }

    try {
        const currentUser = await Auth.getCurrentUser();

        if (currentUser) {
            profileLink.href = "profile.html";
            profileLink.textContent = "My Account";
        } else {
            profileLink.href = "login.html";
            profileLink.textContent = "Login";
        }
    } catch (error) {
        console.error("Failed to load current user:", error);

        profileLink.href = "login.html";
        profileLink.textContent = "Login";
    }
});
