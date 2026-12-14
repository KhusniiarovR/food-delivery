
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

const savedAddressGroup = document.getElementById("saved-address-group");
const savedAddressSelect = document.getElementById("saved-address-select");

const promoCodeInput = document.getElementById("promo-code");
const applyPromoButton = document.getElementById("apply-promo-button");
const promoMessage = document.getElementById("promo-message");

const checkoutSubtotal = document.getElementById("checkout-subtotal");
const checkoutDiscountRow = document.getElementById("checkout-discount-row");
const checkoutDiscount = document.getElementById("checkout-discount");


/* ==============================
   Promotion State
============================== */

let appliedPromotion = null;


/* ==============================
   Promotions
============================== */

let availablePromotions = [];

async function loadAvailablePromotions() {
    const promotions = await API.request("/promotions/");

    availablePromotions = promotions.map(promotion => ({
        id: promotion.id,
        code: promotion.code,
        description: promotion.description,
        discountType: promotion.discount_type,
        discountValue: Number(promotion.discount_value),
        minOrderAmount: Number(promotion.min_order_amount),
        startsAt: promotion.starts_at,
        expiresAt: promotion.expires_at,
        usageLimit: promotion.usage_limit,
        isActive: promotion.is_active
    }));
}

function getAvailablePromotions() {
    return availablePromotions;
}


/* ==============================
   Validate Promotion
============================== */

function validatePromotion(code, subtotal) {
    const promotion = getAvailablePromotions().find(
        item => item.code.toUpperCase() === code.toUpperCase()
    );

    if (!promotion) {
        return {
            valid: false,
            message: "Promo code not found."
        };
    }

    if (promotion.isActive === false) {
        return {
            valid: false,
            message: "This promo code is inactive."
        };
    }

    const now = new Date();

    if (promotion.startsAt && now < new Date(promotion.startsAt)) {
        return {
            valid: false,
            message: "This promo code is not active yet."
        };
    }

    if (promotion.expiresAt && now >= new Date(promotion.expiresAt)) {
        return {
            valid: false,
            message: "This promo code has expired."
        };
    }

    if (subtotal < promotion.minOrderAmount) {
        return {
            valid: false,
            message: `Minimum order amount is ${formatCheckoutPrice(promotion.minOrderAmount)}.`
        };
    }

    let discount;

    if (promotion.discountType === "percentage") {
        discount = subtotal * promotion.discountValue / 100;
    } else {
        discount = promotion.discountValue;
    }

    discount = Math.min(discount, subtotal);
    discount = Math.round(discount * 100) / 100;

    return {
        valid: true,
        promotion,
        discount
    };
}


/* ==============================
   Apply Promotion
============================== */

function handleApplyPromotion() {
    const code = promoCodeInput.value.trim();

    if (!code) {
        appliedPromotion = null;
        renderCheckoutItems();

        promoMessage.textContent = "Please enter a promo code.";
        promoMessage.className = "promo-code__message promo-code__message--error";

        return;
    }

    const cart = loadCheckoutCart();
    const subtotal = calculateCheckoutTotal(cart);

    const result = validatePromotion(code, subtotal);

    if (!result.valid) {
        appliedPromotion = null;
        renderCheckoutItems();

        promoMessage.textContent = result.message;
        promoMessage.className = "promo-code__message promo-code__message--error";

        return;
    }

    appliedPromotion = {
        code: result.promotion.code,
        discount: result.discount,
        promotion: result.promotion
    };

    promoMessage.textContent = `Promo code applied! You saved ${formatCheckoutPrice(result.discount)}.`;
    promoMessage.className = "promo-code__message promo-code__message--success";

    renderCheckoutItems();
}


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
   Load Saved Addresses
============================== */

let savedAddresses = [];

async function loadSavedAddresses() {
    try {
        savedAddresses = await API.request("/addresses/");
        return savedAddresses;

    } catch (error) {
        console.error("Failed to load saved addresses:", error);
        savedAddresses = [];
        return [];
    }
}


/* ==============================
   Render Saved Addresses
============================== */

async function renderSavedAddresses() {
    const addresses = await loadSavedAddresses();

    if (addresses.length === 0) {
        savedAddressGroup.hidden = true;
        return;
    }

    savedAddressGroup.hidden = false;

    savedAddressSelect.innerHTML = `
        <option value="">Enter address manually</option>
        ${addresses.map(address => `
            <option value="${escapeCheckoutHTML(address.id)}">
                ${escapeCheckoutHTML(address.city)},
                ${escapeCheckoutHTML(address.street)},
                ${escapeCheckoutHTML(address.building)}
                ${address.apartment
                    ? `, Apt. ${escapeCheckoutHTML(address.apartment)}`
                    : ""}
                ${address.is_default ? " (Default)" : ""}
            </option>
        `).join("")}
    `;

    const defaultAddress = addresses.find(
        address => address.is_default
    );

    if (defaultAddress) {
        savedAddressSelect.value = String(defaultAddress.id);
        fillDeliveryAddress(defaultAddress);
    }
}


