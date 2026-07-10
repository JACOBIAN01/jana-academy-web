import { useEffect, useState } from "react";
import { Plus, X, Image as ImageIcon, Calendar, UserRound } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../Auth/AuthProvider";
import { auth } from "../Auth/auth";

type GalleryItem = {
  _id: string;
  imageUrl: string;
  bio: string;
  uploadedBy: {
    name: string;
    photoURL?: string;
  };
  createdAt: string;
};

export default function Gallery() {
  const { user, role } = useAuth();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const API_URL = import.meta.env.VITE_API_URL;

  const isAdmin = role === "Admin" || role === "Super_Admin";

  const fetchGallery = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/gallery`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch (err) {
      console.error("Failed to load gallery:", err);
    }
  };

  useEffect(() => {
    fetchGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_URL]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bio) {
      alert("Bio / Caption is required");
      return;
    }

    setIsUploading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No authenticated user");
      const token = await currentUser.getIdToken();

      let finalImageUrl = imageUrlInput;

      // Convert local file to Base64
      if (imageFile) {
        finalImageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(imageFile);
        });
      }

      if (!finalImageUrl) {
        alert("Please upload a file or provide a direct image link");
        setIsUploading(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/v1/gallery`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageUrl: finalImageUrl,
          bio,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to upload gallery card");
      }

      await fetchGallery();
      setIsModalOpen(false);
      setBio("");
      setImageFile(null);
      setImageUrlInput("");
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Failed to upload gallery card");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl mx-auto px-4 mt-8 md:mt-12 w-full pb-10">
        {/* Page Title */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-gray-950 tracking-wide">
            Jana Academy Gallery
          </h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            Capturing the memorable events, achievements, and programs of Jana Academy
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {/* Admin Upload Card */}
          {isAdmin && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsModalOpen(true)}
              className="flex flex-col items-center justify-center min-h-[320px] rounded-3xl border-2 border-dashed border-rose-300 bg-white hover:bg-rose-50/20 shadow-xs hover:shadow-md transition text-rose-500 gap-3 cursor-pointer p-6"
            >
              <div className="bg-rose-100 p-4 rounded-full">
                <Plus className="w-8 h-8" />
              </div>
              <span className="font-bold text-lg">Add Gallery Photo</span>
              <span className="text-xs text-gray-400 text-center font-medium">
                Admin control: Upload event captures with descriptions
              </span>
            </motion.button>
          )}

          {/* Cards list */}
          {items.map((item) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              whileHover={{ y: -4 }}
              className="rounded-3xl border border-gray-200/80 bg-white overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col"
            >
              {/* Image Frame */}
              <div className="aspect-[4/3] w-full overflow-hidden bg-gray-50 border-b border-gray-100 relative">
                <img
                  src={item.imageUrl}
                  alt={item.bio}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <p className="text-gray-800 text-sm font-semibold leading-relaxed">
                  "{item.bio}"
                </p>

                {/* Footer Metadata */}
                <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-1.5">
                    {item.uploadedBy.photoURL ? (
                      <img
                        src={item.uploadedBy.photoURL}
                        alt={item.uploadedBy.name}
                        className="w-5 h-5 rounded-full object-cover border border-rose-200"
                      />
                    ) : (
                      <UserRound className="w-5 h-5 p-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100" />
                    )}
                    <span className="truncate max-w-28 text-gray-500">
                      {item.uploadedBy.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>

      {/* Upload Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-rose-100 max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900">
                  Upload Gallery Item
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                className="p-6 space-y-5 overflow-y-auto flex-1"
              >
                {/* Caption / Description */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Caption / Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Provide a one-line description of the event..."
                    className="w-full rounded-2xl border border-gray-200 p-3.5 focus:border-rose-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                  />
                </div>

                {/* File Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Upload Local Photo
                  </label>
                  <div className="flex items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-6 hover:bg-rose-50/20 transition relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center space-y-1 text-gray-500 pointer-events-none">
                      <ImageIcon className="w-8 h-8 mx-auto text-gray-400" />
                      <p className="text-xs font-semibold">
                        {imageFile ? imageFile.name : "Select or drag files here"}
                      </p>
                      <p className="text-[10px]">PNG, JPG up to 10MB</p>
                    </div>
                  </div>
                </div>

                <div className="text-center text-xs text-gray-400 font-medium">
                  - OR -
                </div>

                {/* Image URL fallback */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Direct Image URL link
                  </label>
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => {
                      setImageUrlInput(e.target.value);
                      if (e.target.value) setImageFile(null); // URL clears file
                    }}
                    placeholder="https://example.com/event-photo.jpg"
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="w-1/2 bg-gray-100 hover:bg-gray-250 text-gray-700 font-semibold py-3 rounded-2xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="w-1/2 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 rounded-2xl transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer flex items-center justify-center"
                  >
                    {isUploading ? "Uploading..." : "Save Image"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <Footer />
    </div>
  );
}
