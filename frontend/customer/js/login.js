document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");

    if (!loginForm) {
        return;
    }

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const formData = new FormData(loginForm);

        const email = formData.get("email");
        const password = formData.get("password");

        try {
            const user = await Auth.login(email, password);

            if (user.role === "customer") {
                window.location.href = "index.html";
            } else {
                window.location.href = "../staff/index.html";
            }
        } catch (error) {
            alert(error.message);
        }
    });
});
