/* ==============================
   Profile Configuration
============================== */

let profileOrdersData = [];
const REVIEWS_STORAGE_KEY = "food-house-reviews";

/* ==============================
   DOM Elements
============================== */

const profileOrders = document.getElementById("profile-orders");
const profileAddresses = document.getElementById("profile-addresses");

const addAddressButton = document.getElementById("add-address-button");
const addressFormContainer = document.getElementById("address-form-container");
const addressForm = document.getElementById("address-form");
const cancelAddressButton = document.getElementById("cancel-address-button");

const addressCity = document.getElementById("address-city");
const addressStreet = document.getElementById("address-street");
const addressBuilding = document.getElementById("address-building");
const addressApartment = document.getElementById("address-apartment");
const addressInstructions = document.getElementById("address-instructions");
const addressDefault = document.getElementById("address-default");

const profileForm = document.getElementById("profile-form");

const profileFirstName = document.getElementById("profile-first-name");
const profileLastName = document.getElementById("profile-last-name");
const profileEmail = document.getElementById("profile-email");
const profilePhone = document.getElementById("profile-phone");

/* ==============================
   Utility Functions
============================== */

function formatProfilePrice(price) {
    return new Intl.NumberFormat("ru-RU").format(price) + " сом";
}


function escapeProfileHTML(value) {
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


function formatOrderDate(dateString) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unknown date";
    }

    return new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}


/* ==============================
   Load Orders
============================== */

async function loadProfileOrders() {
    profileOrdersData = await API.request("/orders/");
    return profileOrdersData;
}


/* ==============================
   Load Reviews
============================== */

function loadProfileReviews() {
    try {
        const savedReviews = localStorage.getItem(REVIEWS_STORAGE_KEY);

        if (!savedReviews) {
            return [];
        }

        const reviews = JSON.parse(savedReviews);

        return Array.isArray(reviews) ? reviews : [];

    } catch (error) {
        console.error("Failed to load reviews:", error);
        return [];
    }
}


/* ==============================
   Save Reviews
============================== */

function saveProfileReviews(reviews) {
    localStorage.setItem(
        REVIEWS_STORAGE_KEY,
        JSON.stringify(reviews)
    );
}


/* ==============================
   Load Addresses
============================== */

async function loadProfileAddresses() {
    return API.request("/addresses/");
}


/* ==============================
   Render Profile Information
============================== */

async function renderProfileInformation() {
    try {
        const profile = await Auth.getCurrentUser();

        if (!profile) {
            window.location.href = "login.html";
            return;
        }

        profileFirstName.value = profile.first_name || "";
        profileLastName.value = profile.last_name || "";
        profileEmail.value = profile.email || "";
        profilePhone.value = profile.phone || "";

    } catch (error) {
        console.error("Failed to load profile information:", error);
        alert("Failed to load personal information. Please try again.");
    }
}


/* ==============================
   Save Profile Information
============================== */

async function handleProfileSubmit(event) {
    event.preventDefault();

    const profile = {
        first_name: profileFirstName.value.trim(),
        last_name: profileLastName.value.trim(),
        email: profileEmail.value.trim(),
        phone: profilePhone.value.trim() || null
    };

    try {
        const updatedProfile = await API.request("/auth/me", {
            method: "PATCH",
            body: profile
        });

        profileFirstName.value = updatedProfile.first_name || "";
        profileLastName.value = updatedProfile.last_name || "";
        profileEmail.value = updatedProfile.email || "";
        profilePhone.value = updatedProfile.phone || "";

        alert("Personal information saved successfully.");

    } catch (error) {
        console.error("Failed to save profile information:", error);
        alert(error.message || "Failed to save personal information. Please try again.");
    }
}


/* ==============================
   Render Addresses
============================== */

async function renderProfileAddresses() {
    let addresses;

    try {
        addresses = await loadProfileAddresses();
    } catch (error) {
        console.error("Failed to load profile addresses:", error);

        profileAddresses.innerHTML = `
            <div class="profile-addresses__empty">
                Failed to load delivery addresses. Please try again.
            </div>
        `;

        return;
    }

    profileAddresses.classList.add("profile-addresses");

    profileAddresses.innerHTML = addresses.map(address => `
        <article class="profile-address">

            <div class="profile-address__header">

                <div class="profile-address__title">
                    ${escapeProfileHTML(address.city)},
                    ${escapeProfileHTML(address.street)}
                    ${escapeProfileHTML(address.building)}
                </div>

                ${address.is_default ? `
                    <span class="profile-address__default">
                        Default Address
                    </span>
                ` : ""}

            </div>

            <div class="profile-address__details">
                ${address.apartment
                    ? `Apartment: ${escapeProfileHTML(address.apartment)}<br>`
                    : ""}
                ${address.comment
                    ? `Instructions: ${escapeProfileHTML(address.comment)}`
                    : ""}
            </div>

            <div class="profile-address__actions">

                ${!address.is_default ? `
                    <button
                        type="button"
                        class="button button--secondary"
                        data-action="default"
                        data-id="${escapeProfileHTML(address.id)}"
                    >
                        Set as Default
                    </button>
                ` : ""}

                <button
                    type="button"
                    class="button button--secondary"
                    data-action="delete"
                    data-id="${escapeProfileHTML(address.id)}"
                >
                    Delete
                </button>

            </div>

        </article>
    `).join("");
}


