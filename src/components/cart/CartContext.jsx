import { createContext, useContext, useState, useEffect, useCallback } from "react";
import apiClient, { ENDPOINTS } from "../../utils/client";

const CartContext = createContext();

export function CartProvider({ children }) {

    const [cartItems, setCartItems] = useState([]);


    const [cartSummary, setCartSummary] = useState({
        totalQuantity: 0,
        subTotal: 0,
        totalDiscount: 0,
        totalDiscountedPrice: 0
    });
    const [similarItems, setSimilarItems] = useState([])
    const [loading, setLoading] = useState(false);


    const refreshCart = useCallback(async () => {
        try {
            setLoading(true);
            const response = await apiClient.get(ENDPOINTS.CART);

            if (response?.data) {
                const rawItems = response.data.cart_items || [];
                const summary = response.data.cart_summary
                const similarItems = response.data.other_similar_items || []

                setCartItems(rawItems);
                setSimilarItems(similarItems)

                setCartSummary({
                    totalQuantity: Number(summary.total_item_quantity) || 0,
                    subTotal: Number(summary.cart_total_actual_price) || 0,
                    totalDiscount: Number(summary.cart_total_discount) || 0,
                    totalDiscountedPrice: Number(summary.cart_total_discounted_price) || 0
                });
            }
        } catch (err) {
            console.warn("Notice loading cart from server:", err.message);
        } finally {
            setLoading(false);
        }
    },[]);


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
                setCartItems(response.data.cart_items);
            } else {
                await refreshCart();
            }
        } catch (err) {
            console.error("Failed to add item to server cart:", err);
            throw err;
        }
    };


    const removeCartItem = async (itemId) => {
                // Optimistic UI update: instantly drop from screen without waiting for API
        setCartItems((prev) => prev.filter((item) => String(item.itemId || item.id) !== String(itemId)));

        try {
            await apiClient.delete(ENDPOINTS.CART_MANAGE(itemId));
            await refreshCart();
        } catch (err) {
            console.error("Failed to remove item:", err);
            await refreshCart(); 
        }
    };

    const updateCartQuantity = async (itemId, newQuantity) => {
        if (newQuantity <= 0) {
            return removeCartItem(itemId);
        }
        try {
            await apiClient.patch(ENDPOINTS.CART_MANAGE(itemId), { quantity: newQuantity });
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
                cartSummary,
                similarItems,
                loading,
                addToCart,
                removeCartItem,
                updateCartQuantity,
                refreshCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);