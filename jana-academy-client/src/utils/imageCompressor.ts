import imageCompression from "browser-image-compression";

/** Largest image the server accepts (its MAX_IMAGE_BYTES), after compression. */
export const MAX_IMAGE_MB = 4;
/** Largest file we try to compress at all. */
export const MAX_SOURCE_IMAGE_MB = 12;

const MB = 1024 * 1024;

/**
 * Compresses an image file client-side using browser-image-compression.
 * @param file The original image File object
 * @returns A Promise resolving to the compressed File object (or original file if compression fails)
 */
export async function compressImage(file: File): Promise<File> {
  // Only compress files that are images
  if (!file.type.startsWith("image/")) {
    return file;
  }

  const options = {
    maxSizeMB: 2,
    maxWidthOrHeight: 1920, // Maintain high resolution up to Full HD
    useWebWorker: true, // Run in a web worker to avoid blocking the main UI thread
  };

  try {
    const compressedFile = await imageCompression(file, options);
    // Keep the original name and attributes
    return new File([compressedFile], file.name, {
      type: compressedFile.type,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error("Image compression failed, using original file:", error);
    return file;
  }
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
  if (file.type === "image/svg+xml" || !file.type.startsWith("image/")) {
    return "Please choose a JPG, PNG, WebP or GIF image.";
  }
  if (file.size > MAX_SOURCE_IMAGE_MB * MB) {
    return `This file is over ${MAX_SOURCE_IMAGE_MB} MB. Please choose a smaller image.`;
  }
  return null;
}

/** Compresses a picked image and returns it as a data URL for upload. */
export async function imageFileToDataUrl(file: File): Promise<string> {
  const compressed = await compressImage(file);
  if (compressed.size > MAX_IMAGE_MB * MB) {
    throw new Error(
      `This image is still over ${MAX_IMAGE_MB} MB after compression. Please choose a smaller one.`
    );
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.readAsDataURL(compressed);
  });
}
