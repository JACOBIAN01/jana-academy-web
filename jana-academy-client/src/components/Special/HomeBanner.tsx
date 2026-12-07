import { useEffect, useId, useState } from "react";
import { Edit2, X } from "lucide-react";
import { useAuth } from "../../Auth/AuthProvider";
import { useUI } from "../../context/UIContext";
import { api, errorMessage, serverUrl } from "../../utils/api";
import { takeEarlyRequest } from "../../utils/homeEarlyLoad";
import { imageChoiceToUpload } from "../../utils/imageCompressor";
import ImageUploadField, { type ImageChoice } from "../UI/ImageUploadField";
import { useDialog } from "../UI/useDialog";
import Paar from "../UI/Paar";

type Banner = {
  _id: string;
  text: string;
  imagePath: string;
  /** The last day visitors see it (end of that day, India time); null: until changed. */
  showUntil?: string | null;
  updatedAt?: string;
  updatedBy?: { name: string } | null;
} | null;

// The academy's days: a banner's last day ends at midnight India time.
const TIME_ZONE = "Asia/Kolkata";

/** "YYYY-MM-DD" in India, as a date field holds it. */
const toDateField = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });

const BANNERS = {
  special: {
    path: "/special",
    tag: "Today's Special",
    defaultText:
      "Welcome to Jana Academy! Inspiring minds, nurturing creativity, and celebrating culture since 2019.",
    defaultImage:
      "https://images.unsplash.com/photo-1667669325817-b387fd46700c?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    textLabel: "Description / Event Text",
    dateLabel: "Show until",
    dateHint: "The last day visitors see this banner. After it, Home shows the default banner. Leave empty to show it until you change it.",
    textPlaceholder:
      "E.g., Celebrating the 163rd Birth Anniversary of Rabindranath Tagore. Academic workshops are ongoing in full swing...",
    linkPlaceholder: "https://example.com/special-banner.jpg",
    saveLabel: "Save Special",
    resetLabel: "Reset to Default Banner",
    // Today's Special in sindoor; what's coming next in zari gold.
    titleColor: "text-laal-700",
  },
  upcoming: {
    path: "/upcoming",
    tag: "Upcoming Event",
    defaultText:
      "Jana Academy's Annual Cultural Exhibition and Science Fair is coming up. Stay tuned for dates and registrations!",
    defaultImage:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=2071&auto=format&fit=crop",
    textLabel: "Event Text Description",
    dateLabel: "Event date",
    dateHint: "Visitors see this until the end of the event's day; after it, Home shows the default banner. Leave empty to show it until you change it.",
    textPlaceholder: "E.g., Announcing the annual cultural fest starting next month...",
    linkPlaceholder: "https://example.com/upcoming-event-banner.jpg",
    saveLabel: "Save Event",
    resetLabel: "Reset to Default Event",
    titleColor: "text-zari-700",
  },
} as const;

const NO_IMAGE: ImageChoice = { file: null, link: "" };

