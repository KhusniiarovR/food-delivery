
document.addEventListener("DOMContentLoaded", async () => {
    let currentUser;

    try {
        currentUser = await Auth.getCurrentUser();
    } catch (error) {
        console.error("Failed to verify administrator access:", error);
        window.location.replace("../customer/login.html");
        return;
    }

    if (!currentUser) {
        window.location.replace("../customer/login.html");
        return;
    }

    if (currentUser.role !== "admin") {
        window.location.replace("index.html");
        return;
    }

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
            role.textContent = "Administrator";
        }
    }
});
