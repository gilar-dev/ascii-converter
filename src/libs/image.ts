import { ACCEPTED_IMAGE_TYPES } from "../hooks/useAscii";
import type { SourceImage } from "../types/ascii";

/**
 * Check if the image type is accepted.
 * @param type Mime type of the image
 * @returns True if the image type is accepted, false otherwise
 */
export function isAcceptedImageType(type: string): boolean {
  return (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(type);
}

/**
 * Format file size to readable format (B, KB, MB).
 * @param bytes File size in bytes
 * @returns Formatted file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates MIME type and decodes the image before exposing it to UI state.
 * Caller owns revoking the returned SourceImage.url once no longer needed.
 * @param file File
 * @returns Promise<SourceImage>
 */
export async function loadSourceImage(file: File): Promise<SourceImage> {
  if (!isAcceptedImageType(file.type)) {
    throw new Error("Please select a PNG, JPEG, WebP, or ICO image.");
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;

  try {
    // Try to decode image to check if the file is valid
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("Could not read this image. Choose another file.");
  }

  return {
    url,
    name: file.name,
    width: image.naturalWidth,
    height: image.naturalHeight,
    size: file.size,
    type: file.type,
    element: image,
  };
}
