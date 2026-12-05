import imageCompression from "browser-image-compression";
import type { ImageChoice } from "../components/UI/ImageUploadField";

/** Largest image the server accepts (its MAX_IMAGE_BYTES), after compression. */
export const MAX_IMAGE_MB = 4;
/**
 * Largest file we try to shrink. Camera photos and 50 or 108 MP phone photos
 * run to 15-40 MB, and come out of compression at about 2 MB.
 */
export const MAX_SOURCE_IMAGE_MB = 50;

const MB = 1024 * 1024;
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * MB;

/** The image types the server accepts, by the file extensions they come with. */
const TYPE_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  pjpeg: "image/jpeg",
  pjp: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};
const ACCEPTED_TYPES = new Set(Object.values(TYPE_BY_EXTENSION));
/** Names some phones and apps give JPEG and PNG files. */
const TYPE_ALIASES: Record<string, string> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
};
/** What a compressed image is saved as. Browsers can't write AVIF or GIF. */
const OUTPUT_TYPE: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "image/gif": "image/png",
  "image/avif": "image/jpeg",
};

/**
 * The file's image type. Worked out from its name when the browser didn't
 * say, which happens with files from some phones, apps and drag-and-drop.
 */
function imageTypeOf(file: File): string {
  const type = file.type.toLowerCase();
  if (type && type !== "application/octet-stream") return TYPE_ALIASES[type] ?? type;
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  return TYPE_BY_EXTENSION[extension] ?? type;
}

/** Why a picked file cannot be uploaded, or null when it can. */
export function checkImageFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  ) {
    return "HEIC/HEIF photos can't be shown in web browsers. Please convert the photo to JPG or PNG.";
  }
  if (!ACCEPTED_TYPES.has(imageTypeOf(file))) {
    return "Please choose a JPG, PNG, WebP or GIF image.";
  }
  if (file.size > MAX_SOURCE_IMAGE_MB * MB) {
    return `This file is over ${MAX_SOURCE_IMAGE_MB} MB. Please choose a smaller image.`;
  }
  return null;
}

/** Shrinks an image to at most 1920 px on its longer side and about 2 MB. */
async function compressImage(file: File, type: string): Promise<File> {
  const compressed = await imageCompression(file, {
    maxSizeMB: 2,
    maxWidthOrHeight: 1920, // Maintain high resolution up to Full HD
    useWebWorker: true, // Run in a web worker to avoid blocking the main UI thread
    fileType: OUTPUT_TYPE[type] ?? "image/jpeg",
  });
  return new File([compressed], file.name, {
    type: compressed.type,
    lastModified: Date.now(),
  });
}

/** Compresses a picked image and returns it as a data URL for upload. */
export async function imageFileToDataUrl(file: File): Promise<string> {
  const type = imageTypeOf(file);
  // The server reads the type from the data URL, so it must be the real one.
  const original = type === file.type ? file : new File([file], file.name, { type, lastModified: file.lastModified });

  let upload = original;
  // A GIF small enough to send as it is keeps its animation; a canvas would flatten it.
  if (!(type === "image/gif" && original.size <= MAX_IMAGE_BYTES)) {
    try {
      upload = await compressImage(original, type);
    } catch (error) {
      console.error("Image compression failed, using the original file:", error);
      if (original.size > MAX_IMAGE_BYTES) {
        throw new Error(
          `This photo couldn't be made smaller on this device. Please choose one under ${MAX_IMAGE_MB} MB.`
        );
      }
    }
  }
  if (upload.size > MAX_IMAGE_BYTES) {
    throw new Error(
      `This image is still over ${MAX_IMAGE_MB} MB after compression. Please choose a smaller one.`
    );
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.readAsDataURL(upload);
  });
}

/** Whether the address loads as a picture in this browser within `timeoutMs`. */
export function linkShowsImage(url: string, timeoutMs = 15_000): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.src = url;
  });
}

export const NOT_AN_IMAGE_LINK =
  "That link doesn't open a picture. Google Drive and Google Photos share links open a web page instead. Download the photo and upload the file, or use the picture's own address.";

/**
 * What to send as `imageUrl` for an image field: a data URL for a picked file,
 * the link when it opens a picture, or undefined when neither was given.
 * Throws an Error with a message for the user when the image can't be used.
 */
export async function imageChoiceToUpload({ file, link }: ImageChoice): Promise<string | undefined> {
  if (file) return imageFileToDataUrl(file);
  const trimmed = link.trim();
  if (!trimmed) return undefined;
  if (!(await linkShowsImage(trimmed))) throw new Error(NOT_AN_IMAGE_LINK);
  return trimmed;
}
