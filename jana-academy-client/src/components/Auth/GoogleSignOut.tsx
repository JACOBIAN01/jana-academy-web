import { motion } from "framer-motion";
import { signOut } from "firebase/auth";
import { auth } from "../../Auth/auth";
import { LogOut } from "lucide-react";

export default function GoogleSignOut() {
  const handleSignOut = async () => {
    await signOut(auth);
    console.log("Signed Out");
  };

  return (
    <motion.button
      onClick={handleSignOut}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-5 py-3 shadow-sm transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 sm:w-auto cursor-pointer"
    >
      <LogOut className="w-5 h-5 text-gray-500" />

      <span className="text-gray-700 font-medium">Sign Out</span>
    </motion.button>
  );
}
