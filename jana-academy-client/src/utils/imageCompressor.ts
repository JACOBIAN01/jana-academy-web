import imageCompression from "browser-image-compression";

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
    maxSizeMB: 2, // Reduce file size to under 2MB as requested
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
