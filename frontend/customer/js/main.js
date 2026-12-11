
/* ==============================
   Application Initialization
============================== */

document.addEventListener("DOMContentLoaded", () => {
    initMenu();

    const profileLink = document.getElementById("profile-link");
    const currentUser = Auth.getCurrentUser();

    if (currentUser) {
        profileLink.href = "profile.html";
        profileLink.textContent = "My Account";
    } else {
        profileLink.href = "login.html";
        profileLink.textContent = "Login";
    }
});
