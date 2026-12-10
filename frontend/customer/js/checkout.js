
/* ==============================
   Checkout Configuration
============================== */

const CART_STORAGE_KEY = "food-house-cart";
const ORDERS_STORAGE_KEY = "food-house-orders";
const ADDRESSES_STORAGE_KEY = "food-house-addresses";
const PROMOTION_USAGE_STORAGE_KEY = "food-house-promotion-usages";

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
   Local Promotions TODO
============================== */

const LOCAL_PROMOTIONS = [
    {
        code: "WELCOME10",
        discountType: "percentage",
        discountValue: 15,
        minOrderAmount: 500,
        startsAt: "2026-12-03T11:41:50+06:00",
        expiresAt: "2027-01-01T06:00:00+06:00",
        usageLimit: 1,
        isActive: true
    }


/* ==============================
   Promotion Usage
============================== */

function loadPromotionUsages() {
    try {
        const savedUsages = localStorage.getItem(
            PROMOTION_USAGE_STORAGE_KEY
        );

        if (!savedUsages) {
            return {};
        }

        const usages = JSON.parse(savedUsages);

        return (
            typeof usages === "object" &&
            usages !== null &&
            !Array.isArray(usages)
        ) ? usages : {};

    } catch (error) {
        console.error("Failed to load promotion usages:", error);
        return {};
    }
}


function savePromotionUsage(code) {
    const usages = loadPromotionUsages();

    usages[code] = (usages[code] || 0) + 1;

    localStorage.setItem(
        PROMOTION_USAGE_STORAGE_KEY,
        JSON.stringify(usages)
    );
}


/* ==============================
   Validate Promotion
============================== */

function validatePromotion(code, subtotal) {
    const promotion = LOCAL_PROMOTIONS.find(
        item => item.code.toUpperCase() === code.toUpperCase()
    );

    if (!promotion) {
        return {
            valid: false,
            message: "Promo code not found."
        };
    }

    if (!promotion.isActive) {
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

    const localUsages = loadPromotionUsages()[promotion.code] || 0;

    // WELCOME10 already has one usage in the database.
    const existingUsages = promotion.code === "WELCOME10" ? 1 : 0;
    const totalUsages = existingUsages + localUsages;

    if (
        promotion.usageLimit !== null &&
        totalUsages >= promotion.usageLimit
    ) {
        return {
            valid: false,
            message: "This promo code has reached its usage limit."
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

function loadSavedAddresses() {
    try {
        const savedAddresses = localStorage.getItem(ADDRESSES_STORAGE_KEY);

        if (!savedAddresses) {
            return [];
        }

        const addresses = JSON.parse(savedAddresses);

        return Array.isArray(addresses) ? addresses : [];

    } catch (error) {
        console.error("Failed to load saved addresses:", error);
        return [];
    }
}


/* ==============================
   Render Saved Addresses
============================== */

function renderSavedAddresses() {
    const addresses = loadSavedAddresses();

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
                ${address.isDefault ? " (Default)" : ""}
            </option>
        `).join("")}
    `;

    const defaultAddress = addresses.find(address => address.isDefault);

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
    deliveryInstructions.value = address.instructions || "";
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

    const addresses = loadSavedAddresses();

    const selectedAddress = addresses.find(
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
   Save Order
============================== */

function saveOrder(cart, delivery) {
    const items = Object.entries(cart).map(
        ([productId, quantity]) => {
            const product = Menu.getProductById(Number(productId));

            return {
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity,
                subtotal: product.price * quantity
            };
        }
    );

	const subtotal = calculateCheckoutTotal(cart);

	const discount = appliedPromotion
	    ? appliedPromotion.discount
	    : 0;

	const order = {
	    id: Date.now(),
	    createdAt: new Date().toISOString(),
	    status: "pending",
	    items,
	    subtotal,
	    discount,
	    total: subtotal - discount,

	    promotion: appliedPromotion
		? {
		    code: appliedPromotion.code,
		    discountType: appliedPromotion.promotion.discountType,
		    discountValue: appliedPromotion.promotion.discountValue
		}
		: null,

	    delivery
	};

    const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
    let orders = [];

    if (savedOrders) {
        try {
            const parsedOrders = JSON.parse(savedOrders);

            if (Array.isArray(parsedOrders)) {
                orders = parsedOrders;
            }
        } catch (error) {
            console.error("Failed to load previous orders:", error);
        }
    }

    orders.unshift(order);

    localStorage.setItem(
        ORDERS_STORAGE_KEY,
        JSON.stringify(orders)
    );

    return order;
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

        try {
		const order = saveOrder(cart, delivery);

		// Save promotion usage after successfully creating the order
		if (appliedPromotion) {
		    savePromotionUsage(appliedPromotion.code);
		}

		// Clear cart after successfully saving the order
		localStorage.removeItem(CART_STORAGE_KEY);

            console.log("Created order:", order);

            alert(`Your order #${order.id} has been placed successfully!`);

            renderCheckoutItems();

        } catch (error) {
            console.error("Failed to place order:", error);
            alert("Failed to place your order. Please try again.");
        }
    });
}


/* ==============================
   Initialize Checkout
============================== */

function initCheckout() {
    renderCheckoutItems();
    renderSavedAddresses();
    initCheckoutEvents();
}

document.addEventListener("DOMContentLoaded", initCheckout);