/** A Home page banner with an image and a line of text, editable by admins. */
export default function HomeBanner({ kind }: { kind: keyof typeof BANNERS }) {
  const fieldId = useId(); // ties each label to its field
  const config = BANNERS[kind];
  const { role } = useAuth();
  const { addToast, confirm } = useUI();
  const [banner, setBanner] = useState<Banner>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [text, setText] = useState("");
  const [showUntil, setShowUntil] = useState("");
  const [image, setImage] = useState<ImageChoice>(NO_IMAGE);
  const [isSaving, setIsSaving] = useState(false);
  // Held open while saving, so a slow save can't close a form opened since.
  const closeEditor = () => {
    if (!isSaving) setIsModalOpen(false);
  };
  const { ref: editorRef, dialogProps } = useDialog(isModalOpen, closeEditor);

  const isAdmin = role === "Admin" || role === "Super_Admin";

  useEffect(() => {
    let ignore = false;
    // Public, but admins send their token to also get who last edited it.
    // Everyone else can use the copy fetched as the site opened, if any.
    const request =
      (!isAdmin && takeEarlyRequest<Banner>(config.path)) || api<Banner>(config.path, { auth: isAdmin });
    request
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
    setShowUntil(banner?.showUntil ? toDateField(banner.showUntil) : "");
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
      const imageUrl = await imageChoiceToUpload(image);
      const data = await api<{ item: NonNullable<Banner> }>(config.path, {
        method: "POST",
        body: { text, imageUrl, showUntil: showUntil || null },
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
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white animate-pulse">
        <Paar />
        <div className="p-5 md:p-6 space-y-4">
          <div className="h-7 w-40 rounded-sm bg-stone-100" />
          <div className="w-full aspect-video rounded-sm bg-stone-100" />
          <div className="h-4 w-3/4 rounded-sm bg-stone-100" />
        </div>
      </div>
    );
  }

  const displayText = banner ? banner.text : config.defaultText;
  // Only admins get a banner whose last day is over; visitors get the default.
  const isOver = !!banner?.showUntil && new Date(banner.showUntil).getTime() < Date.now();
  const displayImage = banner ? serverUrl(banner.imagePath) : config.defaultImage;

  return (
    <>
      <section
        aria-labelledby={`${fieldId}-heading`}
        className="flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white"
      >
        <Paar />
        <div className="flex flex-1 flex-col gap-4 p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${fieldId}-heading`} className={`text-2xl md:text-3xl ${config.titleColor}`}>
              {config.tag}
            </h2>
            {isAdmin && (
              <button
                onClick={openEditor}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-sm border border-stone-300 text-stone-700 hover:border-laal-600 hover:text-laal-700 transition cursor-pointer"
                title={`Edit ${config.tag}`}
                aria-label={`Edit ${config.tag}`}
              >
                <Edit2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-sm bg-stone-50">
            <img
              src={displayImage}
              alt={config.tag}
              className="mx-auto w-full h-auto max-h-105 object-contain"
            />
          </div>

          <div>
            <p className="text-stone-800 text-base md:text-lg leading-relaxed">
              {displayText}
            </p>
            {/* Admins only: whether visitors still see it, and who last edited it. */}
            {isAdmin && banner && (
              <div className="mt-3 space-y-1 text-sm">
                {isOver ? (
                  <p className="rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
                    Visitors no longer see this banner: its last day was {longDate(banner.showUntil!)}. They see the
                    default one instead. Edit it to put up a new one.
                  </p>
                ) : (
                  <p className="text-stone-600">
                    {banner.showUntil
                      ? `Visitors see this until the end of ${longDate(banner.showUntil)}.`
                      : `No last day set, so visitors see this until you change it${
                          banner.updatedAt ? ` (up since ${longDate(banner.updatedAt)})` : ""
                        }.`}
                  </p>
                )}
                {banner.updatedBy && <p className="text-stone-600">Updated by admin: {banner.updatedBy.name}</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div
            ref={editorRef}
            {...dialogProps}
            aria-labelledby={`${fieldId}-title`}
            className="bg-white rounded-md shadow-xl w-full max-w-lg overflow-hidden border border-stone-200 max-h-[90vh] flex flex-col outline-none"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
              <h2 id={`${fieldId}-title`} className="text-2xl text-stone-900">Update {config.tag}</h2>
              <button
                type="button"
                onClick={closeEditor}
                disabled={isSaving}
                aria-label="Close"
                className="grid h-10 w-10 place-items-center text-stone-500 hover:text-stone-800 rounded-sm hover:bg-stone-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2">
                <label htmlFor={`${fieldId}-text`} className="block text-sm font-semibold text-stone-700">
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
                  className="w-full rounded-sm border border-field p-3.5 focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500 text-base sm:text-sm text-stone-800"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor={`${fieldId}-until`} className="block text-sm font-semibold text-stone-700">
                  {config.dateLabel} <span className="font-normal text-stone-600">(optional)</span>
                </label>
                <input
                  id={`${fieldId}-until`}
                  type="date"
                  value={showUntil}
                  min="2000-01-01"
                  max="2100-12-31"
                  onChange={(e) => setShowUntil(e.target.value)}
                  aria-describedby={`${fieldId}-until-hint`}
                  className="block min-h-11 rounded-sm border border-field px-3 text-base sm:text-sm text-stone-800 focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
                />
                <p id={`${fieldId}-until-hint`} className="text-sm text-stone-600">
                  {config.dateHint}
                </p>
              </div>

              <ImageUploadField
                value={image}
                onChange={setImage}
                currentSrc={banner ? serverUrl(banner.imagePath) : undefined}
                onInvalidFile={(message) => addToast(message, "error")}
                fileLabel="Upload Image File"
                linkLabel="Image URL (alternative link)"
                linkPlaceholder={config.linkPlaceholder}
              />

              <div className="flex flex-col gap-3 pt-4">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={closeEditor}
                    disabled={isSaving}
                    className="w-1/2 border border-stone-300 hover:bg-stone-50 text-stone-700 font-semibold py-3 rounded-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-1/2 bg-laal-600 hover:bg-laal-700 disabled:bg-laal-300 text-white font-semibold py-3 rounded-sm transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSaving ? "Saving..." : config.saveLabel}
                  </button>
                </div>
                {banner && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold py-3 rounded-sm transition border border-amber-200 cursor-pointer flex items-center justify-center gap-2"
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
