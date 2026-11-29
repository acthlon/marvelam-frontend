import { createContext, useContext, useState, useEffect, useCallback } from "react";
import apiClient, { ENDPOINTS } from "../../utils/client";

const CartContext = createContext();

export function CartProvider({ children }) {

    const [cartItems, setCartItems] = useState([]);


    const [cartSummary, setCartSummary] = useState({
        totalQuantity: 0,
        totalActualPrice: 0,
        totalDiscount: 0,
        totalDiscountedPrice: 0
    });


    const [loading, setLoading] = useState(false);


    const normalizeItems = useCallback((rawItems) => {
        if (!Array.isArray(rawItems)) return [];

        return rawItems.map((item, index) => {
            const id = String(item.id);

            return {
                uniqueId: `${id}-${item.color || "none"}-${item.size || "none"}`,
                itemId: id,
                name: item.product_name || item.name || "Apparel Item",
                modelName: item.model_name,
                typeLabel: item.type_label,
                actualPrice: Number(item.price || item.actual_price) || 0,
                discountedPrice: item.discounted_price ? Number(item.discounted_price) : null,
                perentDiscount: Math.round(item.percent_discount),
                quantity: Number(item.quantity) || 1,
                subTotal: item.item_subtotal_price,
                color: item.color || null,
                size: item.size || null,
                image: item.pry_image || item.image || `https://picsum.photos/seed/${id}/300/400`,
            };
        });
    }, []);


    const refreshCart = useCallback(async () => {
        try {
            setLoading(true);
            const response = await apiClient.get(ENDPOINTS.CART);

            if (response?.data) {
                const rawItems = response.data.cart_items || response.data.items || [];
                const summary = response.data.cart_summary
                setCartItems(normalizeItems(rawItems));

                setCartSummary({
                    totalQuantity: Number(summary.total_item_quantity) || 0,
                    totalActualPrice: Number(summary.cart_total_actual_price) || 0,
                    totalDiscount: Number(summary.cart_total_discount) || 0,
                    totalDiscountedPrice: Number(summary.cart_total_discounted_price) || 0
                });
            }
        } catch (err) {
            console.warn("Notice loading cart from server:", err.message);
        } finally {
            setLoading(false);
        }
    }, [normalizeItems]);


    useEffect(() => {
        refreshCart();
    }, [refreshCart]);

    const addToCart = async (varId, modelType = "productvariantsize") => {

        const payload = modelType === "materialvariant"
            ? { material_var_id: Number(varId) }
            : { product_var_size_id: Number(varId) };

        try {
            const response = await apiClient.post(ENDPOINTS.CART_ADD, payload);

            if (response?.data?.cart_items) {
                setCartItems(normalizeItems(response.data.cart_items));
            } else {
                await refreshCart();
            }
        } catch (err) {
            console.error("Failed to add item to server cart:", err);
            throw err;
        }
    };


    const removeFromCart = async (itemId) => {
        try {
            await apiClient.delete(`cart/${itemId}/manage/`);
            await refreshCart();
        } catch (err) {
            console.error("Failed to remove item:", err);
        }
    };

    const updateQuantity = async (itemId, newQuantity) => {
        if (newQuantity <= 0) {
            return removeFromCart(itemId);
        }
        try {
            await apiClient.patch(`cart/${itemId}/manage/`, { quantity: newQuantity });
            await refreshCart();
        } catch (err) {
            console.error("Failed to update quantity:", err);
        }
    };

    return (
        <CartContext.Provider
            value={{
                cartItems,
                cartCount: cartSummary.totalQuantity,
                subtotal: cartSummary.totalActualPrice,
                totalDiscount: cartSummary.totalDiscount,
                totalDiscountedPrice: cartSummary.totalDiscountedPrice,
                loading,
                addToCart,
                removeFromCart,
                updateQuantity,
                refreshCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);