
document.addEventListener("DOMContentLoaded", async () => {
    const profileForm = document.getElementById("staff-profile-form");

    const firstNameInput = document.getElementById("profile-first-name");
    const lastNameInput = document.getElementById("profile-last-name");
    const emailInput = document.getElementById("profile-email");
    const phoneInput = document.getElementById("profile-phone");

    const profileName = document.getElementById("staff-profile-name");
    const profileRole = document.getElementById("staff-profile-role");
    const profileAvatar = document.querySelector(".staff-profile-avatar");

    let currentUser;

    try {
        currentUser = await Auth.getCurrentUser();

        if (!currentUser || !["staff", "admin"].includes(currentUser.role)) {
            window.location.href = "../customer/login.html";
            return;
        }

        updateProfileDisplay(currentUser);

        firstNameInput.value = currentUser.first_name || "";
        lastNameInput.value = currentUser.last_name || "";
        emailInput.value = currentUser.email || "";
        phoneInput.value = currentUser.phone || "";
    } catch (error) {
        console.error("Failed to load profile:", error);
        alert("Failed to load profile information.");
        return;
    }

    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const profileData = {
            first_name: firstNameInput.value.trim(),
            last_name: lastNameInput.value.trim(),
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim() || null
        };

        try {
            const updatedUser = await API.request("/auth/me", {
                method: "PATCH",
                body: profileData
            });

            currentUser = updatedUser;

            firstNameInput.value = updatedUser.first_name || "";
            lastNameInput.value = updatedUser.last_name || "";
            emailInput.value = updatedUser.email || "";
            phoneInput.value = updatedUser.phone || "";

            updateProfileDisplay(updatedUser);
            updateHeaderDisplay(updatedUser);

            alert("Profile updated successfully.");
        } catch (error) {
            console.error("Failed to update profile:", error);
            alert(error.message || "Failed to update profile.");
        }
    });

    function updateProfileDisplay(user) {
        const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();

        profileName.textContent = fullName || user.email;
        profileRole.textContent = user.role === "admin" ? "Administrator" : "Staff";
        profileAvatar.textContent = user.first_name?.charAt(0).toUpperCase() || "?";
    }

    function updateHeaderDisplay(user) {
        const userBlock = document.querySelector(".staff-header__user");

        if (!userBlock) return;

        const avatar = userBlock.querySelector(".staff-header__avatar");
        const name = userBlock.querySelector("strong");

        const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();

        if (avatar) {
            avatar.textContent = user.first_name?.charAt(0).toUpperCase() || "?";
        }

        if (name) {
            name.textContent = fullName || user.email;
        }
    }
});
