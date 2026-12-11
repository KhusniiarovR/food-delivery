document.addEventListener("DOMContentLoaded", () => {
    const currentUser = Auth.getCurrentUser();

    if (!currentUser) {
        window.location.replace("../customer/login.html");
        return;
    }

    if (currentUser.role !== "admin") {
        window.location.replace("index.html");
    }
});
