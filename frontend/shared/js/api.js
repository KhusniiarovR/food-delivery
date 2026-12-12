
const API_BASE_URL = "http://127.0.0.1:8000";
const TOKEN_STORAGE_KEY = "food-house-access-token";

const API = {
    getToken() {
        return localStorage.getItem(TOKEN_STORAGE_KEY);
    },

    setToken(token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    },

    clearToken() {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    },

    async request(path, options = {}) {
        const headers = new Headers(options.headers || {});

        const token = this.getToken();

        if (token) {
            headers.set("Authorization", `Bearer ${token}`);
        }

        let body = options.body;

        if (
            body &&
            typeof body === "object" &&
            !(body instanceof URLSearchParams) &&
            !(body instanceof FormData)
        ) {
            headers.set("Content-Type", "application/json");
            body = JSON.stringify(body);
        }

        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers,
            body
        });

        if (response.status === 204) {
            return null;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const error = new Error(
                data?.detail || "An unexpected API error occurred."
            );

            error.status = response.status;
            throw error;
        }

        return data;
    }
};

window.API = API;
