import { useState, useEffect } from "react";
import { UserRound, Briefcase, Award, Edit3 } from "lucide-react";
import { useAuth } from "../Auth/AuthProvider";
import Navbar from "../components/Navbar/Navbar";
import GoogleSignOut from "../components/Auth/GoogleSignOut";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import Footer from "../components/Footer/Footer";
import { useUI } from "../context/UIContext";

// User Profile Page
const Profile = () => {
  const { user, appUser, role, loading, setAppUser } = useAuth();
  const { addToast } = useUI();

  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Form states
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [occupation, setOccupation] = useState("");
  const [education, setEducation] = useState("");

  // Sync form states with appUser, but never while the user is editing:
  // a background refresh of points must not wipe unsaved changes.
  useEffect(() => {
    if (appUser && !isEditing) {
      setPhoneNumber(appUser.phoneNumber || "");
      setBio(appUser.bio || "");
      setCity(appUser.city || "");
      setDateOfBirth(appUser.dateOfBirth || "");
      setOccupation(appUser.occupation || "");
      setEducation(appUser.education || "");
    }
  }, [appUser, isEditing]);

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
  const joinedDate = user.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString()
    : "Not available";
  const lastLoginDate = user.metadata?.lastSignInTime
    ? new Date(user.metadata.lastSignInTime).toLocaleString()
    : "Not available";

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/users/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phoneNumber,
          bio,
          city,
          dateOfBirth,
          occupation,
          education,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || "Failed to update profile");
      }

      const data = await res.json();
      setAppUser(data.user);
      setIsEditing(false);
      addToast("Profile updated successfully!", "success");
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : "";
      addToast(message || "Error updating profile. Please try again.", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50 pt-1">
      <Navbar user={user} />

      <main className="flex-1 w-[94%] max-w-4xl mx-auto mt-6 md:mt-10 pb-10">
        <form onSubmit={handleUpdateProfile} className="space-y-6 text-left">
          <section className="overflow-hidden rounded-3xl border border-white/80 bg-white shadow-xl shadow-rose-100/70 ring-1 ring-rose-100/70">
            <div className="h-28 bg-linear-to-r from-rose-600 via-pink-400 to-amber-300 md:h-36" />

            <div className="px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end mt-8">
                  <img
                    src={photoUrl}
                    referrerPolicy="no-referrer"
                    alt={user.displayName || "User profile"}
                    className="h-28 w-28 rounded-full border-4 border-white bg-white object-cover shadow-xl shadow-gray-200 sm:h-32 sm:w-32"
                  />

                  <div className="sm:mb-2">
                    <h1 className="text-3xl font-bold leading-tight text-gray-950 sm:text-4xl">
                      {user.displayName || "Jana Academy User"}
                    </h1>
                    <div className="mt-2 max-w-xl text-base leading-relaxed text-gray-650">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors
    ${role === "Super_Admin"
                          ? "bg-violet-50 text-violet-700 border-violet-200"
                          : role === "Admin"
                            ? "bg-sky-550 text-sky-700 border-sky-200"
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
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:mb-1 flex gap-2 items-center">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-150 rounded-xl transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit Profile
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (appUser) {
                            setPhoneNumber(appUser.phoneNumber || "");
                            setBio(appUser.bio || "");
                            setCity(appUser.city || "");
                            setDateOfBirth(appUser.dateOfBirth || "");
                            setOccupation(appUser.occupation || "");
                            setEducation(appUser.education || "");
                          }
                          setIsEditing(false);
                        }}
                        className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-gray-750 bg-gray-100 hover:bg-gray-150 border border-gray-200 rounded-xl transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer shadow-md shadow-rose-200 disabled:bg-rose-350 disabled:shadow-none"
                      >
                        {isUpdating ? "Saving..." : "Save Details"}
                      </button>
                    </>
                  )}
                  <GoogleSignOut />
                </div>
              </div>

              {/* Vertical Stack of Cards */}
              <div className="mt-10 flex flex-col gap-6">

                {/* Card 1: Personal Information */}
                <div className="rounded-2xl border border-gray-200/85 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-3 text-rose-650 border-b border-gray-100 pb-4 mb-5">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-rose-50 border border-rose-100/50">
                      <UserRound className="h-5 w-5" />
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">Personal Information</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Name
                      </label>
                      <input
                        type="text"
                        value={user.displayName || ""}
                        disabled
                        className="w-full rounded-xl border border-gray-250/50 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={user.email || ""}
                        disabled
                        className="w-full rounded-xl border border-gray-250/50 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        maxLength={20}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder={isEditing ? "E.g., +91 98765 43210" : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-80" 
                            : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        disabled={!isEditing}
                        className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-85" 
                            : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: Professional Profile */}
                <div className="rounded-2xl border border-gray-200/85 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-3 text-rose-655 border-b border-gray-100 pb-4 mb-5">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-rose-50 border border-rose-100/50">
                      <Briefcase className="h-5 w-5" />
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">Professional Profile</h2>
                  </div>

                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                          Occupation
                        </label>
                        <input
                          type="text"
                          value={occupation}
                          maxLength={100}
                          onChange={(e) => setOccupation(e.target.value)}
                          placeholder={isEditing ? "E.g., Student, Teacher, Engineer" : ""}
                          disabled={!isEditing}
                          className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                            !isEditing 
                              ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-80" 
                              : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                          }`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                          Education
                        </label>
                        <input
                          type="text"
                          value={education}
                          maxLength={200}
                          onChange={(e) => setEducation(e.target.value)}
                          placeholder={isEditing ? "E.g., B.Sc. in Physics, High School" : ""}
                          disabled={!isEditing}
                          className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                            !isEditing 
                              ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-80" 
                              : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Short Bio
                      </label>
                      <textarea
                        rows={3}
                        value={bio}
                        maxLength={500}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder={isEditing ? "Tell us a bit about yourself..." : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-80" 
                            : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: Account & Location */}
                <div className="rounded-2xl border border-gray-200/85 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-3 text-rose-655 border-b border-gray-100 pb-4 mb-5">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-rose-50 border border-rose-100/50">
                      <Award className="h-5 w-5" />
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">Account & Location</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Points / Contribution
                      </label>
                      <input
                        type="text"
                        value={appUser?.points !== undefined ? `${appUser.points} points` : "0 points"}
                        disabled
                        className="w-full rounded-xl border border-gray-250/50 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        City / Location
                      </label>
                      <input
                        type="text"
                        value={city}
                        maxLength={100}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={isEditing ? "E.g., Kolkata, West Bengal" : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-gray-50 border-gray-250/30 cursor-not-allowed opacity-85" 
                            : "bg-white border-rose-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Joined Academy
                      </label>
                      <input
                        type="text"
                        value={joinedDate}
                        disabled
                        className="w-full rounded-xl border border-gray-250/50 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                        Last Login
                      </label>
                      <input
                        type="text"
                        value={lastLoginDate}
                        disabled
                        className="w-full rounded-xl border border-gray-250/50 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </section>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default Profile;
