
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

    const userInfo = document.getElementById("user-info");
    const loginLabel = document.getElementById("login-label");

    try {
        const currentUser = await Auth.getCurrentUser();

        const userAvatar = document.getElementById("user-avatar");
        const userName = document.getElementById("user-name");
        const userRole = document.getElementById("user-role");

        if (currentUser) {
            const firstName = currentUser.first_name || "";
            const lastName = currentUser.last_name || "";
            const fullName = `${firstName} ${lastName}`.trim()
                || currentUser.email;

            const roles = {
                customer: "Customer",
                staff: "Staff",
                admin: "Administrator"
            };

            if (userAvatar) {
                userAvatar.textContent =
                    firstName.charAt(0).toUpperCase()
                    || currentUser.email?.charAt(0).toUpperCase()
                    || "?";
            }

            if (userName) {
                userName.textContent = fullName;
            }

            if (userRole) {
                userRole.textContent =
                    roles[currentUser.role] || currentUser.role;
            }

            userInfo?.classList.remove("hidden");

            profileLink.href = ["staff", "admin"].includes(currentUser.role)
                ? "../staff/profile.html"
                : "profile.html";

            if (loginLabel) {
                loginLabel.classList.add("hidden");
            }
        } else {
            profileLink.href = "login.html";

            userInfo?.classList.add("hidden");

            if (loginLabel) {
                loginLabel.classList.remove("hidden");
            }
        }
    } catch (error) {
        console.error("Failed to load current user:", error);

        profileLink.href = "login.html";

	userInfo?.classList.add("hidden");

	if (loginLabel) {
            loginLabel.classList.remove("hidden");
	}
    }
});
