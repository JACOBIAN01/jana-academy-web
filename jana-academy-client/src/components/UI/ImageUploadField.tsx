import { useEffect, useId, useMemo } from "react";
import { Image as ImageIcon, X } from "lucide-react";
import { checkImageFile, MAX_SOURCE_IMAGE_MB } from "../../utils/imageCompressor";

export type ImageChoice = { file: File | null; link: string };

const ACCENTS = {
  rose: {
    dropzone: "hover:bg-rose-50/20 focus-within:border-rose-500 focus-within:ring-1 focus-within:ring-rose-500 focus-within:outline-hidden",
    input: "focus:border-rose-500 focus:ring-1 focus:ring-rose-500",
  },
  indigo: {
    dropzone: "hover:bg-indigo-50/20 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:outline-hidden",
    input: "focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
  },
} as const;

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
  accent?: keyof typeof ACCENTS;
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
  accent = "rose",
}: Props) {
  const fieldId = useId(); // ties each label to its field
  const { file, link } = value;
  const colors = ACCENTS[accent];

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
        <label htmlFor={`${fieldId}-file`} className="block text-sm font-semibold text-gray-700">{fileLabel}</label>
        <div
          className={`flex items-center justify-center border-2 border-dashed border-field rounded-2xl p-6 transition relative ${colors.dropzone}`}
        >
          <input
            id={`${fieldId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="text-center space-y-1 text-gray-500 pointer-events-none">
            <ImageIcon className="w-8 h-8 mx-auto text-gray-500" />
            <p className="text-xs font-semibold">
              {file ? file.name : "Select or drag files here"}
            </p>
            <p className="text-xs">
              JPG, PNG or WebP up to {MAX_SOURCE_IMAGE_MB}MB (compressed automatically)
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-gray-500 font-medium">- OR -</div>

      <div className="space-y-2">
        <label htmlFor={`${fieldId}-link`} className="block text-sm font-semibold text-gray-700">{linkLabel}</label>
        <input
          id={`${fieldId}-link`}
          type="url"
          value={link}
          onChange={(e) => onChange({ file: e.target.value ? null : file, link: e.target.value })}
          placeholder={linkPlaceholder}
          className={`w-full rounded-xl border border-field px-3.5 py-2.5 text-base sm:text-sm focus:outline-hidden ${colors.input}`}
        />
      </div>

      {previewSrc && (
        <div className="space-y-2">
          <p className="block text-sm font-semibold text-gray-700">Preview</p>
          <div className="relative rounded-2xl border border-gray-200 shadow-inner overflow-hidden aspect-video bg-stone-950 flex items-center justify-center">
            <img src={previewSrc} alt="Selected image preview" className="w-full h-full object-contain" />
            {hasNewImage && (
              <button
                type="button"
                onClick={() => onChange({ file: null, link: "" })}
                className="absolute top-3 right-3 bg-black/60 hover:bg-black/85 text-white grid h-10 w-10 place-items-center rounded-full transition shadow-md cursor-pointer"
                title={currentSrc ? "Keep the current image" : "Remove image"}
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs uppercase font-bold tracking-wider px-2.5 py-1 rounded-md">
              {file ? "📷 Local File" : trimmedLink ? "🔗 Remote URL" : "Current image"}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
