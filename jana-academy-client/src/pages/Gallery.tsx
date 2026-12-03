import { useEffect, useState } from "react";
import { Plus, X, Image as ImageIcon, Calendar, UserRound, Edit2, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import AskSignIn from "../components/Auth/AskSignIn";
import { useAuth } from "../Auth/AuthProvider";
import { auth } from "../Auth/auth";
import { compressImage } from "../utils/imageCompressor";
import { useUI } from "../context/UIContext";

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
  const { user, role, loading } = useAuth();
  const { addToast, confirm } = useUI();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const API_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
    if (imageFile) {
      const objectUrl = URL.createObjectURL(imageFile);
      setPreviewUrl(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    } else {
      setPreviewUrl(imageUrlInput);
      return undefined;
    }
  }, [imageFile, imageUrlInput]);

  const isAdmin = role === "Admin" || role === "Super_Admin";

  const fetchGallery = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/gallery`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      setItems(await res.json());
      setStatus("ready");
    } catch (err) {
      console.error("Failed to load gallery:", err);
      // A failed refresh keeps the photos already on screen.
      setStatus((current) => (current === "ready" ? current : "error"));
    }
  };

  const retryGallery = () => {
    setStatus("loading");
    fetchGallery();
  };

  // Firebase restores the session after the first render, so wait for it
  // instead of reading auth.currentUser once on mount.
  useEffect(() => {
    if (!loading && user) {
      fetchGallery();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user, API_URL]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setImageUrlInput(""); // Clear the URL input when a file is selected
    }
  };

  const handleEditClick = (item: GalleryItem) => {
    setBio(item.bio);
    setImageUrlInput(item.imageUrl);
    setImageFile(null);
    setPreviewUrl(item.imageUrl);
    setEditingItemId(item._id);
    setIsModalOpen(true);
  };

  const handleDeleteClick = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete Gallery Photo?",
      message: "Are you sure you want to delete this gallery photo? This cannot be undone.",
      variant: "danger",
    });
    if (!isConfirmed) {
      return;
    }
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No authenticated user");
      const token = await currentUser.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/gallery/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to delete gallery item");
      }

      await fetchGallery();
      addToast("Gallery item deleted successfully.", "success");
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to delete gallery item", "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bio) {
      addToast("Bio / Caption is required", "warning");
      return;
    }

    setIsUploading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No authenticated user");
      const token = await currentUser.getIdToken();

      let finalImageUrl = imageUrlInput;

      // Convert local file to Base64 (compress first)
      if (imageFile) {
        const compressedFile = await compressImage(imageFile);
        finalImageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(compressedFile);
        });
      }

      if (!finalImageUrl) {
        addToast("Please upload a file or provide a direct image link", "warning");
        setIsUploading(false);
        return;
      }

      const isEdit = !!editingItemId;
      const url = isEdit
        ? `${API_URL}/api/v1/gallery/${editingItemId}`
        : `${API_URL}/api/v1/gallery`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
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
        throw new Error(isEdit ? "Failed to update gallery card" : "Failed to upload gallery card");
      }

      await fetchGallery();
      setIsModalOpen(false);
      setBio("");
      setImageFile(null);
      setImageUrlInput("");
      setEditingItemId(null);
      addToast(isEdit ? "Gallery item updated successfully!" : "Gallery item uploaded successfully!", "success");
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to submit gallery card", "error");
    } finally {
      setIsUploading(false);
    }
  };

  // The gallery API needs a signed-in user.
  if (!loading && !user) {
    return <AskSignIn />;
  }

  const isLoadingGallery = loading || status === "loading";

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
              onClick={() => {
                setBio("");
                setImageFile(null);
                setImageUrlInput("");
                setIsModalOpen(true);
              }}
              className="flex flex-col items-center justify-center w-full h-full min-h-[260px] rounded-3xl border-2 border-dashed border-rose-300 bg-white hover:bg-rose-50/20 shadow-xs hover:shadow-md transition text-rose-500 gap-3 cursor-pointer p-6"
            >
              <div className="bg-rose-100 p-4 rounded-full">
                <Plus className="w-8 h-8" />
              </div>
              <span className="font-bold text-lg">Add Photo</span>
              <span className="text-[10px] text-gray-400 text-center font-medium max-w-[180px] leading-relaxed">
                Upload event captures with descriptions
              </span>
            </motion.button>
          )}

          {/* Loading placeholders */}
          {isLoadingGallery &&
            Array.from({ length: 4 }, (_, i) => (
              <div
                key={`skeleton-${i}`}
                className="w-full min-h-[260px] rounded-3xl bg-rose-50/70 border border-rose-100 animate-pulse"
              />
            ))}

          {/* Could not load */}
          {!isLoadingGallery && status === "error" && (
            <div className="col-span-full text-center py-12 bg-white border border-rose-100 rounded-3xl">
              <p className="text-gray-600 font-medium">We couldn't load the gallery.</p>
              <button
                type="button"
                onClick={retryGallery}
                className="mt-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-5 py-2.5 rounded-full transition shadow-md cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Nothing uploaded yet */}
          {!isLoadingGallery && status === "ready" && items.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500 font-medium">
              No photos yet. Check back after the next event!
            </div>
          )}

          {/* Cards list */}
          {!isLoadingGallery && items.map((item) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              whileHover={{ y: -4 }}
              className="w-full relative group/card overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-xs hover:shadow-lg transition self-start"
            >
              <img
                src={item.imageUrl}
                alt={item.bio}
                className="w-full h-auto block"
                loading="lazy"
              />

              {/* Hover Overlay containing details */}
              <div className="absolute inset-0 bg-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3.5 text-white z-10">
                {/* Admin controls and description at top inside transparent capsule */}
                <div className="flex justify-between items-start gap-3 w-full bg-black/65 backdrop-blur-xs rounded-2xl p-3 shadow-md border border-white/5">
                  <div className="flex-1">
                    <p className="text-xs font-semibold leading-relaxed line-clamp-3">
                      {item.bio}
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditClick(item);
                        }}
                        className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full shadow-md transition cursor-pointer"
                        title="Edit photo"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(item._id);
                        }}
                        className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full shadow-md transition cursor-pointer"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer Metadata at bottom inside transparent capsule */}
                <div className="flex items-center justify-between bg-black/65 backdrop-blur-xs rounded-2xl p-3 text-[10px] text-white/90 font-bold uppercase tracking-wider shadow-md border border-white/5">
                  <div className="flex items-center gap-1.5">
                    {item.uploadedBy.photoURL ? (
                      <img
                        src={item.uploadedBy.photoURL}
                        alt={item.uploadedBy.name}
                        className="w-5 h-5 rounded-full object-cover border border-white/20"
                      />
                    ) : (
                      <UserRound className="w-5 h-5 p-0.5 rounded-full bg-white/10 text-white border border-white/10" />
                    )}
                    <span className="truncate max-w-24">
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
                  {editingItemId ? "Edit Gallery Item" : "Upload Gallery Item"}
                </h2>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingItemId(null);
                  }}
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

                {/* Image Preview */}
                {previewUrl && (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700">
                      Selected Photo Preview
                    </label>
                    <div className="relative rounded-2xl border border-gray-200 shadow-inner overflow-hidden aspect-video bg-stone-950 flex items-center justify-center">
                      <img
                        src={previewUrl}
                        alt="Gallery Preview"
                        className="w-full h-full object-contain"
                      />
                      {/* Clear Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImageUrlInput("");
                        }}
                        className="absolute top-3 right-3 bg-black/60 hover:bg-black/85 text-white p-2 rounded-full transition shadow-md cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      {/* Indicator badge */}
                      <span className="absolute bottom-3 left-3 bg-black/60 text-white text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md">
                        {imageFile ? "📷 Local File" : "🔗 Remote URL"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingItemId(null);
                    }}
                    className="w-1/2 bg-gray-100 hover:bg-gray-250 text-gray-700 font-semibold py-3 rounded-2xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="w-1/2 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 rounded-2xl transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer flex items-center justify-center"
                  >
                    {isUploading ? "Uploading..." : (editingItemId ? "Update Image" : "Save Image")}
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
