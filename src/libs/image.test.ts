import { describe, expect, it } from "vitest";
import { formatFileSize, isAcceptedImageType } from "./image";

describe("image utilities", () => {
  it("accepts supported raster and icon MIME types", () => {
    expect(isAcceptedImageType("image/png")).toBe(true);
    expect(isAcceptedImageType("image/jpeg")).toBe(true);
    expect(isAcceptedImageType("image/webp")).toBe(true);
    expect(isAcceptedImageType("image/x-icon")).toBe(true);
  });

  it("rejects unsupported MIME types", () => {
    expect(isAcceptedImageType("")).toBe(false);
    expect(isAcceptedImageType("image/gif")).toBe(false);
    expect(isAcceptedImageType("image/svg+xml")).toBe(false);
    expect(isAcceptedImageType("text/plain")).toBe(false);
    expect(isAcceptedImageType("image/vnd.microsoft.icon")).toBe(false);
  });

  it("formats byte sizes cleanly", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe("1.50 MB");
  });
});