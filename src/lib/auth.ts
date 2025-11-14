//src/lib/auth.ts
export const getToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("token") : null;

export const setToken = (t: string) =>
  typeof window !== "undefined" ? localStorage.setItem("token", t) : undefined;

export const clearToken = () =>
  typeof window !== "undefined" ? localStorage.removeItem("token") : undefined;
