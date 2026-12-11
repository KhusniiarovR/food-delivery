
/* ==============================
   Orders Configuration
============================== */

const ORDERS_STORAGE_KEY = "food-house-orders";


/* ==============================
   Order Status Transitions
============================== */

const ORDER_STATUS_TRANSITIONS = {
    pending: ["accepted", "cancelled"],
    accepted: ["preparing", "cancelled"],
    preparing: ["ready", "cancelled"],
    ready: ["delivering", "cancelled"],
    delivering: ["delivered"],
    delivered: [],
    cancelled: []
};


/* ==============================
   DOM Elements
============================== */

const ordersList = document.getElementById("orders-list");
const ordersEmpty = document.getElementById("orders-empty");
const searchInput = document.getElementById("orders-search");
const statusFilter = document.getElementById("orders-status-filter");


/* ==============================
   Helpers
============================== */

function escapeOrderHTML(value) {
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

function getOrders() {
    try {
        const storedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
        const orders = storedOrders ? JSON.parse(storedOrders) : [];

        return Array.isArray(orders) ? orders : [];
    } catch (error) {
        console.error("Could not load orders:", error);
        return [];
    }
}

function formatOrderDate(dateString) {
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

function formatOrderStatus(status) {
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

function formatOrderTotal(total) {
    const amount = Number(total);

    if (!Number.isFinite(amount)) {
        return "$0.00";
    }

    return `$${amount.toFixed(2)}`;
}

function getDeliveryAddress(delivery) {
    if (!delivery) {
        return "No delivery address";
    }

    return [
        delivery.city,
        delivery.street,
        delivery.building,
        delivery.apartment
    ]
        .filter(Boolean)
        .join(", ") || "No delivery address";
}


/* ==============================
   Order Rendering
============================== */

function renderOrderCard(order) {
    const status = order.status || "unknown";
    const items = Array.isArray(order.items) ? order.items : [];

    const itemsSummary = items
        .map(item => {
            const name = escapeOrderHTML(item.name || "Unknown product");
            const quantity = Number(item.quantity) || 0;

            return `${name} × ${quantity}`;
        })
        .join(", ") || "No items";

    const address = escapeOrderHTML(
        getDeliveryAddress(order.delivery)
    );

    const paymentMethod = escapeOrderHTML(
        order.delivery?.paymentMethod || "Not specified"
    );

    const orderId = escapeOrderHTML(order.id);
    const orderDate = escapeOrderHTML(
        formatOrderDate(order.createdAt)
    );

	const availableTransitions =
	    ORDER_STATUS_TRANSITIONS[status] || [];

	const statusActionLabels = {
	    accepted: "Accept order",
	    preparing: "Start preparing",
	    ready: "Mark as ready",
	    delivering: "Start delivery",
	    delivered: "Mark as delivered",
	    cancelled: "Cancel order"
	};

	const statusActions = availableTransitions
	    .map(nextStatus => `
		<button
		    type="button"
		    class="button ${
			nextStatus === "cancelled"
			    ? "button--secondary"
			    : "button--primary"
		    } order-action"
		    data-order-id="${orderId}"
		    data-new-status="${nextStatus}"
		>
		    ${statusActionLabels[nextStatus]}
		</button>
	    `)
	    .join("");

    return `
        <article class="card order-card">
            <div class="order-card__header">
                <div class="order-card__identity">
                    <h3>Order #${orderId}</h3>
                    <span>${orderDate}</span>
                </div>

                <span class="order-status order-status--${escapeOrderHTML(status)}">
                    ${escapeOrderHTML(formatOrderStatus(status))}
                </span>
            </div>

            <div class="order-card__body">
                <div class="order-card__customer">
                    <strong>Order Items</strong>
                    <span>${itemsSummary}</span>
                </div>

                <div class="order-card__customer">
                    <strong>Delivery</strong>
                    <span>${address}</span>
                    <span>Payment: ${paymentMethod}</span>
                </div>

                <div class="order-card__total">
                    <strong>${formatOrderTotal(order.total)}</strong>
                    <span>${items.length} item(s)</span>
                </div>
            </div>

		<div class="order-card__footer">
		    ${
			availableTransitions.length > 0
			    ? statusActions
			    : `
				<span class="order-card__completed">
				    No further actions
				</span>
			    `
		    }
		</div>

        </article>
    `;
}


/* ==============================
   Search and Filtering
============================== */

function filterOrders(orders) {
    const searchValue = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    return orders.filter(order => {
        const statusMatches =
            selectedStatus === "all" ||
            order.status === selectedStatus;

        const searchableText = [
            order.id,
            getDeliveryAddress(order.delivery),
            ...(Array.isArray(order.items)
                ? order.items.map(item => item.name || "")
                : [])
        ]
            .join(" ")
            .toLowerCase();

        const searchMatches = searchableText.includes(searchValue);

        return statusMatches && searchMatches;
    });
}


/* ==============================
   Update Order Status
============================== */

function updateOrderStatus(orderId, newStatus) {
    const orders = getOrders();

    const order = orders.find(
        item => String(item.id) === String(orderId)
    );

    if (!order) {
        console.error("Order not found:", orderId);
        return;
    }

    const allowedTransitions =
        ORDER_STATUS_TRANSITIONS[order.status] || [];

    if (!allowedTransitions.includes(newStatus)) {
        console.error(
            `Invalid status transition: ${order.status} → ${newStatus}`
        );

        return;
    }

    order.status = newStatus;

    try {
        localStorage.setItem(
            ORDERS_STORAGE_KEY,
            JSON.stringify(orders)
        );

        renderOrders();

    } catch (error) {
        console.error("Failed to update order status:", error);
        alert("Could not save the new order status.");
    }
}


/* ==============================
   Main Rendering
============================== */

function renderOrders() {
    const orders = getOrders();
    const filteredOrders = filterOrders(orders);

    ordersList.innerHTML = filteredOrders
        .map(renderOrderCard)
        .join("");

    ordersEmpty.classList.toggle(
        "hidden",
        filteredOrders.length > 0
    );

    ordersList.classList.toggle(
        "hidden",
        filteredOrders.length === 0
    );
}


/* ==============================
   Event Listeners
============================== */

searchInput.addEventListener("input", renderOrders);

statusFilter.addEventListener("change", renderOrders);

ordersList.addEventListener("click", event => {
    const button = event.target.closest(".order-action");

    if (!button) {
        return;
    }

    const orderId = button.dataset.orderId;
    const newStatus = button.dataset.newStatus;

    updateOrderStatus(orderId, newStatus);
});


/* ==============================
   Initialization
============================== */

renderOrders();
