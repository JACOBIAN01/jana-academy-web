import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, X, Calendar, UserRound, Edit2, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import AskSignIn from "../components/Auth/AskSignIn";
import ImageUploadField, { type ImageChoice } from "../components/UI/ImageUploadField";
import { useAuth } from "../Auth/AuthProvider";
import { useUI } from "../context/UIContext";
import { api, errorMessage, serverUrl } from "../utils/api";
import { imageFileToDataUrl } from "../utils/imageCompressor";

type GalleryItem = {
  _id: string;
  imagePath: string;
  bio: string;
  uploadedBy: {
    name: string;
    photoURL?: string;
  } | null;
  createdAt: string;
};

type GalleryPage = { items: GalleryItem[]; nextCursor: string | null };

const PAGE_SIZE = 24;
const NO_IMAGE: ImageChoice = { file: null, link: "" };

export default function Gallery() {
  const { user, role, loading } = useAuth();
  const { addToast, confirm } = useUI();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [image, setImage] = useState<ImageChoice>(NO_IMAGE);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  // Bumped whenever the list starts over, so older responses are dropped.
  const listGeneration = useRef(0);

  const isAdmin = role === "Admin" || role === "Super_Admin";

  const loadFirstPage = useCallback(async () => {
    const generation = ++listGeneration.current;
    try {
      const page = await api<GalleryPage>(`/gallery?limit=${PAGE_SIZE}`);
      if (generation !== listGeneration.current) return;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setStatus("ready");
    } catch (err) {
      if (generation !== listGeneration.current) return;
      console.error("Failed to load gallery:", err);
      setStatus("error");
    }
  }, []);

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    const generation = listGeneration.current;
    setIsLoadingMore(true);
    try {
      const page = await api<GalleryPage>(
        `/gallery?limit=${PAGE_SIZE}&before=${encodeURIComponent(nextCursor)}`
      );
      if (generation !== listGeneration.current) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item._id));
        return [...current, ...page.items.filter((item) => !seen.has(item._id))];
      });
      setNextCursor(page.nextCursor);
    } catch (err) {
      addToast(errorMessage(err, "Couldn't load more photos"), "error");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const retryGallery = () => {
    setStatus("loading");
    loadFirstPage();
  };

  // Firebase restores the session after the first render, so wait for it
  // instead of reading auth.currentUser once on mount.
  useEffect(() => {
    if (!loading && user) {
      loadFirstPage();
    }
  }, [loading, user, loadFirstPage]);

  const openUploader = () => {
    setBio("");
    setImage(NO_IMAGE);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (item: GalleryItem) => {
    setBio(item.bio);
    setImage(NO_IMAGE);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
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
      await api(`/gallery/${id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item._id !== id));
      addToast("Gallery item deleted successfully.", "success");
    } catch (err) {
      addToast(errorMessage(err, "Failed to delete gallery item"), "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bio.trim()) {
      addToast("Bio / Caption is required", "warning");
      return;
    }
    const link = image.link.trim();
    if (!editingItem && !image.file && !link) {
      addToast("Please upload a file or provide a direct image link", "warning");
      return;
    }

    setIsUploading(true);
    try {
      // Left out on an edit, the server keeps the current image.
      const imageUrl = image.file ? await imageFileToDataUrl(image.file) : link || undefined;

      if (editingItem) {
        const { item } = await api<{ item: GalleryItem }>(`/gallery/${editingItem._id}`, {
          method: "PUT",
          body: { bio, imageUrl },
        });
        setItems((current) => current.map((old) => (old._id === item._id ? item : old)));
        addToast("Gallery item updated successfully!", "success");
      } else {
        const { item } = await api<{ item: GalleryItem }>("/gallery", {
          method: "POST",
          body: { bio, imageUrl },
        });
        setItems((current) => [item, ...current.filter((old) => old._id !== item._id)]);
        addToast("Gallery item uploaded successfully!", "success");
      }

      closeModal();
      setBio("");
      setImage(NO_IMAGE);
    } catch (err) {
      addToast(errorMessage(err, "Failed to save gallery card"), "error");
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
              onClick={openUploader}
              className="flex flex-col items-center justify-center w-full h-full min-h-[260px] rounded-3xl border-2 border-dashed border-rose-300 bg-white hover:bg-rose-50/20 shadow-xs hover:shadow-md transition text-rose-500 gap-3 cursor-pointer p-6"
            >
              <div className="bg-rose-100 p-4 rounded-full">
                <Plus className="w-8 h-8" />
              </div>
              <span className="font-bold text-lg">Add Photo</span>
              <span className="text-xs text-gray-500 text-center font-medium max-w-[180px] leading-relaxed">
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
                src={serverUrl(item.imagePath)}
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
                        className="bg-white/10 hover:bg-white/20 text-white grid h-10 w-10 place-items-center rounded-full shadow-md transition cursor-pointer"
                        title="Edit photo"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(item._id);
                        }}
                        className="bg-white/10 hover:bg-white/20 text-white grid h-10 w-10 place-items-center rounded-full shadow-md transition cursor-pointer"
                        title="Delete photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer Metadata at bottom inside transparent capsule */}
                <div className="flex items-center justify-between bg-black/65 backdrop-blur-xs rounded-2xl p-3 text-xs text-white/90 font-bold uppercase tracking-wider shadow-md border border-white/5">
                  <div className="flex items-center gap-1.5">
                    {item.uploadedBy?.photoURL ? (
                      <img
                        src={item.uploadedBy.photoURL}
                        alt={item.uploadedBy.name}
                        className="w-5 h-5 rounded-full object-cover border border-white/20"
                      />
                    ) : (
                      <UserRound className="w-5 h-5 p-0.5 rounded-full bg-white/10 text-white border border-white/10" />
                    )}
                    <span className="truncate max-w-24">
                      {item.uploadedBy?.name ?? "Jana Academy"}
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

        {!isLoadingGallery && status === "ready" && nextCursor && (
          <div className="flex justify-center mt-10">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold px-6 py-2.5 rounded-full transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isLoadingMore ? "Loading..." : "Load more photos"}
            </button>
          </div>
        )}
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
                  {editingItem ? "Edit Gallery Item" : "Upload Gallery Item"}
                </h2>
                <button
                  onClick={closeModal}
                  aria-label="Close"
                  className="grid h-10 w-10 place-items-center text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100 transition cursor-pointer"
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
                    maxLength={1000}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Provide a one-line description of the event..."
                    className="w-full rounded-2xl border border-gray-200 p-3.5 focus:border-rose-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                  />
                </div>

                <ImageUploadField
                  value={image}
                  onChange={setImage}
                  currentSrc={editingItem ? serverUrl(editingItem.imagePath) : undefined}
                  onInvalidFile={(message) => addToast(message, "error")}
                  fileLabel="Upload Local Photo"
                  linkLabel="Direct Image URL link"
                  linkPlaceholder="https://example.com/event-photo.jpg"
                />

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-2xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="w-1/2 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 rounded-2xl transition shadow-md shadow-rose-200 disabled:bg-rose-300 disabled:shadow-none cursor-pointer flex items-center justify-center"
                  >
                    {isUploading ? "Uploading..." : (editingItem ? "Update Image" : "Save Image")}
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