/* ==============================
   Address Form
============================== */

function openAddressForm() {
    addressFormContainer.hidden = false;
    addAddressButton.disabled = true;
    addressCity.focus();
}


function closeAddressForm() {
    addressForm.reset();
    addressFormContainer.hidden = true;
    addAddressButton.disabled = false;
}


/* ==============================
   Add Address
============================== */

async function handleAddressSubmit(event) {
    event.preventDefault();

    const city = addressCity.value.trim();
    const street = addressStreet.value.trim();
    const building = addressBuilding.value.trim();

    if (!city || !street || !building) {
        return;
    }

    const newAddress = {
        city,
        street,
        building,
        apartment: addressApartment.value.trim() || null,
        comment: addressInstructions.value.trim() || null,
        is_default: addressDefault.checked
    };

    try {
        await API.request("/addresses/", {
            method: "POST",
            body: newAddress
        });

        await renderProfileAddresses();
        closeAddressForm();

    } catch (error) {
        console.error("Failed to save address:", error);
        alert(error.message || "Failed to save address. Please try again.");
    }
}


/* ==============================
   Address Actions
============================== */

async function setDefaultAddress(addressId) {
    try {
        await API.request(`/addresses/${addressId}`, {
            method: "PATCH",
            body: {
                is_default: true
            }
        });

        await renderProfileAddresses();

    } catch (error) {
        console.error("Failed to update default address:", error);
        alert(error.message || "Failed to update default address. Please try again.");
    }
}


async function deleteAddress(addressId) {
    const confirmed = confirm(
        "Are you sure you want to delete this address?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await API.request(`/addresses/${addressId}`, {
            method: "DELETE"
        });

        await renderProfileAddresses();

    } catch (error) {
        console.error("Failed to delete address:", error);
        alert(error.message || "Failed to delete address. Please try again.");
    }
}


/* ==============================
   Render Order History
============================== */

