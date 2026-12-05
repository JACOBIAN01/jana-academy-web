import { useEffect, useId, useState } from "react";
import { UserRound, Briefcase, Award, Edit3 } from "lucide-react";
import { useAuth } from "../Auth/AuthProvider";
import Navbar from "../components/Navbar/Navbar";
import GoogleSignOut from "../components/Auth/GoogleSignOut";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import Footer from "../components/Footer/Footer";
import { useUI } from "../context/UIContext";
import { api, errorMessage } from "../utils/api";
import UserPhoto from "../components/UI/UserPhoto";
import Paar from "../components/UI/Paar";

// Role badge on the profile header: label, badge colours, dot colour.
const ROLE_BADGES = {
  Super_Admin: { label: "Super Admin", badge: "bg-zari-50 text-zari-800 border-zari-300", dot: "bg-zari-500" },
  Admin: { label: "Admin", badge: "bg-laal-50 text-laal-700 border-laal-200", dot: "bg-laal-600" },
  Quiz_Master: { label: "Quiz Master", badge: "bg-stone-100 text-stone-800 border-stone-300", dot: "bg-stone-700" },
  User: { label: "User", badge: "bg-white text-stone-700 border-stone-300", dot: "bg-stone-400" },
} as const;

// User Profile Page
const Profile = () => {
  const fieldId = useId(); // ties each label to its field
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

  const roleBadge = ROLE_BADGES[role ?? "User"];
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
      const data = await api<{ user: NonNullable<typeof appUser> }>("/users/profile", {
        method: "PUT",
        body: { phoneNumber, bio, city, dateOfBirth, occupation, education },
      });
      setAppUser(data.user);
      setIsEditing(false);
      addToast("Profile updated successfully!", "success");
    } catch (err) {
      console.error(err);
      addToast(errorMessage(err, "Error updating profile. Please try again."), "error");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar user={user} />

      <main id="main" className="flex-1 w-[94%] max-w-4xl mx-auto mt-6 md:mt-10 pb-10">
        <form onSubmit={handleUpdateProfile} className="space-y-6 text-left">
          <section className="overflow-hidden rounded-md border border-stone-200 bg-white">
            {/* A broad red border with its fine stripes and gold thread below. */}
            <div className="h-24 bg-laal-600 md:h-32" />
            <Paar />

            <div className="px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end mt-8">
                  {/* The name is the heading beside it. */}
                  <UserPhoto
                    // The Google account photo, then the one saved with the
                    // profile, then the academy logo.
                    src={[user.photoURL, appUser?.photoURL]}
                    className="h-28 w-28 rounded-full border-4 border-white bg-white object-cover sm:h-32 sm:w-32"
                  />

                  <div className="sm:mb-2">
                    <h1 className="text-3xl leading-tight text-stone-900 sm:text-4xl">
                      {user.displayName || "Jana Academy User"}
                    </h1>
                    <div className="mt-2 max-w-xl text-base leading-relaxed text-stone-600">
                      <span
                        className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1 text-xs font-semibold transition-colors ${roleBadge.badge}`}
                      >
                        <span className={`h-2 w-2 rounded-full ${roleBadge.dot}`} />
                        {roleBadge.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:mb-1 flex gap-2 items-center">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-laal-700 bg-white hover:bg-laal-50 border border-laal-600 rounded-sm transition cursor-pointer"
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
                        className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-stone-700 border border-stone-300 hover:bg-stone-50 rounded-sm transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-laal-600 hover:bg-laal-700 text-white rounded-sm transition cursor-pointer disabled:bg-laal-300"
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
                <div className="rounded-md border border-stone-200 bg-white p-6">
                  <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3 mb-5">
                    <UserRound aria-hidden="true" className="h-5 w-5 text-laal-600" />
                    <h2 className="text-xl sm:text-2xl text-stone-900">Personal Information</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-name`} className="block text-sm font-semibold text-stone-700">
                        Name
                      </label>
                      <input
                        id={`${fieldId}-name`}
                        type="text"
                        value={user.displayName || ""}
                        disabled
                        className="w-full rounded-sm border border-stone-300/50 bg-stone-50 px-3.5 py-2 text-base sm:text-sm text-stone-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-email`} className="block text-sm font-semibold text-stone-700">
                        Email Address
                      </label>
                      <input
                        id={`${fieldId}-email`}
                        type="email"
                        value={user.email || ""}
                        disabled
                        className="w-full rounded-sm border border-stone-300/50 bg-stone-50 px-3.5 py-2 text-base sm:text-sm text-stone-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-phone`} className="block text-sm font-semibold text-stone-700">
                        Phone Number
                      </label>
                      <input
                        id={`${fieldId}-phone`}
                        autoComplete="tel"
                        type="tel"
                        value={phoneNumber}
                        maxLength={20}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder={isEditing ? "E.g., +91 98765 43210" : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-80" 
                            : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-birthday`} className="block text-sm font-semibold text-stone-700">
                        Date of Birth
                      </label>
                      <input
                        id={`${fieldId}-birthday`}
                        autoComplete="bday"
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        disabled={!isEditing}
                        className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-85" 
                            : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: Professional Profile */}
                <div className="rounded-md border border-stone-200 bg-white p-6">
                  <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3 mb-5">
                    <Briefcase aria-hidden="true" className="h-5 w-5 text-laal-600" />
                    <h2 className="text-xl sm:text-2xl text-stone-900">Professional Profile</h2>
                  </div>

                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label htmlFor={`${fieldId}-occupation`} className="block text-sm font-semibold text-stone-700">
                          Occupation
                        </label>
                        <input
                          id={`${fieldId}-occupation`}
                          autoComplete="organization-title"
                          type="text"
                          value={occupation}
                          maxLength={100}
                          onChange={(e) => setOccupation(e.target.value)}
                          placeholder={isEditing ? "E.g., Student, Teacher, Engineer" : ""}
                          disabled={!isEditing}
                          className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                            !isEditing 
                              ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-80" 
                              : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                          }`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`${fieldId}-education`} className="block text-sm font-semibold text-stone-700">
                          Education
                        </label>
                        <input
                          id={`${fieldId}-education`}
                          type="text"
                          value={education}
                          maxLength={200}
                          onChange={(e) => setEducation(e.target.value)}
                          placeholder={isEditing ? "E.g., B.Sc. in Physics, High School" : ""}
                          disabled={!isEditing}
                          className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                            !isEditing 
                              ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-80" 
                              : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-bio`} className="block text-sm font-semibold text-stone-700">
                        Short Bio
                      </label>
                      <textarea
                        id={`${fieldId}-bio`}
                        rows={3}
                        value={bio}
                        maxLength={500}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder={isEditing ? "Tell us a bit about yourself..." : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-80" 
                            : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: Account & Location */}
                <div className="rounded-md border border-stone-200 bg-white p-6">
                  <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3 mb-5">
                    <Award aria-hidden="true" className="h-5 w-5 text-laal-600" />
                    <h2 className="text-xl sm:text-2xl text-stone-900">Account & Location</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-points`} className="block text-sm font-semibold text-stone-700">
                        Points / Contribution
                      </label>
                      <input
                        id={`${fieldId}-points`}
                        type="text"
                        value={appUser?.points !== undefined ? `${appUser.points} points` : "0 points"}
                        disabled
                        className="w-full rounded-sm border border-stone-300/50 bg-stone-50 px-3.5 py-2 text-base sm:text-sm text-stone-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-city`} className="block text-sm font-semibold text-stone-700">
                        City / Location
                      </label>
                      <input
                        id={`${fieldId}-city`}
                        autoComplete="address-level2"
                        type="text"
                        value={city}
                        maxLength={100}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={isEditing ? "E.g., Kolkata, West Bengal" : ""}
                        disabled={!isEditing}
                        className={`w-full rounded-sm border px-3.5 py-2 text-base sm:text-sm text-stone-800 font-semibold transition-all ${
                          !isEditing 
                            ? "bg-stone-50 border-stone-300/30 cursor-not-allowed opacity-85" 
                            : "bg-white border-field focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-joined`} className="block text-sm font-semibold text-stone-700">
                        Joined Academy
                      </label>
                      <input
                        id={`${fieldId}-joined`}
                        type="text"
                        value={joinedDate}
                        disabled
                        className="w-full rounded-sm border border-stone-300/50 bg-stone-50 px-3.5 py-2 text-base sm:text-sm text-stone-500 font-semibold cursor-not-allowed outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${fieldId}-last-login`} className="block text-sm font-semibold text-stone-700">
                        Last Login
                      </label>
                      <input
                        id={`${fieldId}-last-login`}
                        type="text"
                        value={lastLoginDate}
                        disabled
                        className="w-full rounded-sm border border-stone-300/50 bg-stone-50 px-3.5 py-2 text-base sm:text-sm text-stone-500 font-semibold cursor-not-allowed outline-none"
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
