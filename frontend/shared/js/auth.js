const Auth = {
    getToken() {
        return API.getToken();
    },

    async getCurrentUser() {
        if (!API.getToken()) {
            return null;
        }

        try {
            return await API.request("/auth/me");
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                API.clearToken();
                return null;
            }

            throw error;
        }
    },

    async isAuthenticated() {
        return (await this.getCurrentUser()) !== null;
    },

    async hasRole(...roles) {
        const user = await this.getCurrentUser();

        return user !== null && roles.includes(user.role);
    },

    async register(userData) {
        return API.request("/auth/register", {
            method: "POST",
            body: userData
        });
    },

    async login(email, password) {
        const formData = new URLSearchParams();

        formData.set("username", email.trim().toLowerCase());
        formData.set("password", password);

        const result = await API.request("/auth/login", {
            method: "POST",
            body: formData
        });

        API.setToken(result.access_token);

        return this.getCurrentUser();
    },

    logout() {
        API.clearToken();
    }
};

window.Auth = Auth;
