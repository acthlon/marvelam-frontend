import axios from "axios";


export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL).replace(/\/?$/, "/");

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 60000, // 60 seconds defensive timeout for cloud database roundtrips
    withCredentials: true,
});


export const ENDPOINTS = {
    HOME: "api/v1/home/",
    LOGIN: "api/v1/auth/login/",
    REGISTER: "api/v1/auth/register/",
    RESEND_VERIFY_EMAIL: "api/v1/auth/resend-activation/",
    TOKEN_REFRESH: "api/v1/auth/token/refresh/",
    LOGOUT: "api/v1/auth/logout/",
    PASSWORD_RESET: "api/v1/auth/password-reset/",
    PASSWORD_RESET_CONFIRM: (userId, token) => `api/v1/auth/password-reset/${userId}/${token}/`,
    USER_PROFILE: (pk) => `api/v1/auth/profile/${pk}/`,
    UPDATE_PASSWORD: (pk) => `api/v1/auth/update-password/${pk}/`,
    ORDERS: "api/v1/orders/index/",
    ORDER_DETAILS: (orderNumber) => `api/v1/orders/${orderNumber}/details/`,
    ORDER_TRACK: (trackingId) => `api/v1/orders/track/${encodeURIComponent(trackingId)}/`,
    PRODUCTS: "api/v1/products/",
    PRODUCT_DETAIL_URL: (slug, id) => `api/v1/products/${slug}/${id}/`,
    MATERIALS: "api/v1/materials/",
    FABRICS_DETAIL_URL: (slug, id) => `api/v1/materials/${slug}/${id}/`,
    NEW_ARRIVALS: "api/v1/new-arrivals/",
    CART: "api/v1/cart/",
    CART_ADD: "api/v1/cart/add/",
    CART_MANAGE: (itemId) => `api/v1/cart/${itemId}/manage/`,
    CHECKOUT: "api/v1/checkout/",
    DELIVERY_ADDRESS: "api/v1/orders/address/delivery/",
    DELIVERY_ADDRESS_MANAGE: (address_id) => `api/v1/orders/address/delivery/${address_id}/manage/`,
    DELIVERY_METHODS: "api/v1/orders/delivery-method/",
    PLACE_ORDER: "api/v1/orders/place-order/",
    PAYMENT_VERIFY: "api/v1/payments/verify/",
    PAYMENT_REINITIALIZE: (orderId) => `api/v1/payments/${orderId}/initialize/`,
    WALLET: "api/v1/payments/wallet/",
    OVERPAYMENT_WALLET: (orderNumber) =>
        `api/v1/payments/overpayment/${encodeURIComponent(orderNumber)}/credit-wallet/`,
};


const TOKEN_KEY = "mac_auth_token";
const REFRESH_KEY = "mac_refresh_token";
const USER_KEY = "mac_user_email";
const USER_ID_KEY = "mac_user_id";
const ADMIN_KEY = "mac_is_admin";
const ADMIN_URL_KEY = "mac_admin_url";

export const getAuthToken = () => {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
};

export const getRefreshToken = () => {
    return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY) || null;
};

const decodeJwtPayload = (token) => {
    if (!token || typeof token !== "string") return null;
    try {
        const segments = token.split(".");
        if (segments.length < 2) return null;
        const base64 = segments[1].replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        return JSON.parse(atob(padded));
    } catch {
        return null;
    }
};

export const getUserId = () => {
    const storedId = localStorage.getItem(USER_ID_KEY) || sessionStorage.getItem(USER_ID_KEY);
    if (storedId) return storedId;

    const payload = decodeJwtPayload(getAuthToken());
    if (!payload) return null;
    return payload.user_id || payload.sub || payload.id || payload.pk || null;
};

export const setAuthSession = ({ accessToken, refreshToken, email, userId, rememberMe = true }) => {
    try {
        const storage = rememberMe ? localStorage : sessionStorage;

        // Fresh login (not silent token refresh): clear any prior user's cached admin flag
        if (email || userId) {
            localStorage.removeItem(ADMIN_KEY);
            localStorage.removeItem(ADMIN_URL_KEY);
            sessionStorage.removeItem(ADMIN_KEY);
            sessionStorage.removeItem(ADMIN_URL_KEY);
        }

        if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
        if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken);
        if (email) storage.setItem(USER_KEY, email);
        if (userId) storage.setItem(USER_ID_KEY, String(userId));

        window.dispatchEvent(new CustomEvent("auth:session-updated"));
    } catch (err) {
        console.error("Storage write error:", err);
    }
};

export const isAuthenticated = () => Boolean(getAuthToken());

export const hasAdminFlag = () =>
    localStorage.getItem(ADMIN_KEY) !== null || sessionStorage.getItem(ADMIN_KEY) !== null;

export const getIsAdmin = () => {
    if (!isAuthenticated()) return false;
    return (
        localStorage.getItem(ADMIN_KEY) === "true" ||
        sessionStorage.getItem(ADMIN_KEY) === "true"
    );
};

