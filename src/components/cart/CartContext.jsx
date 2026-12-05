import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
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
    // Tracks active item mutation ({ itemId, type: "inc" | "dec" | "delete" }) for UI feedback & global lock
    const [pendingAction, setPendingAction] = useState(null);
    const mutatingRef = useRef(false);


    const refreshCart = useCallback(async () => {
        try {
            setLoading(true);
            const response = await apiClient.get(ENDPOINTS.CART);
            
            if (response?.data) {
               
                const rawItems = response.data.cart_items || [];
                const summary = response.data.cart_summary || {}
                const otherSimilarItems = response.data.other_similar_items || []

                setCartItems(rawItems);
                setSimilarItems(otherSimilarItems)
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
    }, []);


    useEffect(() => {
        refreshCart();
    }, [refreshCart]);

    const addToCart = async (quantity, varId, modelType = "productvariantsize") => {

        const parsedQuantity = Math.max(1, Number(quantity) || 1)
        const payload = modelType === "materialvariant"
            ? { material_var_id: Number(varId), quantity : parsedQuantity }
            : { product_var_size_id: Number(varId), quantity : parsedQuantity };

        try {
            const response = await apiClient.post(ENDPOINTS.CART_ADD, payload);

            if (response.data?.session_key) {
                localStorage.setItem("guest_cart_id", response.data.session_key)
            }
           
            await refreshCart();

        } catch (err) {
            console.error("Failed to add item to server cart:", err);
            throw err;
        }
    };


    const removeCartItem = async (itemId) => {
        if (!itemId || mutatingRef.current) return;
        mutatingRef.current = true;
        setPendingAction({ itemId: String(itemId), type: "delete" });

        try {
            await apiClient.delete(ENDPOINTS.CART_MANAGE(itemId));
        } catch (err) {
            console.error("Failed to remove item:", err);
        } finally {
            await refreshCart();
            mutatingRef.current = false;
            setPendingAction(null);
        }
    };

    const updateCartQuantity = async (itemId, newQuantity, actionType = "update") => {
        if (!itemId || mutatingRef.current) return;
        if (newQuantity <= 0) {
            return removeCartItem(itemId);
        }

        mutatingRef.current = true;
        setPendingAction({ itemId: String(itemId), type: actionType });

        try {
            await apiClient.patch(ENDPOINTS.CART_MANAGE(itemId), { quantity: newQuantity });
        } catch (err) {
            console.error("Failed to update quantity:", err);
        } finally {
            await refreshCart();
            mutatingRef.current = false;
            setPendingAction(null);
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
                pendingAction,
                isMutating: Boolean(pendingAction),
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