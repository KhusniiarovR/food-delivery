
/* ==============================
   Checkout Configuration
============================== */

const CART_STORAGE_KEY = "food-house-cart";


/* ==============================
   DOM Elements
============================== */

const checkoutItems = document.getElementById("checkout-items");
const checkoutTotal = document.getElementById("checkout-total");

const checkoutForm = document.getElementById("checkout-form");
const placeOrderButton = document.getElementById("place-order-button");

const deliveryCity = document.getElementById("delivery-city");
const deliveryStreet = document.getElementById("delivery-street");
const deliveryBuilding = document.getElementById("delivery-building");
const deliveryApartment = document.getElementById("delivery-apartment");
const deliveryInstructions = document.getElementById("delivery-instructions");


/* ==============================
   Utility Functions
============================== */

function formatCheckoutPrice(price) {
    return new Intl.NumberFormat("ru-RU").format(price) + " сом";
}


function escapeCheckoutHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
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


/* ==============================
   Get Delivery Information
============================== */

function getDeliveryInformation() {
    const paymentMethod = checkoutForm.querySelector(
        'input[name="payment_method"]:checked'
    );

    return {
        city: deliveryCity.value.trim(),
        street: deliveryStreet.value.trim(),
        building: deliveryBuilding.value.trim(),
        apartment: deliveryApartment.value.trim(),
        instructions: deliveryInstructions.value.trim(),
        paymentMethod: paymentMethod.value
    };
}


/* ==============================
   Validate Checkout Form
============================== */

function validateCheckoutForm(delivery) {
    if (!delivery.city) {
        deliveryCity.setCustomValidity("Please enter your city.");
        deliveryCity.reportValidity();
        deliveryCity.setCustomValidity("");
        return false;
    }

    if (!delivery.street) {
        deliveryStreet.setCustomValidity("Please enter your street.");
        deliveryStreet.reportValidity();
        deliveryStreet.setCustomValidity("");
        return false;
    }

    if (!delivery.building) {
        deliveryBuilding.setCustomValidity("Please enter your building number.");
        deliveryBuilding.reportValidity();
        deliveryBuilding.setCustomValidity("");
        return false;
    }

    return true;
}


/* ==============================
   Load Cart
============================== */

function loadCheckoutCart() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);

        if (!savedCart) {
            return {};
        }

        const parsedCart = JSON.parse(savedCart);

        if (
            typeof parsedCart !== "object" ||
            parsedCart === null ||
            Array.isArray(parsedCart)
        ) {
            return {};
        }

        const validCart = {};

        for (const [productId, quantity] of Object.entries(parsedCart)) {
            const product = Menu.getProductById(productId);

            if (
                product &&
                Number.isInteger(quantity) &&
                quantity > 0
            ) {
                validCart[productId] = quantity;
            }
        }

        return validCart;

    } catch (error) {
        console.error("Failed to load checkout cart:", error);
        return {};
    }
}


/* ==============================
   Calculate Total
============================== */

function calculateCheckoutTotal(cart) {
    return Object.entries(cart).reduce(
        (total, [productId, quantity]) => {
            const product = Menu.getProductById(productId);

            if (!product) {
                return total;
            }

            return total + product.price * quantity;
        },
        0
    );
}


/* ==============================
   Render Order Items
============================== */

function renderCheckoutItems() {
    const cart = loadCheckoutCart();
    const entries = Object.entries(cart);

    if (entries.length === 0) {
        checkoutItems.innerHTML = `
            <div class="cart-empty">
                <div class="cart-empty__icon">🛒</div>
                <p class="cart-empty__text">
                    Your cart is empty.
                </p>

                <a href="index.html" class="checkout-header__back">
                    Return to menu
                </a>
            </div>
        `;

        checkoutTotal.textContent = formatCheckoutPrice(0);
        placeOrderButton.disabled = true;

        return;
    }

    checkoutItems.innerHTML = entries.map(
        ([productId, quantity]) => {
            const product = Menu.getProductById(productId);

            if (!product) {
                return "";
            }

            const itemTotal = product.price * quantity;

            return `
                <div class="checkout-item">

                    <div class="checkout-item__info">

                        <span class="checkout-item__name">
                            ${escapeCheckoutHTML(product.name)}
                        </span>

                        <span class="checkout-item__quantity">
                            ${quantity} × ${formatCheckoutPrice(product.price)}
                        </span>

                    </div>

                    <strong class="checkout-item__price">
                        ${formatCheckoutPrice(itemTotal)}
                    </strong>

                </div>
            `;
        }
    ).join("");

    const total = calculateCheckoutTotal(cart);

    checkoutTotal.textContent = formatCheckoutPrice(total);

    placeOrderButton.disabled = false;
}


/* ==============================
   Form Submission
============================== */

function initCheckoutEvents() {
    checkoutForm.addEventListener("submit", event => {
	event.preventDefault();

	const delivery = getDeliveryInformation();

	if (!validateCheckoutForm(delivery)) {
	    return;
	}

	const cart = loadCheckoutCart();

	if (Object.keys(cart).length === 0) {
	    alert("Your cart is empty.");
	    return;
	}

	console.log("Checkout information:", delivery);
	console.log("Order items:", cart);
	console.log("Order total:", calculateCheckoutTotal(cart));

	alert("Checkout validation successful!");
    });
}


/* ==============================
   Initialize Checkout
============================== */

function initCheckout() {
    renderCheckoutItems();
    initCheckoutEvents();
}


document.addEventListener("DOMContentLoaded", initCheckout);