export const getAdminUrl = () => {
    const storedUrl =
        localStorage.getItem(ADMIN_URL_KEY) || sessionStorage.getItem(ADMIN_URL_KEY) || "";
    const rawPath = (storedUrl || import.meta.env.VITE_ADMIN_URL || "backoffice/").trim();
    if (/^https?:\/\//i.test(rawPath)) return rawPath;
    return `${API_BASE_URL}${rawPath.replace(/^\/+/, "")}`;
};

export const setAdminStatus = (isAdmin, adminUrl = "") => {
    try {
        const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
        localStorage.removeItem(ADMIN_KEY);
        localStorage.removeItem(ADMIN_URL_KEY);
        sessionStorage.removeItem(ADMIN_KEY);
        sessionStorage.removeItem(ADMIN_URL_KEY);

        if (isAuthenticated()) {
            storage.setItem(ADMIN_KEY, isAdmin ? "true" : "false");
            if (isAdmin && adminUrl) {
                storage.setItem(ADMIN_URL_KEY, String(adminUrl).trim());
            }
        }
        window.dispatchEvent(new CustomEvent("auth:session-updated"));
    } catch (err) {
        console.error("Admin status storage error:", err);
    }
};

export const logout = async () => {
    const accessToken = getAuthToken();
    const refreshToken = getRefreshToken();
    try {
        if (refreshToken || accessToken) {
            await apiClient.post(ENDPOINTS.LOGOUT, {
                refresh: refreshToken,
                access: accessToken,
            });
        }
    } catch (err) {
        console.warn("Backend token revocation failed, proceeding with local purge:", err);
    } finally {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(USER_ID_KEY);
        localStorage.removeItem(ADMIN_KEY);
        localStorage.removeItem(ADMIN_URL_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
        sessionStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(USER_ID_KEY);
        sessionStorage.removeItem(ADMIN_KEY);
        sessionStorage.removeItem(ADMIN_URL_KEY);

        // Broadcast a custom event so protected routes and headers update immediately
        window.dispatchEvent(new CustomEvent("auth:session-expired"));
    }
};

apiClient.interceptors.request.use(
    (config) => {

        if (config.url && !config.url.startsWith("http://") && !config.url.startsWith("https://")) {
            config.url = config.url.replace(/^\/+/, "");
        }

        const guestCartId = localStorage.getItem("guest_cart_id")
        const token = getAuthToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        if (guestCartId) {
            config.headers["X-Guest-Cart-Id"] = guestCartId
        }

        return config;
    },
    (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((queuedPromise) => {
        if (error) {
            queuedPromise.reject(error);
        } else {
            queuedPromise.resolve(token);
        }
    });
    failedQueue = [];
};


apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;


        if (!error.response || error.response.status !== 401 || !originalRequest) {
            return Promise.reject(error);
        }


        const isAuthRoute =
            originalRequest.url?.includes(ENDPOINTS.LOGIN) ||
            originalRequest.url?.includes(ENDPOINTS.REGISTER) ||
            originalRequest.url?.includes(ENDPOINTS.TOKEN_REFRESH);

        if (isAuthRoute || originalRequest._retry) {
            if (originalRequest.url?.includes(ENDPOINTS.TOKEN_REFRESH)) {
                logout();
                window.dispatchEvent(new CustomEvent("auth:session-expired"));
            }
            return Promise.reject(error);
        }


        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            })
                .then((newToken) => {
                    originalRequest.headers.Authorization = `Bearer ${newToken}`;
                    return apiClient(originalRequest);
                })
                .catch((error) => Promise.reject(error));
        }


        originalRequest._retry = true;
        isRefreshing = true;

        const refreshToken = getRefreshToken();
        if (!refreshToken) {
            isRefreshing = false;
            logout();
            window.dispatchEvent(new CustomEvent("auth:session-expired"));
            return Promise.reject(error);
        }

        try {

            const response = await axios.post(`${API_BASE_URL}${ENDPOINTS.TOKEN_REFRESH}`, {
                refresh: refreshToken,
                refresh_token: refreshToken,
            });

            const newAccessToken =
                response.data?.access || response.data?.access_token || response.data?.token;
            const newRefreshToken =
                response.data?.refresh || response.data?.refresh_token;

            if (!newAccessToken) {
                throw new Error("Invalid token payload returned from refresh endpoint.");
            }

            const useLocalStorage = Boolean(localStorage.getItem(REFRESH_KEY));
            setAuthSession({
                accessToken: newAccessToken,
                refreshToken: newRefreshToken || refreshToken,
                rememberMe: useLocalStorage,
            });


            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            processQueue(null, newAccessToken);


            return apiClient(originalRequest);
        } catch (refreshError) {

            processQueue(refreshError, null);
            logout();
            window.dispatchEvent(new CustomEvent("auth:session-expired"));
            return Promise.reject(refreshError);
        } finally {

            isRefreshing = false;
        }
    }
);

export default apiClient;