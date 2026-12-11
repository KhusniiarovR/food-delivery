
/* ==============================
   Authentication Configuration
============================== */

const USERS_STORAGE_KEY = "food-house-users";
const SESSION_STORAGE_KEY = "food-house-session";

const VALID_ROLES = ["customer", "staff", "admin"];

/* ==============================
   Storage Helpers
============================== */

function getUsers() {
    try {
        const users = JSON.parse(
            localStorage.getItem(USERS_STORAGE_KEY)
        );

        return Array.isArray(users) ? users : [];
    } catch {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(
        USERS_STORAGE_KEY,
        JSON.stringify(users)
    );
}

function getSessionId() {
    return localStorage.getItem(SESSION_STORAGE_KEY);
}

/* ==============================
   Demo Accounts
============================== */

function initializeDemoAccounts() {
    const users = getUsers();

    const demoAccounts = [
        {
            first_name: "Admin",
            last_name: "User",
            email: "admin@foodhouse.test",
            phone: "",
            password: "admin123",
            role: "admin"
        },
        {
            first_name: "Staff",
            last_name: "User",
            email: "staff@foodhouse.test",
            phone: "",
            password: "staff123",
            role: "staff"
        }
    ];

    let changed = false;

    demoAccounts.forEach(account => {
        const exists = users.some(
            user => user.email === account.email
        );

        if (!exists) {
            users.push({
                id: crypto.randomUUID(),
                ...account,
                created_at: new Date().toISOString()
            });

            changed = true;
        }
    });

    if (changed) {
        saveUsers(users);
    }
}

/* ==============================
   Current User
============================== */

function getCurrentUser() {
    const sessionId = getSessionId();

    if (!sessionId) {
        return null;
    }

    return getUsers().find(
        user => user.id === sessionId
    ) || null;
}

function isAuthenticated() {
    return getCurrentUser() !== null;
}

function hasRole(...roles) {
    const user = getCurrentUser();

    return user !== null && roles.includes(user.role);
}

/* ==============================
   Registration
============================== */

function register(userData) {
    const users = getUsers();

    const email = userData.email.trim().toLowerCase();

    if (users.some(user => user.email === email)) {
        return {
            success: false,
            message: "An account with this email already exists."
        };
    }

    if (!userData.password || userData.password.length < 6) {
        return {
            success: false,
            message: "Password must contain at least 6 characters."
        };
    }

    const newUser = {
        id: crypto.randomUUID(),
        first_name: userData.first_name.trim(),
        last_name: userData.last_name.trim(),
        email,
        phone: userData.phone.trim(),
        password: userData.password,
        role: "customer",
        created_at: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    return {
        success: true,
        user: newUser
    };
}

/* ==============================
   Login
============================== */

function login(email, password) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = getUsers().find(
        user =>
            user.email === normalizedEmail &&
            user.password === password
    );

    if (!user) {
        return {
            success: false,
            message: "Invalid email or password."
        };
    }

    localStorage.setItem(SESSION_STORAGE_KEY, user.id);

    return {
        success: true,
        user
    };
}

/* ==============================
   Logout
============================== */

function logout() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
}

/* ==============================
   User Role Management
============================== */

function updateUserRole(userId, newRole) {
    const currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can change user roles."
        };
    }

    if (!VALID_ROLES.includes(newRole)) {
        return {
            success: false,
            message: "Invalid role."
        };
    }

    const users = getUsers();
    const targetUser = users.find(user => user.id === userId);

    if (!targetUser) {
        return {
            success: false,
            message: "User not found."
        };
    }

    if (currentUser.id === userId) {
        return {
            success: false,
            message: "You cannot change your own role."
        };
    }

    targetUser.role = newRole;
    saveUsers(users);

    return {
        success: true,
        user: targetUser
    };
}

/* ==============================
   Public API
============================== */

window.Auth = {
    getUsers,
    getCurrentUser,
    isAuthenticated,
    hasRole,
    register,
    login,
    logout,
    updateUserRole
};

/* ==============================
   Initialization
============================== */

initializeDemoAccounts();


/* ==============================
   Authentication Forms
============================== */

document.addEventListener("DOMContentLoaded", () => {
    // Login form
    const loginForm = document.getElementById("login-form");

    if (loginForm) {
        loginForm.addEventListener("submit", event => {
            event.preventDefault();

            const formData = new FormData(loginForm);

            const result = login(
                formData.get("email"),
                formData.get("password")
            );

            if (!result.success) {
                alert(result.message);
                return;
            }

            if (result.user.role === "customer") {
                window.location.href = "index.html";
            } else {
                window.location.href = "../staff/index.html";
            }
        });
    }

    // Registration form
    const registerForm = document.getElementById("register-form");

    if (registerForm) {
        registerForm.addEventListener("submit", event => {
            event.preventDefault();

            const formData = new FormData(registerForm);

            const password = formData.get("password");
            const confirmPassword = formData.get("confirm_password");

            if (password !== confirmPassword) {
                alert("Passwords do not match.");
                return;
            }

            const result = register({
                first_name: formData.get("first_name"),
                last_name: formData.get("last_name"),
                email: formData.get("email"),
                phone: formData.get("phone"),
                password
            });

            if (!result.success) {
                alert(result.message);
                return;
            }

            alert("Registration successful! You can now log in.");
            window.location.href = "login.html";
        });
    }
});
