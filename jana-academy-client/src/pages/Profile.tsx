import { motion } from "framer-motion";
import { Mail, UserRound } from "lucide-react";
import { useAuth } from "../Auth/AuthProvider";
import Navbar from "../components/Navbar/Navbar";
import GoogleSignOut from "../components/Auth/GoogleSignOut";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import Footer from "../components/Footer/Footer";

// User Profile Page
const Profile = () => {
  const { user, appUser, role, loading } = useAuth();

  if (loading) {
    return (
      <>
        <ProfileLoader />
      </>
    );
  }

  if (!user) {
    return <AskSignIn />;
  }

  const photoUrl = user.photoURL || appUser?.photoURL || "";
  console.log(photoUrl)
  const joinedDate = user.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString()
    : "Not available";
  const lastLoginDate = user.metadata?.lastSignInTime
    ? new Date(user.metadata.lastSignInTime).toLocaleString()
    : "Not available";
  const detailCards = [
    {
      title: "Personal Information",
      icon: UserRound,
      items: [
        { label: "Name", value: user.displayName || "Not available" },
        { label: "Email", value: user.email || "Not available" },
      ],
    },
    {
      title: "Account Activity",
      icon: Mail,
      items: [
        { label: "Joined", value: joinedDate },
        { label: "Last sign in", value: lastLoginDate },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50 pt-1">
      <Navbar user={user} />

      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: "easeOut" }}
        className="flex-1 w-[94%] max-w-5xl mx-auto mt-6 md:mt-10 pb-10"
      >
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="overflow-hidden rounded-3xl border border-white/80 bg-white shadow-xl shadow-rose-100/70 ring-1 ring-rose-100/70"
        >
          <div className="h-28 bg-linear-to-r from-rose-600 via-pink-400 to-amber-300 md:h-36" />

          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end mt-8">
                <motion.img
                  initial={{ opacity: 0, scale: 0.82 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.42, delay: 0.1, ease: "easeOut" }}
                  src={photoUrl}
                  referrerPolicy="no-referrer"
                  alt={user.displayName || "User profile"}
                  className="h-28 w-28 rounded-full border-4 border-white bg-white object-cover shadow-xl shadow-gray-200 sm:h-32 sm:w-32"
                />

                <div className="sm:mb-2">
                  <motion.h1
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.14 }}
                    className="text-3xl font-bold leading-tight text-gray-950 sm:text-4xl"
                  >
                    {user.displayName || "Jana Academy User"}
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.18 }}
                    className="mt-2 max-w-xl text-base leading-relaxed text-gray-600"
                  >
                    <p
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors
    ${role === "Super_Admin"
                          ? "bg-violet-50 text-violet-700 border-violet-200"
                          : role === "Admin"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${role === "Super_Admin"
                            ? "bg-violet-500"
                            : role === "Admin"
                              ? "bg-sky-500"
                              : "bg-emerald-500"
                          }`}
                      />

                      {role === "Super_Admin"
                        ? "Super Admin"
                        : role === "Admin"
                          ? "Admin"
                          : "User"}
                    </p>
                  </motion.p>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2 }}
                className="sm:mb-1"
              >
                <GoogleSignOut />
              </motion.div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {detailCards.map((card, index) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.24 + index * 0.08 }}
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-center gap-3 text-rose-600">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-rose-50">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h2 className="text-lg font-semibold">{card.title}</h2>
                    </div>

                    <dl className="mt-5 space-y-5">
                      {card.items.map((item) => (
                        <div key={item.label}>
                          <dt className="text-sm font-semibold text-gray-500">
                            {item.label}
                          </dt>
                          <dd className="mt-1 wrap-break-word text-lg font-medium text-gray-950">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.section>
      </motion.main>
      <Footer />
    </div>
  );
};

export default Profile;
