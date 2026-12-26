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

const ACCEPT_ATTRIBUTE = ACCEPTED_IMAGE_TYPES.join(",");

export default function ImageUploader({
  image,
  isLoading,
  error,
  onImageSelect,
  onImageClear,
}: ImageUploaderProps) {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <section aria-labelledby="source-image-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2
          id="source-image-heading"
          className="text-sm font-semibold text-[var(--text-primary)]"
        >
          Source Image
        </h2>
        {image && (
          <button
            type="button"
            onClick={onImageClear}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] active:opacity-80"
          >
            Remove
          </button>
        )}
      </div>

      <div
        className={`flex min-h-44 flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border-2 border-dashed p-4 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-primary)] ${isDragging
          ? "border-[var(--color-primary)] bg-[var(--bg-muted)]"
          : "border-[var(--border-default)] bg-[var(--bg-canvas)]"
          }`}
        onDragEnter={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          setIsDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          // Ignore leave events fired when moving across child elements inside the dropzone.
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
            return;
          }
          setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          onImageSelect(event.dataTransfer.files[0]);
        }}
      >
        {image && (
          <img
            src={image.url}
            alt={`Selected source: ${image.name}`}
            width={image.width}
            height={image.height}
            draggable={false}
            className="max-h-40 w-auto max-w-full rounded-[var(--radius-sm)] object-contain"
          />
        )}

        <p role="status" className="text-sm text-[var(--text-secondary)]">
          {isLoading
            ? "Decoding image..."
            : isDragging
              ? "Drop image to load"
              : image
                ? image.name
                : "Drag a PNG, JPEG, WebP, or ICO here"}
        </p>

        {image && !isLoading && (
          <p className="font-mono text-xs text-[var(--text-secondary)]">
            {image.width}x{image.height}px · {formatFileSize(image.size)}
          </p>
        )}

        <label
          htmlFor={inputId}
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] active:opacity-90"
        >
          {image ? "Replace image" : "Choose image"}
        </label>

        <input
          id={inputId}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          disabled={isLoading}
          className="sr-only"
          onChange={(event) => {
            onImageSelect(event.target.files?.[0]);
            // Reset input value so re-selecting the same file still fires onChange.
            event.target.value = "";
          }}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--color-danger-text)]"
        >
          {error}
        </p>
      )}
    </section>
  );
}
