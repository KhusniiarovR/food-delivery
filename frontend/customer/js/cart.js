
/* ==============================
   Cart State
============================== */

// Structure:
// {
//     "1": 2,
//     "4": 1
// }
//
// Product ID -> Quantity

let cart = {};


/* ==============================
   DOM Elements
============================== */

const cartItemsCount = document.getElementById("cart-items-count");
const cartTotal = document.getElementById("cart-total");

const cartDrawer = document.getElementById("cart-drawer");
const cartOverlay = document.getElementById("cart-overlay");

const openCartButton = document.getElementById("open-cart-button");
const closeCartButton = document.getElementById("close-cart-button");

const cartDrawerItems = document.getElementById("cart-drawer-items");
const cartDrawerTotal = document.getElementById("cart-drawer-total");

const checkoutButton = document.getElementById("checkout-button");

/* ==============================
   Cart Storage
============================== */

const CART_STORAGE_KEY = "food-house-cart";

function loadCart() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);

        if (!savedCart) {
            return;
        }

        const parsedCart = JSON.parse(savedCart);

        if (
            typeof parsedCart !== "object" ||
            parsedCart === null ||
            Array.isArray(parsedCart)
        ) {
            return;
        }

        // Restore only valid products and quantities
        for (const [productId, quantity] of Object.entries(parsedCart)) {
		const productExists = products.some(
		    product =>
			product.id === Number(productId) &&
			product.isAvailable
		);

            if (
                productExists &&
                Number.isInteger(quantity) &&
                quantity > 0
            ) {
                cart[productId] = quantity;
            }
        }

    } catch (error) {
        console.error("Failed to load cart:", error);
        cart = {};
    }
}


function saveCart() {
    localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart)
    );
}


/* ==============================
   Cart Calculations
============================== */

function getCartItemsCount() {
    return Object.values(cart).reduce(
        (total, quantity) => total + quantity,
        0
    );
}


function getCartTotal() {
    return Object.entries(cart).reduce(
        (total, [productId, quantity]) => {
            const product = products.find(
                item => item.id === Number(productId)
            );

            if (!product) {
                return total;
            }

            return total + product.price * quantity;
        },
        0
    );
}


/* ==============================
   Render Cart Summary
============================== */

function renderCart() {
    const itemsCount = getCartItemsCount();
    const total = getCartTotal();

    // Update bottom cart bar
    cartItemsCount.textContent =
        `${itemsCount} ${itemsCount === 1 ? "item" : "items"}`;

    cartTotal.textContent = formatPrice(total);

    // Update drawer total
    cartDrawerTotal.textContent = formatPrice(total);

    checkoutButton.disabled = itemsCount === 0;

    // Render products inside drawer
    renderCartItems();
}



/* ==============================
   Render Cart Items
============================== */

function renderCartItems() {
    const cartEntries = Object.entries(cart);

    if (cartEntries.length === 0) {
        cartDrawerItems.innerHTML = `
            <div class="cart-empty">
                <div class="cart-empty__icon">🛒</div>
                <p class="cart-empty__text">
                    Your cart is empty.
                </p>
            </div>
        `;

        return;
    }

    cartDrawerItems.innerHTML = cartEntries.map(
        ([productId, quantity]) => {
            const product = products.find(
                item => item.id === Number(productId)
            );

            if (!product) {
                return "";
            }

            return `
                <article class="cart-item">

			<div class="cart-item__image">
			    ${
				product.imageUrl
				    ? `<img
					src="${escapeHTML(product.imageUrl)}"
					alt="${escapeHTML(product.name)}"
					loading="lazy"
					onerror="this.remove(); this.parentElement.textContent = '🍽';"
				    >`
				    : escapeHTML(product.icon)
			    }
			</div>

                    <div class="cart-item__info">

                        <h3 class="cart-item__name">
                            ${escapeHTML(product.name)}
                        </h3>

                        <p class="cart-item__price">
                            ${formatPrice(product.price)}
                        </p>

                        <div class="cart-item__controls">

                            <button
                                type="button"
                                class="cart-item__quantity-button"
                                data-cart-action="decrease"
                                data-product-id="${product.id}"
                                aria-label="Decrease quantity"
                            >
                                −
                            </button>

                            <span class="cart-item__quantity">
                                ${quantity}
                            </span>

                            <button
                                type="button"
                                class="cart-item__quantity-button"
                                data-cart-action="increase"
                                data-product-id="${product.id}"
                                aria-label="Increase quantity"
                            >
                                +
                            </button>

                            <button
                                type="button"
                                class="cart-item__remove"
                                data-cart-action="remove"
                                data-product-id="${product.id}"
                            >
                                Remove
                            </button>

                        </div>

                    </div>

                </article>
            `;
        }
    ).join("");
}


/* ==============================
   Cart Actions
============================== */

function addToCart(productId) {
    const product = products.find(
        item => item.id === productId
    );

    if (!product || !product.isAvailable) {
        return;
    }

    if (cart[productId]) {
        cart[productId]++;
    } else {
        cart[productId] = 1;
    }

    saveCart();
    renderCart();
}


/* ==============================
   Cart Drawer Controls
============================== */

function openCart() {
    cartDrawer.classList.add("open");
    cartOverlay.classList.remove("hidden");

    document.body.style.overflow = "hidden";
}


function closeCart() {
    cartDrawer.classList.remove("open");
    cartOverlay.classList.add("hidden");

    document.body.style.overflow = "";
}


/* ==============================
   Cart Item Actions
============================== */

function increaseQuantity(productId) {
    const product = products.find(
        item => item.id === Number(productId)
    );

    if (!cart[productId] || !product || !product.isAvailable) {
        return;
    }

    cart[productId]++;

    saveCart();
    renderCart();
}


function decreaseQuantity(productId) {
    if (!cart[productId]) {
        return;
    }

    cart[productId]--;

    if (cart[productId] <= 0) {
        delete cart[productId];
    }

    saveCart();
    renderCart();
}


function removeFromCart(productId) {
    if (!cart[productId]) {
        return;
    }

    delete cart[productId];

    saveCart();
    renderCart();
}


/* ==============================
   Event Listeners
============================== */

function initCartEvents() {
    window.addEventListener("cart:add", event => {
        const productId = event.detail.productId;

        addToCart(productId);
    });

    // Open cart
    openCartButton.addEventListener("click", openCart);

    // Close cart
    closeCartButton.addEventListener("click", closeCart);

    // Close cart when clicking outside
    cartOverlay.addEventListener("click", closeCart);

    // Close cart with Escape key
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeCart();
        }
    });

    // Proceed to Checkout
    checkoutButton.addEventListener("click", () => {
    	if (getCartItemsCount() === 0) {
            return;
    	}

    	window.location.href = "checkout.html";
    });	
	
    // Cart item controls
    cartDrawerItems.addEventListener("click", event => {
        const button = event.target.closest("[data-cart-action]");

        if (!button) {
            return;
        }

        const productId = Number(button.dataset.productId);
        const action = button.dataset.cartAction;

        if (action === "increase") {
            increaseQuantity(productId);
        }

        if (action === "decrease") {
            decreaseQuantity(productId);
        }

        if (action === "remove") {
            removeFromCart(productId);
        }
    });
}


/* ==============================
   Initialize Cart
============================== */

function initCart() {
    loadCart();

    initCartEvents();

    renderCart();
}
