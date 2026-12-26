import { useEffect, useRef, useState } from "react";
import { loadSourceImage } from "../libs/image";
import type { SourceImage } from "../types/ascii";

export default function useImageSource() {
  const [image, setImage] = useState<SourceImage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      // Revoke the object URL to free up memory
      if (image) URL.revokeObjectURL(image.url);
    };
  }, [image]);

  useEffect(() => {
    const requestCounter = requestIdRef;
    return () => {
      //Increment the request counter to prevent race conditions
      requestCounter.current++;
    };
  }, []);

  const selectImage = async (file: File | undefined) => {
    if (!file) return;

    // Monotonic ID prevents a slower decode from overwriting a newer selection or clear
    const requestId = ++requestIdRef.current;
    setError("");
    setIsLoading(true);

    try {
      const loaded = await loadSourceImage(file);
      if (requestId !== requestIdRef.current) {
        URL.revokeObjectURL(loaded.url);
        return;
      }
      setImage(loaded);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(
        err instanceof Error
          ? err.message
          : "Could not read this image. Choose another file."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  const clearImage = () => {
    requestIdRef.current++;
    setImage(null);
    setError("");
    setIsLoading(false);
  };

  return {
    image,
    isLoading,
    error,
    selectImage,
    clearImage,
  };
}
