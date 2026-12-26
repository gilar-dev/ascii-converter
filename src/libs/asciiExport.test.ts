import { describe, expect, it } from "vitest";
import { buildExportFileName } from "./asciiExport";

describe("asciiExport helpers", () => {
  it("builds sanitized export filenames with the target extension", () => {
    expect(buildExportFileName("portrait.png", "txt")).toBe("portrait-ascii.txt");
    expect(buildExportFileName("my.photo.webp", "png")).toBe("my.photo-ascii.png");
    expect(buildExportFileName("cool art (final).jpg", "png")).toBe(
      "cool-art-final-ascii.png"
    );
    expect(buildExportFileName(undefined, "txt")).toBe("ascii-art.txt");
    expect(buildExportFileName("   ", "png")).toBe("ascii-art.png");
  });
});
