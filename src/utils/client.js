import axios from "axios";


export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/"
).replace(/\/?$/, "/");


export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 30000, // Cancel after 30 seconds to prevent frozen requests
});


export const ENDPOINTS = {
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
    CART: "api/v1/cart/",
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
        if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
        if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken);
        if (email) storage.setItem(USER_KEY, email);
    } catch (err) {
        console.error("Storage write error:", err);
    }
};

export const isAuthenticated = () => Boolean(getAuthToken());

export const logout = () => {
    try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
        sessionStorage.removeItem(USER_KEY);
    } catch (err) {
        console.error("Storage purge error:", err);
    }
};

apiClient.interceptors.request.use(
    (config) => {

        if (config.url && !config.url.startsWith("http://") && !config.url.startsWith("https://")) {
            config.url = config.url.replace(/^\/+/, "");
        }


        const token = getAuthToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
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