/* ==============================
   Application Initialization
============================== */

document.addEventListener("DOMContentLoaded", async () => {
    initMenu();

    const profileLink = document.getElementById("profile-link");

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
