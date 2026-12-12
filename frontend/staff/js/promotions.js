/* ==============================
   DOM Elements
============================== */

const promotionsList = document.getElementById("promotions-list");
const promotionsEmpty = document.getElementById("promotions-empty");

const searchInput = document.getElementById("promotions-search");
const statusFilter = document.getElementById("promotions-status-filter");

const addPromotionButton = document.getElementById("add-promotion-button");

/* Promotion Modal */

const promotionModal = document.getElementById("promotion-modal");
const promotionModalTitle = document.getElementById("promotion-modal-title");

const closePromotionModalButton = document.getElementById("close-promotion-modal");
const cancelPromotionModalButton = document.getElementById("cancel-promotion-modal");

const promotionForm = document.getElementById("promotion-form");

const promotionCodeInput = document.getElementById("promotion-code");
const promotionDescriptionInput = document.getElementById("promotion-description");
const promotionDiscountTypeInput = document.getElementById("promotion-discount-type");
const promotionDiscountValueInput = document.getElementById("promotion-discount-value");
const promotionMinOrderInput = document.getElementById("promotion-min-order");
const promotionStartsAtInput = document.getElementById("promotion-starts-at");
const promotionExpiresAtInput = document.getElementById("promotion-expires-at");
const promotionUsageLimitInput = document.getElementById("promotion-usage-limit");


/* ==============================
   Promotions State
============================== */

let allPromotions = [];

let searchQuery = "";
let selectedStatus = "all";

let editingPromotionId = null;


/* ==============================
   Utility Functions
============================== */