async function renderProfileOrders() {
    let orders;

    try {
        orders = await loadProfileOrders();
    } catch (error) {
        console.error("Failed to load profile orders:", error);

        profileOrders.innerHTML = `
            <div class="profile-orders__empty">
                Failed to load order history. Please try again.
            </div>
        `;

        return;
    }


    const reviews = loadProfileReviews();

    profileOrders.classList.add("profile-orders");

    profileOrders.innerHTML = orders.map(order => {
        const items = Array.isArray(order.items) ? order.items : [];

        const review = reviews.find(
            item => String(item.order_id) === String(order.id)
        );

	const addressParts = [
	    order.delivery_city,
	    order.delivery_street,
	    order.delivery_building
	].filter(Boolean);

	const deliveryAddress = addressParts.join(", ");

	const promotion = order.promotion || null;

	const subtotal = Number(
	    order.subtotal ?? order.total ?? 0
	);

	const discount = Number(order.discount) || 0;

        const renderedItems = items.map(item => `
            <div class="profile-order__item">
                <span>
                    ${escapeProfileHTML(item.product_name)}
                    × ${Number(item.quantity) || 0}
                </span>

                <span>
                    ${formatProfilePrice(Number(item.subtotal) || 0)}
                </span>
            </div>
        `).join("");

        const reviewHTML = review ? `
            <div class="profile-review">
                <div class="profile-review__rating">
                    ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}
                </div>

                ${review.comment ? `
                    <p class="profile-review__comment">
                        ${escapeProfileHTML(review.comment)}
                    </p>
                ` : ""}

                <span class="profile-review__date">
                    ${formatOrderDate(review.created_at)}
                </span>

		<div class="profile-review__actions">
		    <button
			type="button"
			class="button button--secondary"
			data-action="edit-review"
			data-review-id="${escapeProfileHTML(review.id)}"
			data-order-id="${escapeProfileHTML(order.id)}"
		    >
			Edit
		    </button>

		    <button
			type="button"
			class="button button--secondary"
			data-action="delete-review"
			data-review-id="${escapeProfileHTML(review.id)}"
			data-order-id="${escapeProfileHTML(order.id)}"
		    >
			Delete
		    </button>
		</div>
            </div>
        ` : "";

        const reviewActionHTML =
            order.status === "delivered" && !review
                ? `
                    <div class="profile-review__actions">
                        <button
                            type="button"
                            class="button button--primary"
                            data-action="leave-review"
                            data-order-id="${escapeProfileHTML(order.id)}"
                        >
                            Leave a Review
                        </button>
                    </div>
                `
                : "";

        const reviewFormHTML = `
            <div class="profile-review-form" id="review-form-${order.id}" hidden>

                <h3 data-review-form-title>Leave a Review</h3>

                <form data-order-id="${escapeProfileHTML(order.id)}">

                    <div class="profile-review-form__field">
                        <label for="review-rating-${order.id}">
                            Your Rating
                        </label>

                        <select
                            id="review-rating-${order.id}"
                            name="rating"
                            class="input"
                            required
                        >
                            <option value="">Select rating</option>
                            <option value="5">★★★★★ - Excellent</option>
                            <option value="4">★★★★☆ - Very Good</option>
                            <option value="3">★★★☆☆ - Good</option>
                            <option value="2">★★☆☆☆ - Fair</option>
                            <option value="1">★☆☆☆☆ - Poor</option>
                        </select>
                    </div>

                    <div class="profile-review-form__field">
                        <label for="review-comment-${order.id}">
                            Comment (optional)
                        </label>

                        <textarea
                            id="review-comment-${order.id}"
                            name="comment"
                            class="input"
                            rows="3"
                            placeholder="Share your experience..."
                        ></textarea>
                    </div>

                    <div class="profile-review-form__actions">

			<button
			    type="submit"
			    class="button button--primary"
			>
			    <span data-review-submit-text>Submit Review</span>
			</button>

                        <button
                            type="button"
                            class="button button--secondary"
                            data-action="cancel-review"
                            data-order-id="${escapeProfileHTML(order.id)}"
                        >
                            Cancel
                        </button>

                    </div>

                </form>

            </div>
        `;

        return `
            <article class="profile-order">

                <div class="profile-order__header">
                    <div>
                        <div class="profile-order__number">
                            Order #${escapeProfileHTML(order.id)}
                        </div>

                        <div class="profile-order__date">
                            ${formatOrderDate(order.created_at)}
                        </div>
                    </div>

                    <span class="profile-order__status">
                        ${escapeProfileHTML(order.status || "unknown")}
                    </span>
                </div>

		<div class="profile-order__items">
		    ${renderedItems}
		</div>

                <div class="profile-order__delivery">

                    ${deliveryAddress ? `
                        <div class="profile-order__delivery-info">
                            <strong>Delivery Address:</strong>
                            <span>${escapeProfileHTML(deliveryAddress)}</span>
                        </div>
                    ` : ""}

                    ${reviewActionHTML}

                </div>

                ${reviewFormHTML}

		${promotion ? `
		    <div class="profile-order__promotion">
			<div>
			    <strong>Promo Code:</strong>
			    <span>${escapeProfileHTML(promotion.code)}</span>
			</div>

			<div>
			    <strong>Discount:</strong>
			    <span>-${formatProfilePrice(discount)}</span>
			</div>
		    </div>
		` : ""}

		<div class="profile-order__footer">
		    <div class="profile-order__totals">
			${discount > 0 ? `
			    <div class="profile-order__subtotal">
				Subtotal: ${formatProfilePrice(subtotal)}
			    </div>
			` : ""}

			<div class="profile-order__total-row">
			    <span>Total</span>

			    <span class="profile-order__total">
				${formatProfilePrice(Number(order.total_amount) || 0)}
			    </span>
			</div>
		    </div>
		</div>

		${reviewHTML}

            </article>
        `;
    }).join("");
}


/* ==============================
   Initialize Profile
============================== */

