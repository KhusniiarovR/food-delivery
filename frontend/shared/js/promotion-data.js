const PROMOTIONS_STORAGE_KEY = "food-house-promotions";

const DEFAULT_PROMOTIONS = [
    {
        id: 1,
        code: "WELCOME10",
        description: "Welcome discount",
        discountType: "percentage",
        discountValue: 15,
        minOrderAmount: 500,
        startsAt: "2026-12-03T11:41:50+06:00",
        expiresAt: "2027-01-01T06:00:00+06:00",
        usageLimit: 1,
        isActive: true
    }
];

function getPromotions() {
    const savedPromotions = localStorage.getItem(PROMOTIONS_STORAGE_KEY);

    if (savedPromotions === null) {
        localStorage.setItem(
            PROMOTIONS_STORAGE_KEY,
            JSON.stringify(DEFAULT_PROMOTIONS)
        );

        return [...DEFAULT_PROMOTIONS];
    }

    try {
        return JSON.parse(savedPromotions);
    } catch {
        return [...DEFAULT_PROMOTIONS];
    }
}

function savePromotions(promotions) {
    localStorage.setItem(
        PROMOTIONS_STORAGE_KEY,
        JSON.stringify(promotions)
    );
}

window.Promotions = {
    getAll: getPromotions,
    saveAll: savePromotions
};
