import { create } from "zustand";
import type { User } from "firebase/auth";

type Role = "Super_Admin" | "Admin" | "Quiz_Master" | "User" | null;

type AppUser = {
  _id?: string;
  firebaseUid: string;
  name: string;
  email: string;
  photoURL?: string;
  role: "Super_Admin" | "Admin" | "Quiz_Master" | "User";
  points?: number;
  status?: "Active" | "Banned";
  phoneNumber?: string;
  bio?: string;
  city?: string;
  dateOfBirth?: string;
  occupation?: string;
  education?: string;
} | null;

type AuthStore = {
  user: User | null;
  appUser: AppUser;
  role: Role;
  loading: boolean;

  setUser: (user: User | null) => void;
  setAppUser: (appUser: AppUser) => void;
  setRole: (role: Role) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
  setPoints: (points: number) => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  appUser: null,
  role: null,
  loading: true,

  setUser: (user) => set({ user }),
  setAppUser: (appUser) => set({ appUser }),
  setRole: (role) => set({ role }),
  setLoading: (loading) => set({ loading }),

  clearAuth: () =>
    set({
      user: null,
      appUser: null,
      role: null,
      loading: false,
    }),

  setPoints: (points) =>
    set((state) => ({
      appUser: state.appUser ? { ...state.appUser, points } : null,
    })),
}));