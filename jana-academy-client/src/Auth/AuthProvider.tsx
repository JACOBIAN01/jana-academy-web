import { useEffect, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useAuthStore } from "../store/authStore";
import { auth } from "./auth";
import { useUI } from "../context/UIContext";
import { syncWithRetry, type SyncResult } from "./accountSync";

const API_URL = import.meta.env.VITE_API_URL;
// Points and role are refreshed at most this often when the tab regains focus.
const FOCUS_REFRESH_INTERVAL_MS = 30_000;

type AuthState = ReturnType<typeof useAuthStore.getState>;
type AccountResponse = { user: NonNullable<AuthState["appUser"]>; role: AuthState["role"] };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function requestSync(currentUser: User): Promise<SyncResult<AccountResponse>> {
  try {
    const idToken = await currentUser.getIdToken();
    const response = await fetch(`${API_URL}/api/v1/users/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        firebaseUid: currentUser.uid,
        name: currentUser.displayName,
        email: currentUser.email,
        photoURL: currentUser.photoURL,
      }),
    });

    if (response.ok) {
      return { kind: "ok", data: await response.json() };
    }
    if (response.status === 403) {
      const body = await response.json().catch(() => ({}));
      return { kind: "banned", message: body.message || "Your account has been banned." };
    }
    if (response.status === 429 || response.status >= 500) {
      return { kind: "retry" };
    }
    return { kind: "failed" };
  } catch (error) {
    console.warn("User sync request failed:", error);
    return { kind: "retry" }; // offline, server unreachable, or a bad response body
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { addToast } = useUI();

  useEffect(() => {
    // Bumped on every auth change, so a sync for an older sign-in stops.
    let generation = 0;
    let disposed = false;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const myGeneration = ++generation;
      const isCurrent = () => !disposed && myGeneration === generation;
      const { setUser, setAppUser, setRole, setLoading, clearAuth } =
        useAuthStore.getState();

      setLoading(true);

      if (!currentUser) {
        clearAuth();
        return;
      }

      setUser(currentUser);

      const signOutWith = async (message: string) => {
        addToast(message, "error");
        await auth.signOut().catch((error) => console.error("Sign-out failed:", error));
        if (isCurrent()) clearAuth();
      };

      await syncWithRetry({
        request: () => requestSync(currentUser),
        isCurrent,
        sleep,
        onSynced: (data, recovered) => {
          setAppUser(data.user);
          setRole(data.role);
          setLoading(false);
          if (recovered) addToast("Connected to Jana Academy again.", "success");
        },
        onBanned: (message) => signOutWith(message),
        // Without a synced account the app cannot work; start over cleanly.
        onFailed: () => signOutWith("We couldn't set up your account. Please sign in again."),
        onUnblock: () => {
          // Stop blocking the page, and keep trying quietly in the background.
          setAppUser(null);
          setRole(null);
          setLoading(false);
          addToast("Can't reach Jana Academy right now. Retrying in the background…", "warning");
        },
      });
    });

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [addToast]);

  // Points and role change on the server (grading, promotions), so refresh
  // them when the user comes back to the tab.
  useEffect(() => {
    let lastRefresh = Date.now();

    const refreshAccount = async () => {
      if (document.visibilityState !== "visible") return;
      const { user, appUser, loading } = useAuthStore.getState();
      if (!user || !appUser || loading) return;
      if (Date.now() - lastRefresh < FOCUS_REFRESH_INTERVAL_MS) return;
      lastRefresh = Date.now();

      try {
        const token = await user.getIdToken();
        const response = await fetch(`${API_URL}/api/v1/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (useAuthStore.getState().user !== user) return;

        if (response.status === 403) {
          const body = await response.json().catch(() => ({}));
          addToast(body.message || "Your account has been banned.", "error");
          await auth.signOut();
          return;
        }
        if (!response.ok) return;

        const data: AccountResponse = await response.json();
        const state = useAuthStore.getState();
        if (state.user !== user || !state.appUser) return;
        // Touch only points and role, and only when they changed, so an open
        // profile form is not reset by an unrelated refresh.
        const points = data.user.points ?? 0;
        if (state.appUser.points !== points || state.appUser.role !== data.user.role) {
          state.setAppUser({ ...state.appUser, points, role: data.user.role });
        }
        if (state.role !== data.role) state.setRole(data.role);
      } catch (error) {
        console.warn("Could not refresh account details:", error);
      }
    };

    document.addEventListener("visibilitychange", refreshAccount);
    return () => document.removeEventListener("visibilitychange", refreshAccount);
  }, [addToast]);

  return <>{children}</>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = useAuthStore;
