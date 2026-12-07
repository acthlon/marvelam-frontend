import axios from "axios";


export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "https://marvelam.onrender.com/").replace(/\/?$/, "/");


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
    ORDERS: "api/v1/orders/index/",
    ORDER_DETAILS: (orderNumber) => `api/v1/orders/${orderNumber}/details/`,
    PRODUCTS: "api/v1/products/",
    PRODUCT_DETAIL_URL: (slug, id) => `api/v1/products/${slug}/${id}/`,
    MATERIALS: "api/v1/materials/",
    FABRICS_DETAIL_URL: (slug, id) => `api/v1/materials/${slug}/${id}/`,
    CART: "api/v1/cart/",
    CART_ADD: "api/v1/cart/add/",
    CART_MANAGE: (itemId) => `api/v1/cart/${itemId}/manage/`,
    CHECKOUT: "api/v1/checkout/",
    DELIVERY_ADDRESS: "api/v1/orders/address/delivery/",
    DELIVERY_ADDRESS_MANAGE: (address_id) => `api/v1/orders/address/delivery/${address_id}/manage/`,
    DELIVERY_METHODS: "api/v1/orders/delivery-method/",
    PLACE_ORDER: "api/v1/orders/place-order/",
};


const TOKEN_KEY = "mac_auth_token";
const REFRESH_KEY = "mac_refresh_token";
const USER_KEY = "mac_user_email";

export const getAuthToken = () => {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
};

export const getRefreshToken = () => {
    return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY) || null;
};

export const setAuthSession = ({ accessToken, refreshToken, email, rememberMe = true }) => {
    try {
        const storage = rememberMe ? localStorage : sessionStorage;

        console.log({
            "TOKEN_KEY BEFORE_LOGININ": localStorage.getItem(TOKEN_KEY),
            "REFRESH_KEY BEFORE_LOGININ": localStorage.getItem(REFRESH_KEY),
            "USER_KEY BEFORE_LOGININ": localStorage.getItem(USER_KEY),
        })
        if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
        if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken);
        if (email) storage.setItem(USER_KEY, email);

        console.log({
            "TOKEN_KEY AFTER_LOGIN": localStorage.getItem(TOKEN_KEY),
            "REFRESH_KEY AFTER_LOGIN": localStorage.getItem(REFRESH_KEY),
            "USER_KEY AFTER_LOGIN": localStorage.getItem(USER_KEY),
        })

    } catch (err) {
        console.error("Storage write error:", err);
    }
};

export const isAuthenticated = () => Boolean(getAuthToken());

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



        console.log({
            "TOKEN_KEY BEFORE_SIGNOUT": localStorage.getItem(TOKEN_KEY),
            "REFRESH_KEY BEFORE_SIGNOUT": localStorage.getItem(REFRESH_KEY),
            "USER_KEY BEFORE_SIGNOUT": localStorage.getItem(USER_KEY),
        })

        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
        sessionStorage.removeItem(USER_KEY);

        console.log({
            "TOKEN_KEY": localStorage.getItem(TOKEN_KEY),
            "REFRESH_KEY": localStorage.getItem(REFRESH_KEY),
            "USER_KEY": localStorage.getItem(USER_KEY),
        })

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