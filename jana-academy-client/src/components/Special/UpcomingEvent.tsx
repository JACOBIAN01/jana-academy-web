import { useEffect, useState } from "react";
import { Edit2, Image, X } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { compressImage } from "../../utils/imageCompressor";
import { useUI } from "../../context/UIContext";

type UpcomingItem = {
  _id?: string;
  imageUrl: string;
  text: string;
  updatedBy?: {
    name: string;
  };
} | null;

export default function UpcomingEvent() {
  const { role, user } = useAuth();
  const { addToast, confirm } = useUI();
  const [upcoming, setUpcoming] = useState<UpcomingItem>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState(""); // URL input fallback or preview
  const [previewUrl, setPreviewUrl] = useState("");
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
      setPreviewUrl(imageUrl);
      return undefined;
    }
  }, [imageFile, imageUrl]);

  const isAdmin = role === "Admin" || role === "Super_Admin";
  const maxUploadSizeMB = 12;
  const maxCompressedSizeMB = 4;

  const fetchUpcoming = async () => {
    setLoading(true);
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/upcoming`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setUpcoming(data);
        if (data) {
          setText(data.text);
          setImageUrl(data.imageUrl);
        } else {
          setUpcoming(null);
        }
      } else {
        setUpcoming(null);
      }
    } catch (err) {
      console.error("Failed to load upcoming event:", err);
      setUpcoming(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUpcoming();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, API_URL]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const fileName = file.name.toLowerCase();

      if (
        file.type === "image/heic" ||
        file.type === "image/heif" ||
        fileName.endsWith(".heic") ||
        fileName.endsWith(".heif")
      ) {
        addToast("HEIC/HEIF formats are not natively supported by web browsers. Please convert your photo to JPG or PNG.", "error");
        e.target.value = "";
        setImageFile(null);
        return;
      }

      if (file.size > maxUploadSizeMB * 1024 * 1024) {
        addToast(`This file is too large (over ${maxUploadSizeMB}MB). Please select a smaller or compressed image.`, "error");
        e.target.value = "";
        setImageFile(null);
        return;
      }

      setImageFile(file);
      setImageUrl(""); // Clear URL input when file is selected
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text) {
      addToast("Event text description is required", "warning");
      return;
    }

    setIsUploading(true);
    try {
      if (!user) throw new Error("No authenticated user");
      const token = await user.getIdToken();

      let finalImageUrl = imageUrl;

      // If a local image file is selected, compress first and convert to Base64
      if (imageFile) {
        const compressedFile = await compressImage(imageFile);
        if (compressedFile.size > maxCompressedSizeMB * 1024 * 1024) {
          addToast(`This image is still too large after compression. Please choose an image under ${maxCompressedSizeMB}MB.`, "error");
          setIsUploading(false);
          return;
        }
        finalImageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(compressedFile);
        });
      }

      if (!finalImageUrl) {
        addToast("Please upload an image or provide an image link", "warning");
        setIsUploading(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/v1/upcoming`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageUrl: finalImageUrl,
          text,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to update upcoming event");
      }

      const data = await res.json();
      setUpcoming(data.item);
      setIsModalOpen(false);
      setImageFile(null);
      addToast("Upcoming event updated successfully!", "success");
    } catch (err) {
      const error = err as Error;
      console.error(error);
      addToast(error.message || "Failed to update upcoming event", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    const isConfirmed = await confirm({
      title: "Reset Upcoming Event?",
      message: "Are you sure you want to reset the Upcoming Event banner to the default welcome message?",
      variant: "warning",
    });
    if (!isConfirmed) {
      return;
    }
    setIsUploading(true);
    try {
      if (!user) throw new Error("No authenticated user");
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/upcoming`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to delete upcoming event");
      }

      setUpcoming(null);
      setText("");
      setImageUrl("");
      setImageFile(null);
      setIsModalOpen(false);
      addToast("Upcoming event reset successfully!", "success");
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to reset upcoming event banner", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const defaultText = "Jana Academy's Annual Cultural Exhibition and Science Fair is coming up. Stay tuned for dates and registrations!";
  const defaultImage = "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=2071&auto=format&fit=crop";

  const displayText = upcoming ? upcoming.text : defaultText;
  const displayImage = upcoming ? upcoming.imageUrl : defaultImage;

  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-white border border-indigo-100 shadow-xl shadow-indigo-50/50 p-6 flex flex-col gap-4 animate-pulse">
        {/* Skeleton Image */}
        <div className="w-full aspect-video rounded-2xl bg-indigo-50/60" />
        {/* Skeleton Description */}
        <div className="space-y-2 mt-2 flex flex-col items-center">
          <div className="h-4 w-3/4 bg-indigo-50/70 rounded-md" />
          <div className="h-4 w-1/2 bg-indigo-50/50 rounded-md" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Container */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-indigo-100 shadow-xl shadow-indigo-50/50 p-6 flex flex-col gap-4 group">
        {/* Image Preview Container */}
        <div className="relative w-full rounded-2xl overflow-hidden shadow-md shrink-0 border border-gray-100">
          <img
            src={displayImage}
            alt="Upcoming Event"
            className="w-full h-auto max-h-105 object-contain bg-gray-50 group-hover:scale-101.5 transition-transform duration-500"
          />

          {/* Redesigned Tag */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-wider bg-indigo-600/90 text-white backdrop-blur-md border border-white/20 shadow-lg shadow-indigo-900/30 select-none z-10">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            Upcoming Event
          </div>

          {isAdmin && (
            <button
              onClick={() => {
                setText(upcoming?.text || "");
                setImageUrl(upcoming?.imageUrl || "");
                setImageFile(null);
                setIsModalOpen(true);
              }}
              className="absolute top-3 right-3 bg-white/95 hover:bg-indigo-600 hover:text-white text-gray-700 p-2 rounded-full border border-gray-150 transition cursor-pointer shadow-md shadow-black/5 z-10"
              title="Edit Upcoming Event"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Description */}
        {displayText && (
          <div className="w-full text-center mt-2">
            <p className="text-gray-800 text-base md:text-lg font-semibold leading-relaxed">
              {displayText}
            </p>
            {upcoming && upcoming.updatedBy && (
              <p className="text-[10px] text-gray-400 mt-2 font-medium">
                Updated by admin: {upcoming.updatedBy.name}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-indigo-100 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">
                Update Upcoming Event
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleUpdate}
              className="p-6 space-y-5 overflow-y-auto flex-1"
            >
              {/* Text Description */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Event Text Description
                </label>
                <textarea
                  required
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="E.g., Announcing the annual cultural fest starting next month..."
                  className="w-full rounded-2xl border border-gray-200 p-3.5 focus:border-indigo-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                />
              </div>

              {/* Image Input */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Upload Event Image File
                </label>
                <div className="flex items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-6 hover:bg-indigo-50/20 transition relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="text-center space-y-1 text-gray-500 pointer-events-none">
                    <Image className="w-8 h-8 mx-auto text-gray-400" />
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
                  Image URL (alternative link)
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (e.target.value) setImageFile(null); // URL clears file
                  }}
                  placeholder="https://example.com/upcoming-event-banner.jpg"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Image Preview */}
              {previewUrl && (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Selected Image Preview
                  </label>
                  <div className="relative rounded-2xl border border-gray-200 shadow-inner overflow-hidden aspect-video bg-gray-50 flex items-center justify-center">
                    <img
                      src={previewUrl}
                      alt="Upcoming Event Preview"
                      className="w-full h-full object-cover"
                    />
                    {/* Clear Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImageUrl("");
                      }}
                      className="absolute top-3 right-3 bg-black/60 hover:bg-black/85 text-white p-2 rounded-full transition shadow-md cursor-pointer"
                      title="Remove image"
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

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 pt-4">
                <div className="flex gap-3">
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
                    className="w-1/2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-2xl transition shadow-md shadow-indigo-200 disabled:bg-indigo-300 disabled:shadow-none cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isUploading ? "Uploading..." : "Save Event"}
                  </button>
                </div>
                {upcoming && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isUploading}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold py-3 rounded-2xl transition border border-amber-200 cursor-pointer flex items-center justify-center gap-2"
                  >
                    Reset to Default Event
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
