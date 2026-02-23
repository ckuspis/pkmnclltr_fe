import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3001/api",
  withCredentials: true,
});

// Redirect to login on 401 responses (except /auth/me)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      !err.config.url.includes("/auth/me")
    ) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────
export const login = (username, password) =>
  api.post("/auth/login", { username, password });

export const register = (username, displayName, password) =>
  api.post("/auth/register", { username, displayName, password });

export const logout = () => api.post("/auth/logout");

export const getMe = () => api.get("/auth/me");

// ── TCGdex Search ─────────────────────────────────────
export const searchCards = (q, set, rarity, type, category, page, pageSize) =>
  api.get("/search", { params: { q, set, rarity, type, category, page, pageSize } });

export const getCard = (cardId) =>
  api.get(`/search/${cardId}`);

export const getSets = () => api.get("/sets");
export const getRarities = () => api.get("/rarities");
export const getTypes = () => api.get("/types");
export const getCategories = () => api.get("/categories");

// ── Collection (authenticated) ────────────────────────
export const addToCollection = (cardId, quantity, condition, notes) =>
  api.post("/collection", { cardId, quantity, condition, notes });

export const getCollection = (params) =>
  api.get("/collection", { params });

export const getStats = () => api.get("/collection/stats");

export const updateCard = (id, data) =>
  api.patch(`/collection/${id}`, data);

export const deleteCard = (id) =>
  api.delete(`/collection/${id}`);

export const scanCard = (imageBase64) =>
  api.post("/scan", { image: imageBase64 });

// ── Public Collection ─────────────────────────────────
export const getPublicCollection = (username, params) =>
  api.get(`/u/${username}/collection`, { params });

export const getPublicStats = (username) =>
  api.get(`/u/${username}/stats`);

export default api;