async function initProfile() {
    let currentUser;

    try {
        currentUser = await Auth.getCurrentUser();
    } catch (error) {
        console.error("Failed to verify user:", error);
        window.location.href = "login.html";
        return;
    }

    if (!currentUser || currentUser.role !== "customer") {
        window.location.href = "login.html";
        return;
    }

    const logoutButton = document.getElementById("logout-button");

    logoutButton.addEventListener("click", () => {
        Auth.logout();
        window.location.href = "index.html";
    });

    renderProfileInformation();
    await renderProfileOrders();
    await renderProfileAddresses();

    profileForm.addEventListener("submit", handleProfileSubmit);

    addAddressButton.addEventListener("click", openAddressForm);

    cancelAddressButton.addEventListener("click", closeAddressForm);

    addressForm.addEventListener("submit", handleAddressSubmit);

    profileAddresses.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) {
            return;
        }

        const action = button.dataset.action;
        const addressId = button.dataset.id;

        if (action === "default") {
            setDefaultAddress(addressId);
        }

        if (action === "delete") {
            deleteAddress(addressId);
        }
    });

	profileOrders.addEventListener("click", event => {
	    const button = event.target.closest("button[data-action]");

	    if (!button) {
		return;
	    }

	    const action = button.dataset.action;
	    const orderId = button.dataset.orderId;

	    if (action === "leave-review") {
		const form = document.getElementById(`review-form-${orderId}`);

		if (form) {
		    form.hidden = false;
		}
	    }

	    if (action === "cancel-review") {
		const form = document.getElementById(`review-form-${orderId}`);

		if (form) {
		    form.hidden = true;
		    form.querySelector("form").reset();
		}
	    }

		if (action === "delete-review") {
		    const confirmed = confirm(
			"Are you sure you want to delete this review?"
		    );

		    if (!confirmed) {
			return;
		    }

		    const reviews = loadProfileReviews();

		    const updatedReviews = reviews.filter(
			item => String(item.id) !== String(button.dataset.reviewId)
		    );

		    try {
			saveProfileReviews(updatedReviews);
			renderProfileOrders();
		    } catch (error) {
			console.error("Failed to delete review:", error);
			alert("Failed to delete the review. Please try again.");
		    }
		}

		if (action === "edit-review") {
		    const orderId = button.dataset.orderId;
		    const reviewId = button.dataset.reviewId;

		    const reviews = loadProfileReviews();

		    const review = reviews.find(
			item => String(item.id) === String(reviewId)
		    );

		    if (!review) {
			alert("Review not found.");
			return;
		    }

		    const formContainer = document.getElementById(
			`review-form-${orderId}`
		    );

		    if (!formContainer) {
			return;
		    }

		    const form = formContainer.querySelector("form");

                    form.dataset.reviewId = review.id;

		    form.elements.rating.value = review.rating;
		    form.elements.comment.value = review.comment || "";

		    formContainer.querySelector("[data-review-form-title]").textContent =
			"Edit Review";

		    formContainer.querySelector("[data-review-submit-text]").textContent =
			"Save Changes";

		    formContainer.hidden = false;

		    formContainer.scrollIntoView({
			behavior: "smooth",
			block: "nearest"
		    });
		}
	});

	profileOrders.addEventListener("submit", event => {
	    const form = event.target.closest("form[data-order-id]");

	    if (!form) {
		return;
	    }

	    event.preventDefault();

	    const orderId = form.dataset.orderId;
	    const rating = Number(form.elements.rating.value);
	    const comment = form.elements.comment.value.trim();

	    if (!rating || rating < 1 || rating > 5) {
		alert("Please select a rating.");
		return;
	    }

		const order = profileOrdersData.find(
		    item => String(item.id) === String(orderId)
		);

	    if (!order || order.status !== "delivered") {
		alert("Only delivered orders can be reviewed.");
		return;
	    }

	    const reviews = loadProfileReviews();

		const editingReviewId = form.dataset.reviewId;

		const existingReview = reviews.find(
		    item => String(item.order_id) === String(orderId)
		);

		if (
		    existingReview &&
		    String(existingReview.id) !== String(editingReviewId)
		) {
		    alert("You have already reviewed this order.");
		    return;
		}

		if (editingReviewId) {
		    const reviewIndex = reviews.findIndex(
			item => String(item.id) === String(editingReviewId)
		    );

		    if (reviewIndex === -1) {
			alert("Review not found.");
			return;
		    }

		    reviews[reviewIndex] = {
			...reviews[reviewIndex],
			rating: rating,
			comment: comment || null
		    };

		} else {
		    const review = {
			id: Date.now(),
			order_id: orderId,
			rating: rating,
			comment: comment || null,
			created_at: new Date().toISOString()
		    };

		    reviews.push(review);
		}

	    try {
		saveProfileReviews(reviews);
		renderProfileOrders();
	    } catch (error) {
		console.error("Failed to save review:", error);
		alert("Failed to save your review. Please try again.");
	    }
	});
}


document.addEventListener("DOMContentLoaded", initProfile);
