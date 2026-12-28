import { useId, useState } from "react";
import { ACCEPTED_IMAGE_TYPES } from "../hooks/useAscii";
import { formatFileSize } from "../libs/image";
import type { SourceImage } from "../types/ascii";

interface ImageUploaderProps {
  image: SourceImage | null;
  isLoading: boolean;
  error: string;
  onImageSelect: (file: File | undefined) => void;
  onImageClear: () => void;
}

interface UploaderHeaderProps {
  hasImage: boolean;
  onClear: () => void;
}

interface ImageThumbnailProps {
  image: SourceImage;
}

interface ImageDropzoneProps {
  image: SourceImage | null;
  isLoading: boolean;
  isDragging: boolean;
  statusMessage: string;
  onDragStateChange: (dragging: boolean) => void;
  onFileSelect: (file: File | undefined) => void;
}

interface UploaderErrorProps {
  message: string;
}

/**
 * Renders the Source Image section title and the conditional Remove action button.
 * @param hasImage Shows the Remove button only when an image is currently loaded.
 * @param onClear Callback invoked to clear the active source image and reset errors.
 */
function UploaderHeader({ hasImage, onClear }: UploaderHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <h2
        id="source-image-heading"
        className="text-sm font-semibold text-primary"
      >
        Source Image
      </h2>
      {hasImage && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-11 items-center rounded-sm px-2 text-xs font-medium text-secondary transition-colors hover:bg-muted hover:text-primary active:opacity-80"
        >
          Remove
        </button>
      )}
    </div>
  );
}

/**
 * Renders the bounded source image preview thumbnail with intrinsic dimensions for layout stability.
 * @param image Decoded SourceImage providing the object URL, filename, and natural pixel dimensions.
 */
function ImageThumbnail({ image }: ImageThumbnailProps) {
  return (
    // Prevent dragging the thumbnail itself from re-triggering the surrounding dropzone.
    <img
      src={image.url}
      alt={`Selected source: ${image.name}`}
      width={image.width}
      height={image.height}
      draggable={false}
      className="max-h-40 w-auto max-w-full rounded-sm object-contain"
    />
  );
}

/**
 * Renders the drag-and-drop surface, preview thumbnail, status readout, and keyboard-accessible file picker.
 * @param image Active decoded SourceImage, or null when empty.
 * @param isLoading True while decoding a file; disables file selection and ignores new drops.
 * @param isDragging Highlights the dropzone border and surface while dragging a file over it.
 * @param statusMessage Contextual prompt, filename, or decoding status announced via role="status".
 * @param onDragStateChange Updates the parent drag highlight state on drag enter, leave, or drop.
 * @param onFileSelect Callback invoked with the selected or dropped File (or undefined when cancelled).
 */
function ImageDropzone({
  image,
  isLoading,
  isDragging,
  statusMessage,
  onDragStateChange,
  onFileSelect,
}: ImageDropzoneProps) {
  const inputId = useId();

  return (
    <div
      className={`container-drag-area ${isDragging ? "border-primary bg-muted" : "border-default bg-canvas"}`}
      // Accept file drags only while idle; preventDefault in onDragOver is required for onDrop to fire.
      onDragEnter={(event) => {
        if (isLoading || !event.dataTransfer.types.includes("Files")) return;
        onDragStateChange(true);
      }}
      onDragOver={(event) => {
        if (isLoading) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        // Ignore leave events fired when moving across child elements inside the dropzone.
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return;
        }
        onDragStateChange(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDragStateChange(false);
        if (isLoading) return;
        onFileSelect(event.dataTransfer.files[0]);
      }}
    >
      {image && <ImageThumbnail image={image} />}

      <p role="status" className="max-w-full break-all text-sm text-secondary">
        {statusMessage}
      </p>

      {image && !isLoading && (
        <p className="font-mono text-xs text-secondary">
          {image.width}x{image.height}px · {formatFileSize(image.size)}
        </p>
      )}

      <label
        htmlFor={inputId}
        className={`image-selection ${isLoading ? "pointer-events-none cursor-not-allowed opacity-50" : ""}`}
      >
        {image ? "Replace image" : "Choose image"}
      </label>

      {/* Native file input stays focusable for keyboard users; .container-drag-area shows its focus-within ring. */}
      <input
        id={inputId}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        disabled={isLoading}
        className="sr-only"
        onChange={(event) => {
          onFileSelect(event.target.files?.[0]);
          // Reset input value so re-selecting the same file still fires onChange.
          event.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * Displays validation or image decode errors beneath the dropzone as an accessible alert.
 * @param message Human-readable error explanation from loadSourceImage or useImageSource.
 */
function UploaderError({ message }: UploaderErrorProps) {
  return (
    <p
      role="alert"
      className="rounded-md border border-danger bg-canvas px-3 py-2 text-sm text-danger-text"
    >
      {message}
    </p>
  );
}

/**
 * Handles raster image selection via file picker or drag-and-drop and shows the active preview, metadata, and validation errors.
 * @param image Currently decoded source image, or null when empty.
 * @param isLoading True while a newly chosen file is being decoded; disables file selection and drops.
 * @param error Validation or decode error message to display below the dropzone.
 * @param onImageSelect Invoked with the chosen or dropped File (or undefined when cancelled).
 * @param onImageClear Clears the active image and resets any pending decode or error state.
 */
export default function ImageUploader({
  image,
  isLoading,
  error,
  onImageSelect,
  onImageClear,
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);

  const getStatusMessage = (): string => {
    if (isLoading) return "Decoding image...";
    if (isDragging) return "Drop image to load";
    if (image) return image.name;
    return "Drag a JPEG, PNG, ICO, or WebP image here";
  };

  return (
    <section aria-labelledby="source-image-heading" className="space-y-3">
      <UploaderHeader hasImage={image !== null} onClear={onImageClear} />
      <ImageDropzone
        image={image}
        isLoading={isLoading}
        isDragging={isDragging}
        statusMessage={getStatusMessage()}
        onDragStateChange={setIsDragging}
        onFileSelect={onImageSelect}
      />
      {error && <UploaderError message={error} />}
    </section>
  );
}
