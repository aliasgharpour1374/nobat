import { create } from "zustand";

type User = { id: number, name: string, role: "CLIENT" | "PROVIDER" | "ADMIN" };
type State = {
  token?: string | null,
  user?: User | null,
  setAuth: (t?: string | null, u?: User | null) => void,
  logout: () => void,
};

export const useAuth =
  create <
  State >
  ((set) => ({
    token: null,
    user: null,
    setAuth: (token, user) => {
      if (token) localStorage.setItem("token", token);
      else localStorage.removeItem("token");
      set({ token, user });
    },
    logout: () => {
      localStorage.removeItem("token");
      set({ token: null, user: null });
    },
  }));
