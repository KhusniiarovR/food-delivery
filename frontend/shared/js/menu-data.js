/* ==============================
   Menu Data
============================== */

let categories = [];
let products = [];

window.Menu = {
    setData(newCategories, newProducts) {
        categories = newCategories;
        products = newProducts;
    },

    getProductById(productId) {
        return products.find(
            product => product.id === Number(productId)
        );
    }
};