function escapePromotionHTML(value) {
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

function mapApiPromotion(promotion) {
    return {
        id: Number(promotion.id),
        code: promotion.code,
        description: promotion.description || "",
        discountType: promotion.discount_type,
        discountValue: Number(promotion.discount_value),
        minOrderAmount: Number(promotion.min_order_amount),
        startsAt: promotion.starts_at,
        expiresAt: promotion.expires_at,
        usageLimit: promotion.usage_limit,
        isActive: promotion.is_active
    };
}

async function loadPromotionsPage() {
    try {
        const apiPromotions = await API.request("/promotions/");
        allPromotions = apiPromotions.map(mapApiPromotion);
        renderPromotions();
    } catch (error) {
        console.error("Failed to load promotions:", error);
        alert("Failed to load promotions. Please try again.");
    }
}

function formatPromotionAmount(amount) {
    return new Intl.NumberFormat("ru-RU").format(amount) + " сом";
}

function formatPromotionDate(date) {
    if (!date) return "Not specified";

    return new Date(date).toLocaleString("ru-RU", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

function formatDiscount(promotion) {
    if (promotion.discountType === "percentage") {
        return `${promotion.discountValue}%`;
    }

    return formatPromotionAmount(promotion.discountValue);
}


/* ==============================
   Promotion Modal
============================== */

function openPromotionModal(promotion = null) {
    promotionForm.reset();

    if (promotion) {
        editingPromotionId = promotion.id;
        promotionModalTitle.textContent = "Edit Promotion";

        promotionCodeInput.value = promotion.code;
        promotionDescriptionInput.value = promotion.description || "";
        promotionDiscountTypeInput.value = promotion.discountType;
        promotionDiscountValueInput.value = promotion.discountValue;
        promotionMinOrderInput.value = promotion.minOrderAmount;

        promotionStartsAtInput.value = promotion.startsAt
            ? toDateTimeLocal(promotion.startsAt)
            : "";

        promotionExpiresAtInput.value = promotion.expiresAt
            ? toDateTimeLocal(promotion.expiresAt)
            : "";

        promotionUsageLimitInput.value = promotion.usageLimit ?? "";
    } else {
        editingPromotionId = null;
        promotionModalTitle.textContent = "Add Promotion";
    }

    promotionModal.classList.remove("hidden");
    promotionCodeInput.focus();
}

function closePromotionModal() {
    promotionModal.classList.add("hidden");
    promotionForm.reset();
    editingPromotionId = null;
}


/* ==============================
   Date Helpers
============================== */

function toDateTimeLocal(date) {
    const localDate = new Date(date);

    const offset = localDate.getTimezoneOffset() * 60000;

    return new Date(localDate.getTime() - offset)
        .toISOString()
        .slice(0, 16);
}


/* ==============================
   Promotion Form
============================== */

async function handlePromotionFormSubmit(event) {
    event.preventDefault();

    const code = promotionCodeInput.value.trim().toUpperCase();
    const description = promotionDescriptionInput.value.trim();
    const discountType = promotionDiscountTypeInput.value;
    const discountValue = Number(promotionDiscountValueInput.value);
    const minOrderAmount = Number(promotionMinOrderInput.value);

    const startsAt = promotionStartsAtInput.value
        ? new Date(promotionStartsAtInput.value).toISOString()
        : null;

    const expiresAt = promotionExpiresAtInput.value
        ? new Date(promotionExpiresAtInput.value).toISOString()
        : null;

    const usageLimit = promotionUsageLimitInput.value.trim() === ""
        ? null
        : Number(promotionUsageLimitInput.value);

    // Validate code
    if (!code) {
        alert("Promotion code cannot be empty.");
        return;
    }

    // Prevent duplicate codes
    const duplicateExists = allPromotions.some(promotion =>
        promotion.code.toUpperCase() === code &&
        promotion.id !== editingPromotionId
    );

    if (duplicateExists) {
        alert("A promotion with this code already exists.");
        return;
    }

    // Validate discount
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
        alert("Discount value must be greater than zero.");
        return;
    }

    if (discountType === "percentage" && discountValue > 100) {
        alert("Percentage discount cannot exceed 100%.");
        return;
    }

    // Validate minimum order amount
    if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
        alert("Minimum order amount cannot be negative.");
        return;
    }

    // Validate usage limit
    if (
        usageLimit !== null &&
        (!Number.isInteger(usageLimit) || usageLimit <= 0)
    ) {
        alert("Usage limit must be a positive integer or empty.");
        return;
    }

    // Validate dates
    if (startsAt && expiresAt && new Date(expiresAt) <= new Date(startsAt)) {
        alert("Expiration date must be later than the start date.");
        return;
    }

	const promotionData = {
	    code,
	    description: description || null,
	    discount_type: discountType,
	    discount_value: discountValue,
	    min_order_amount: minOrderAmount,
	    starts_at: startsAt,
	    expires_at: expiresAt,
	    usage_limit: usageLimit
	};

	try {
	    if (editingPromotionId !== null) {
		const updatedPromotion = await API.request(
		    `/promotions/${editingPromotionId}`,
		    {
			method: "PATCH",
			body: promotionData
		    }
		);

		allPromotions = allPromotions.map(promotion =>
		    promotion.id === editingPromotionId
			? mapApiPromotion(updatedPromotion)
			: promotion
		);
	    } else {
		const createdPromotion = await API.request("/promotions/", {
		    method: "POST",
		    body: promotionData
		});

		allPromotions.push(mapApiPromotion(createdPromotion));
	    }
	} catch (error) {
	    console.error("Failed to save promotion:", error);
	    alert(error.message || "Failed to save promotion.");
	    return;
	}

    renderPromotions();
    closePromotionModal();
}


/* ==============================
   Filter Promotions
============================== */

function getFilteredPromotions() {
    return allPromotions.filter(promotion => {

        const matchesSearch =
            promotion.code.toLowerCase().includes(searchQuery) ||
            (promotion.description || "").toLowerCase().includes(searchQuery);

        const isActive = promotion.isActive !== false;

        const matchesStatus =
            selectedStatus === "all" ||
            (selectedStatus === "active" && isActive) ||
            (selectedStatus === "inactive" && !isActive);

        return matchesSearch && matchesStatus;
    });
}


/* ==============================
   Render Promotions
============================== */

function renderPromotions() {
    const filteredPromotions = getFilteredPromotions();

    promotionsList.innerHTML = "";

    if (filteredPromotions.length === 0) {
        promotionsEmpty.hidden = false;
        return;
    }

    promotionsEmpty.hidden = true;

    promotionsList.innerHTML = filteredPromotions.map(promotion => {
        const isActive = promotion.isActive !== false;

        return `
            <article class="management-card">

                <div class="management-card__content">

                    <div class="management-card__header">
                        <h3>${escapePromotionHTML(promotion.code)}</h3>

                        <span class="management-status ${
                            isActive
                                ? "management-status--available"
                                : "management-status--unavailable"
                        }">
                            ${isActive ? "Active" : "Inactive"}
                        </span>
                    </div>

                    <p class="management-card__description">
                        ${escapePromotionHTML(promotion.description || "No description")}
                    </p>

                    <div class="management-card__details">
                        <span>
                            Discount: <strong>${formatDiscount(promotion)}</strong>
                        </span>

                        <span>
                            Minimum order: ${formatPromotionAmount(promotion.minOrderAmount)}
                        </span>

                        <span>
                            Usage limit: ${promotion.usageLimit ?? "Unlimited"}
                        </span>
                    </div>

                    <div class="management-card__details">
                        <span>
                            Starts: ${formatPromotionDate(promotion.startsAt)}
                        </span>

                        <span>
                            Expires: ${formatPromotionDate(promotion.expiresAt)}
                        </span>
                    </div>

                </div>

                <div class="management-card__actions">
                    <button
                        type="button"
                        class="button button--secondary"
                        data-action="edit"
                        data-promotion-id="${promotion.id}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="button button--secondary"
                        data-action="toggle"
                        data-promotion-id="${promotion.id}"
                    >
                        ${isActive ? "Disable" : "Enable"}
                    </button>
                </div>

            </article>
        `;
    }).join("");
}


/* ==============================
   Event Listeners
============================== */

function initPromotionEvents() {

    // Search
    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderPromotions();
    });

    // Status filter
    statusFilter.addEventListener("change", () => {
        selectedStatus = statusFilter.value;
        renderPromotions();
    });

    // Open modal for adding a promotion
    addPromotionButton.addEventListener("click", () => {
        openPromotionModal();
    });

    // Close modal
    closePromotionModalButton.addEventListener("click", closePromotionModal);
    cancelPromotionModalButton.addEventListener("click", closePromotionModal);

    // Close modal when clicking outside
    promotionModal.addEventListener("click", event => {
        if (event.target === promotionModal) {
            closePromotionModal();
        }
    });

    // Close modal with Escape
    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            !promotionModal.classList.contains("hidden")
        ) {
            closePromotionModal();
        }
    });

    // Form submit
    promotionForm.addEventListener("submit", handlePromotionFormSubmit);

    // Edit and toggle promotions
    promotionsList.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const promotionId = Number(button.dataset.promotionId);
        const action = button.dataset.action;

        if (action === "edit") {
            const promotion = allPromotions.find(
                item => item.id === promotionId
            );

            if (!promotion) return;

            openPromotionModal(promotion);
        }

        if (action === "toggle") {
            const promotion = allPromotions.find(
                item => item.id === promotionId
            );

            if (!promotion) return;

            try {
                const updatedPromotion = await API.request(
                    `/promotions/${promotionId}`,
                    {
                        method: "PATCH",
                        body: {
                            is_active: promotion.isActive === false
                        }
                    }
                );

                allPromotions = allPromotions.map(item =>
                    item.id === promotionId
                        ? mapApiPromotion(updatedPromotion)
                        : item
                );

                renderPromotions();
            } catch (error) {
                console.error("Failed to update promotion status:", error);
                alert(error.message || "Failed to update promotion status.");
            }
        }
    });
}


/* ==============================
   Initialize Promotions Page
============================== */

function initPromotionsPage() {
    initPromotionEvents();
    loadPromotionsPage();
}

initPromotionsPage();