/* ==============================
   Fill Delivery Address
============================== */

function fillDeliveryAddress(address) {
    deliveryCity.value = address.city || "";
    deliveryStreet.value = address.street || "";
    deliveryBuilding.value = address.building || "";
    deliveryApartment.value = address.apartment || "";
    deliveryInstructions.value = address.comment || "";
}


/* ==============================
   Handle Saved Address Selection
============================== */

function handleSavedAddressChange() {
    const selectedAddressId = savedAddressSelect.value;

    if (!selectedAddressId) {
        deliveryCity.value = "";
        deliveryStreet.value = "";
        deliveryBuilding.value = "";
        deliveryApartment.value = "";
        deliveryInstructions.value = "";
        return;
    }

    const selectedAddress = savedAddresses.find(
        address => String(address.id) === selectedAddressId
    );

    if (!selectedAddress) {
        return;
    }

    fillDeliveryAddress(selectedAddress);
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
		product.isAvailable &&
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
   Create Order
============================== */

async function createOrder(cart, delivery) {
    for (const productId of Object.keys(cart)) {
        const product = Menu.getProductById(productId);

        if (!product || !product.isAvailable) {
            throw new Error("Your cart contains unavailable products. Please return to the menu.");
        }
    }

    const orderData = {
        delivery_city: delivery.city,
        delivery_street: delivery.street,
        delivery_building: delivery.building,
        delivery_apartment: delivery.apartment || null,
        delivery_comment: delivery.instructions || null,
        payment_method: delivery.paymentMethod,
        promotion_code: appliedPromotion
            ? appliedPromotion.code
            : null,
        items: Object.entries(cart).map(([productId, quantity]) => ({
            product_id: Number(productId),
            quantity
        }))
    };

    return API.request("/orders/", {
        method: "POST",
        body: orderData
    });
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

        appliedPromotion = null;
        promoCodeInput.value = "";
        promoMessage.textContent = "";
        promoMessage.className = "promo-code__message";

        checkoutSubtotal.textContent = formatCheckoutPrice(0);
        checkoutDiscount.textContent = formatCheckoutPrice(0);
        checkoutDiscountRow.hidden = true;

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

    const subtotal = calculateCheckoutTotal(cart);

    const discount = appliedPromotion
        ? appliedPromotion.discount
        : 0;

    const total = subtotal - discount;

    checkoutSubtotal.textContent = formatCheckoutPrice(subtotal);
    checkoutDiscount.textContent = "-" + formatCheckoutPrice(discount);
    checkoutDiscountRow.hidden = discount <= 0;

    checkoutTotal.textContent = formatCheckoutPrice(total);

    placeOrderButton.disabled = false;
}


/* ==============================
   Form Submission
============================== */

function initCheckoutEvents() {
    applyPromoButton.addEventListener(
        "click",
        handleApplyPromotion
    );

    savedAddressSelect.addEventListener(
        "change",
        handleSavedAddressChange
    );

	checkoutForm.addEventListener("submit", async event => {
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

	    try {
		placeOrderButton.disabled = true;

		const order = await createOrder(cart, delivery);

		localStorage.removeItem(CART_STORAGE_KEY);

		console.log("Created order:", order);
		alert(`Your order #${order.id} has been placed successfully!`);

		renderCheckoutItems();

	    } catch (error) {
		console.error("Failed to place order:", error);
		alert(error.message || "Failed to place your order. Please try again.");

	    } finally {
		placeOrderButton.disabled = false;
	    }
	});
}


/* ==============================
   Initialize Checkout
============================== */


async function initCheckout() {
    try {
	const currentUser = await Auth.getCurrentUser();

        if (!currentUser) {
            window.location.href = "login.html";
            return;
        }

	const [apiCategories, apiProducts] = await Promise.all([
	    API.request("/categories/"),
	    API.request("/products/"),
	    loadAvailablePromotions()
	]);

        const categories = apiCategories.map(category => ({
            id: Number(category.id),
            name: category.name,
            isAvailable: category.is_active
        }));

        const products = apiProducts.map(product => ({
            id: Number(product.id),
            categoryId: Number(product.category_id),
            name: product.name,
            description: product.description || "",
            price: Number(product.price),
            icon: "🍽️",
            imageUrl: product.image_url,
            isAvailable: product.is_available
        }));

        Menu.setData(categories, products);

        renderCheckoutItems();
        initCheckoutEvents();
        await renderSavedAddresses();

    } catch (error) {
        console.error("Failed to initialize checkout:", error);

        checkoutItems.innerHTML = `
            <p class="empty-message">
                Failed to load checkout. Please refresh the page.
            </p>
        `;

        placeOrderButton.disabled = true;
    }
}


document.addEventListener("DOMContentLoaded", initCheckout);

