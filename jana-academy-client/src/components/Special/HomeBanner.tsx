import { useEffect, useId, useState } from "react";
import { Edit2, X } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { useUI } from "../../context/UIContext";
import { api, errorMessage, serverUrl } from "../../utils/api";
import { imageFileToDataUrl } from "../../utils/imageCompressor";
import ImageUploadField, { type ImageChoice } from "../UI/ImageUploadField";
import { useDialog } from "../UI/useDialog";

type Banner = {
  _id: string;
  text: string;
  imagePath: string;
  updatedBy?: { name: string } | null;
} | null;

// Full class names, so Tailwind can find them.
const BANNERS = {
  special: {
    path: "/special",
    tag: "Today's Special",
    accent: "rose",
    defaultText:
      "Welcome to Jana Academy! Inspiring minds, nurturing creativity, and celebrating culture since 2019.",
    defaultImage:
      "https://images.unsplash.com/photo-1667669325817-b387fd46700c?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    textLabel: "Description / Event Text",
    textPlaceholder:
      "E.g., Celebrating the 163rd Birth Anniversary of Rabindranath Tagore. Academic workshops are ongoing in full swing...",
    linkPlaceholder: "https://example.com/special-banner.jpg",
    saveLabel: "Save Special",
    resetLabel: "Reset to Default Banner",
    classes: {
      card: "border-rose-100 shadow-rose-50/50",
      skeleton: "bg-rose-50/60",
      skeletonLine: "bg-rose-50/70",
      tag: "bg-rose-700/90 shadow-rose-900/30",
      editButton: "hover:bg-rose-600",
      modal: "border-rose-100",
      textarea: "focus:border-rose-500 focus:ring-1 focus:ring-rose-500",
      submit: "bg-rose-600 hover:bg-rose-700 shadow-rose-200 disabled:bg-rose-300",
    },
  },
  upcoming: {
    path: "/upcoming",
    tag: "Upcoming Event",
    accent: "indigo",
    defaultText:
      "Jana Academy's Annual Cultural Exhibition and Science Fair is coming up. Stay tuned for dates and registrations!",
    defaultImage:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=2071&auto=format&fit=crop",
    textLabel: "Event Text Description",
    textPlaceholder: "E.g., Announcing the annual cultural fest starting next month...",
    linkPlaceholder: "https://example.com/upcoming-event-banner.jpg",
    saveLabel: "Save Event",
    resetLabel: "Reset to Default Event",
    classes: {
      card: "border-indigo-100 shadow-indigo-50/50",
      skeleton: "bg-indigo-50/60",
      skeletonLine: "bg-indigo-50/70",
      tag: "bg-indigo-600/90 shadow-indigo-900/30",
      editButton: "hover:bg-indigo-600",
      modal: "border-indigo-100",
      textarea: "focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
      submit: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200 disabled:bg-indigo-300",
    },
  },
} as const;

const NO_IMAGE: ImageChoice = { file: null, link: "" };

