
document.addEventListener("DOMContentLoaded", async () => {
    let currentUser;

    try {
        currentUser = await Auth.getCurrentUser();
    } catch (error) {
        console.error("Failed to verify authentication:", error);
        alert("Unable to verify your session. Please try again.");
        return;
    }

    // Only staff and admins can access Staff Panel.
    if (!currentUser || !["staff", "admin"].includes(currentUser.role)) {
        window.location.href = "../customer/login.html";
        return;
    }

    // Update user information in the header.
    const userBlock = document.querySelector(".staff-header__user");

    if (userBlock) {
        const avatar = userBlock.querySelector(".staff-header__avatar");
        const name = userBlock.querySelector("strong");
        const role = userBlock.querySelector("span");

        const firstName = currentUser.first_name || "";
        const lastName = currentUser.last_name || "";
        const fullName = `${firstName} ${lastName}`.trim() || currentUser.email;

        if (avatar) {
            avatar.textContent = firstName.charAt(0).toUpperCase() || "?";
        }

        if (name) {
            name.textContent = fullName;
        }

        if (role) {
            role.textContent = currentUser.role === "admin" ? "Administrator" : "Staff";
        }
    }

    // Add Users navigation link for admins only.
    if (currentUser.role === "admin") {
        const staffNav = document.querySelector(".staff-nav");

        if (staffNav) {
            const usersLink = document.createElement("a");

            usersLink.href = "users.html";
            usersLink.className = "staff-nav__link";

            if (window.location.pathname.endsWith("/users.html")) {
                usersLink.classList.add("active");
            }

            usersLink.textContent = "Users";

            staffNav.appendChild(usersLink);
        }
    }

    // Add Logout button.
    const sidebarBottom = document.querySelector(".staff-sidebar__bottom");

    if (sidebarBottom) {
        const logoutButton = document.createElement("button");

        logoutButton.type = "button";
        logoutButton.className = "staff-nav__link";
        logoutButton.textContent = "Logout";

        logoutButton.addEventListener("click", () => {
            Auth.logout();
            window.location.href = "../customer/login.html";
        });

        sidebarBottom.appendChild(logoutButton);
    }
});
