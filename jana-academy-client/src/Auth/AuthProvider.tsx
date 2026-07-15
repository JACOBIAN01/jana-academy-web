import { useEffect, type ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useAuthStore } from "../store/authStore";
import { auth } from "./auth";
import { useUI } from "../context/UIContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const { addToast } = useUI();
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const { setUser, setAppUser, setRole, setLoading, clearAuth } =
        useAuthStore.getState();

      setLoading(true);

      if (!currentUser) {
        clearAuth();
        return;
      }

      setUser(currentUser);

      try {
        const idToken = await currentUser.getIdToken();
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/v1/users/sync`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              firebaseUid: currentUser.uid,
              name: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL,
            }),
          },
        );

        if (!response.ok) {
          if (response.status === 403) {
            const errData = await response.json();
            addToast(errData.message || "Your account has been banned.", "error");
            await auth.signOut();
            clearAuth();
            return;
          }
          throw new Error("Failed to sync user");
        }

        const data = await response.json();

        setAppUser(data.user);
        setRole(data.role);
      } catch (error) {
        console.error("User sync failed:", error);
        setAppUser(null);
        setRole(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [addToast]);

  return <>{children}</>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = useAuthStore;