/** A Home page banner with an image and a line of text, editable by admins. */
export default function HomeBanner({ kind }: { kind: keyof typeof BANNERS }) {
  const fieldId = useId(); // ties each label to its field
  const config = BANNERS[kind];
  const { classes } = config;
  const { role } = useAuth();
  const { addToast, confirm } = useUI();
  const [banner, setBanner] = useState<Banner>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [text, setText] = useState("");
  const [image, setImage] = useState<ImageChoice>(NO_IMAGE);
  const [isSaving, setIsSaving] = useState(false);
  const { ref: editorRef, dialogProps } = useDialog(isModalOpen, () => setIsModalOpen(false));

  const isAdmin = role === "Admin" || role === "Super_Admin";

  useEffect(() => {
    let ignore = false;
    // Public, but admins send their token to also get who last edited it.
    api<Banner>(config.path, { auth: isAdmin })
      .then((data) => {
        if (!ignore) setBanner(data);
      })
      .catch((error) => {
        // The default banner stands in when the saved one can't be loaded.
        console.error(`Failed to load ${config.tag}:`, error);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [config, isAdmin]);

  const openEditor = () => {
    setText(banner?.text ?? "");
    setImage(NO_IMAGE);
    setIsModalOpen(true);
  };

  const handleReset = async () => {
    const isConfirmed = await confirm({
      title: `Reset ${config.tag}?`,
      message: `Are you sure you want to reset the ${config.tag} banner to the default?`,
      variant: "warning",
    });
    if (!isConfirmed) return;

    setIsSaving(true);
    try {
      await api(config.path, { method: "DELETE" });
      setBanner(null);
      setIsModalOpen(false);
      addToast(`${config.tag} reset successfully!`, "success");
    } catch (error) {
      addToast(errorMessage(error, `Failed to reset ${config.tag}`), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      addToast("Text description is required", "warning");
      return;
    }
    const link = image.link.trim();
    if (!banner && !image.file && !link) {
      addToast("Please upload an image or provide an image link", "warning");
      return;
    }

    setIsSaving(true);
    try {
      // Left out, the server keeps the current image.
      const imageUrl = image.file ? await imageFileToDataUrl(image.file) : link || undefined;
      const data = await api<{ item: NonNullable<Banner> }>(config.path, {
        method: "POST",
        body: { text, imageUrl },
      });
      setBanner(data.item);
      setIsModalOpen(false);
      setImage(NO_IMAGE);
      addToast(`${config.tag} updated successfully!`, "success");
    } catch (error) {
      addToast(errorMessage(error, `Failed to update ${config.tag}`), "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        className={`relative overflow-hidden rounded-3xl bg-white border shadow-xl p-6 flex flex-col gap-4 animate-pulse ${classes.card}`}
      >
        <div className={`w-full aspect-video rounded-2xl ${classes.skeleton}`} />
        <div className="space-y-2 mt-2 flex flex-col items-center">
          <div className={`h-4 w-3/4 rounded-md ${classes.skeletonLine}`} />
          <div className={`h-4 w-1/2 rounded-md ${classes.skeletonLine}`} />
        </div>
      </div>
    );
  }

  const displayText = banner ? banner.text : config.defaultText;
  const displayImage = banner ? serverUrl(banner.imagePath) : config.defaultImage;

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-3xl bg-white border shadow-xl p-6 flex flex-col gap-4 group ${classes.card}`}
      >
        <div className="relative w-full rounded-2xl overflow-hidden shadow-md shrink-0 border border-gray-100">
          <img
            src={displayImage}
            alt={config.tag}
            className="w-full h-auto max-h-105 object-contain bg-gray-50 group-hover:scale-101.5 transition-transform duration-500"
          />

          <div
            className={`absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md border border-white/20 shadow-lg select-none z-10 ${classes.tag}`}
          >
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping-brief absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            {config.tag}
          </div>

          {isAdmin && (
            <button
              onClick={openEditor}
              className={`absolute top-3 right-3 bg-white/95 hover:text-white text-gray-700 grid h-10 w-10 place-items-center rounded-full border border-gray-200 transition cursor-pointer shadow-md shadow-black/5 z-10 ${classes.editButton}`}
              title={`Edit ${config.tag}`}
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="w-full text-center mt-2">
          <p className="text-gray-800 text-base md:text-lg font-semibold leading-relaxed">
            {displayText}
          </p>
          {/* The server sends who last edited it to admins only. */}
          {isAdmin && banner?.updatedBy && (
            <p className="text-xs text-gray-500 mt-2 font-medium">
              Updated by admin: {banner.updatedBy.name}
            </p>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div
            ref={editorRef}
            {...dialogProps}
            aria-labelledby={`${fieldId}-title`}
            className={`bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border max-h-[90vh] flex flex-col outline-none ${classes.modal}`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 id={`${fieldId}-title`} className="text-xl font-bold text-gray-900">Update {config.tag}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                aria-label="Close"
                className="grid h-10 w-10 place-items-center text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2">
                <label htmlFor={`${fieldId}-text`} className="block text-sm font-semibold text-gray-700">
                  {config.textLabel}
                </label>
                <textarea
                  id={`${fieldId}-text`}
                  required
                  rows={4}
                  maxLength={1000}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={config.textPlaceholder}
                  className={`w-full rounded-2xl border border-field p-3.5 focus:outline-hidden text-base sm:text-sm text-gray-800 ${classes.textarea}`}
                />
              </div>

              <ImageUploadField
                value={image}
                onChange={setImage}
                currentSrc={banner ? serverUrl(banner.imagePath) : undefined}
                onInvalidFile={(message) => addToast(message, "error")}
                fileLabel="Upload Image File"
                linkLabel="Image URL (alternative link)"
                linkPlaceholder={config.linkPlaceholder}
                accent={config.accent}
              />

              <div className="flex flex-col gap-3 pt-4">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-2xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={`w-1/2 text-white font-semibold py-3 rounded-2xl transition shadow-md disabled:shadow-none cursor-pointer flex items-center justify-center gap-2 ${classes.submit}`}
                  >
                    {isSaving ? "Saving..." : config.saveLabel}
                  </button>
                </div>
                {banner && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold py-3 rounded-2xl transition border border-amber-200 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {config.resetLabel}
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
