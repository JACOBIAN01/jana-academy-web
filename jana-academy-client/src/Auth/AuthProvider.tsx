import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AuthContext = createContext<any>(null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function AuthProvider({ children }: any) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [appUser, setAppUser] = useState(null);
  const [loading, setLoading] = useState(true);


useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
    setLoading(true);

    if (!currentUser) {
      setUser(null);
      setRole(null);
      setAppUser(null);
      setLoading(false);
      return;
    }

    setUser(currentUser);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/v1/users/sync`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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
}, []);

  return (
    <AuthContext.Provider value={{ user, appUser, role, loading }}>{children}</AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
