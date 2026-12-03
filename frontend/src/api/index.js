import * as mockApi from "./mockApi";
import * as httpApi from "./httpApi";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

const api = USE_MOCK ? mockApi : httpApi;
export default api;
