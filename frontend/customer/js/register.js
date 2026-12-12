
document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.getElementById("register-form");

    if (!registerForm) {
        return;
    }

    registerForm.addEventListener("submit", async event => {
        event.preventDefault();

        const formData = new FormData(registerForm);

        const password = formData.get("password");
        const confirmPassword = formData.get("confirm_password");

        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        const userData = {
            first_name: formData.get("first_name").trim(),
            last_name: formData.get("last_name").trim(),
            email: formData.get("email").trim().toLowerCase(),
            phone: formData.get("phone").trim() || null,
            password
        };

        try {
            await Auth.register(userData);

            alert("Registration successful! You can now log in.");
            window.location.href = "login.html";
        } catch (error) {
            alert(error.message);
        }
    });
});
