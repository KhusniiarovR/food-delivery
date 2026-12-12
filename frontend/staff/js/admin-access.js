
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
    }
});
