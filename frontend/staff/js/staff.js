
document.addEventListener("DOMContentLoaded", async () => {
    const totalOrders = document.getElementById("total-orders");
    const pendingOrders = document.getElementById("pending-orders");
    const totalProducts = document.getElementById("total-products");
    const totalCategories = document.getElementById("total-categories");
    const recentOrders = document.getElementById("recent-orders");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    function formatDate(dateString) {
        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-US", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function formatStatus(status) {
        const labels = {
            pending: "Pending",
            accepted: "Accepted",
            preparing: "Preparing",
            ready: "Ready",
            delivering: "Delivering",
            delivered: "Delivered",
            cancelled: "Cancelled"
        };

        return labels[status] || "Unknown";
    }

    function renderRecentOrders(orders) {
        const latestOrders = [...orders]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 10);

        if (latestOrders.length === 0) {
            recentOrders.innerHTML = "<p>No orders yet.</p>";
            return;
        }

        recentOrders.innerHTML = latestOrders.map(order => {
            const status = escapeHTML(order.status || "unknown");
            const id = escapeHTML(order.id);
            const date = escapeHTML(formatDate(order.created_at));
            const amount = Number(order.total_amount);
            const total = Number.isFinite(amount)
                ? `$${amount.toFixed(2)}`
                : "$0.00";

            return `
                <div class="dashboard-order">
                    <div>
                        <strong>#${id}</strong>
                        <span>${date}</span>
                    </div>

                    <span class="order-status order-status--${status}">
                        ${escapeHTML(formatStatus(order.status))}
                    </span>

                    <strong>${total}</strong>
                </div>
            `;
        }).join("");
    }

    try {
        const [orders, products, categories] = await Promise.all([
            API.request("/orders/"),
            API.request("/products/"),
            API.request("/categories/")
        ]);

        totalOrders.textContent = orders.length;
        pendingOrders.textContent = orders.filter(
            order => order.status === "pending"
        ).length;
        totalProducts.textContent = products.length;
        totalCategories.textContent = categories.length;

        renderRecentOrders(orders);
    } catch (error) {
        console.error("Failed to load dashboard:", error);

        recentOrders.innerHTML = `
            <p>Could not load dashboard data. Please try again.</p>
        `;
    }
});
