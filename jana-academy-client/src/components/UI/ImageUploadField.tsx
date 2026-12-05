import { useEffect, useId, useMemo, useState } from "react";
import { Image as ImageIcon, X, FileImage, Link2 } from "lucide-react";
import { checkImageFile, MAX_SOURCE_IMAGE_MB, NOT_AN_IMAGE_LINK } from "../../utils/imageCompressor";

export type ImageChoice = { file: File | null; link: string };

type Props = {
  value: ImageChoice;
  onChange: (value: ImageChoice) => void;
  /** The image already saved, shown while nothing new is picked. */
  currentSrc?: string;
  /** Called with a message when a picked file cannot be uploaded. */
  onInvalidFile: (message: string) => void;
  fileLabel: string;
  linkLabel: string;
  linkPlaceholder: string;
};

/** Pick an image file or paste a link, with a preview. */
export default function ImageUploadField({
  value,
  onChange,
  currentSrc,
  onInvalidFile,
  fileLabel,
  linkLabel,
  linkPlaceholder,
}: Props) {
  const fieldId = useId(); // ties each label to its field
  const { file, link } = value;

  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(
    () => () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    },
    [fileUrl]
  );

  const trimmedLink = link.trim();
  const previewSrc = fileUrl || trimmedLink || currentSrc || "";
  const hasNewImage = Boolean(file || trimmedLink);
  // The preview that failed to load, so the field can say why.
  const [failedSrc, setFailedSrc] = useState("");
  const previewFailed = previewSrc !== "" && failedSrc === previewSrc;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    const problem = checkImageFile(picked);
    if (problem) {
      onInvalidFile(problem);
      e.target.value = "";
      return;
    }
    onChange({ file: picked, link: "" });
  };

  return (
    <>
      <div className="space-y-2">
        <label htmlFor={`${fieldId}-file`} className="block text-sm font-semibold text-stone-700">{fileLabel}</label>
        <div
          className="flex items-center justify-center border-2 border-dashed border-field rounded-md p-6 transition relative hover:bg-laal-50 focus-within:border-laal-500 focus-within:ring-1 focus-within:ring-laal-500 focus-within:outline-hidden"
        >
          <input
            id={`${fieldId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="text-center space-y-1 text-stone-500 pointer-events-none">
            <ImageIcon className="w-8 h-8 mx-auto text-stone-500" />
            <p className="text-xs font-semibold">
              {file ? file.name : "Select or drag files here"}
            </p>
            <p className="text-xs">
              JPG, PNG, WebP or GIF up to {MAX_SOURCE_IMAGE_MB} MB (made smaller automatically)
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-stone-500 font-medium">- OR -</div>

      <div className="space-y-2">
        <label htmlFor={`${fieldId}-link`} className="block text-sm font-semibold text-stone-700">{linkLabel}</label>
        <input
          id={`${fieldId}-link`}
          type="url"
          value={link}
          onChange={(e) => onChange({ file: e.target.value ? null : file, link: e.target.value })}
          placeholder={linkPlaceholder}
          className="w-full rounded-sm border border-field px-3.5 py-2.5 text-base sm:text-sm focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500"
        />
      </div>

      {previewSrc && (
        <div className="space-y-2">
          <p className="block text-sm font-semibold text-stone-700">Preview</p>
          <div className="relative rounded-md border border-stone-200 overflow-hidden aspect-video bg-stone-950 flex items-center justify-center">
            <img
              src={previewSrc}
              alt="Selected image preview"
              className="w-full h-full object-contain"
              onLoad={() => setFailedSrc("")}
              onError={() => setFailedSrc(previewSrc)}
            />
            {hasNewImage && (
              <button
                type="button"
                onClick={() => onChange({ file: null, link: "" })}
                className="absolute top-3 right-3 bg-black/60 hover:bg-black/85 text-white grid h-10 w-10 place-items-center rounded-full transition cursor-pointer"
                title={currentSrc ? "Keep the current image" : "Remove image"}
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/70 text-white text-xs font-semibold px-2.5 py-1 rounded-sm">
              {file ? (
                <>
                  <FileImage aria-hidden="true" className="h-3.5 w-3.5" />
                  Local File
                </>
              ) : trimmedLink ? (
                <>
                  <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Remote URL
                </>
              ) : (
                "Current image"
              )}
            </span>
          </div>
          {previewFailed && (
            <p className="text-sm text-laal-700">
              {file
                ? "This browser can't open this picture. Try saving it as JPG or PNG."
                : trimmedLink
                  ? NOT_AN_IMAGE_LINK
                  : "The current image couldn't be loaded."}
            </p>
          )}
        </div>
      )}
    </>
  );
}
