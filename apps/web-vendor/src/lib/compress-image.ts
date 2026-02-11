/**
 * Client-side Image Compression Utility
 * Resizes and compresses images before upload to stay under Supabase storage limits.
 */

/**
 * Compress an image file using canvas.
 * - Resizes to fit within maxWidth × maxHeight (keeping aspect ratio)
 * - Outputs JPEG at decreasing quality until under targetSizeBytes
 */
export async function compressImage(
    file: File,
    maxWidth = 1600,
    maxHeight = 1600,
    initialQuality = 0.85,
    targetSizeBytes = 4.5 * 1024 * 1024
): Promise<File> {
    return new Promise((resolve, reject) => {
        const img = new window.Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(url);

            let { width, height } = img;
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
                reject(new Error("Could not get canvas context"));
                return;
            }
            ctx.drawImage(img, 0, 0, width, height);

            let quality = initialQuality;
            const tryCompress = () => {
                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            reject(new Error("Canvas compression failed"));
                            return;
                        }
                        if (blob.size <= targetSizeBytes || quality <= 0.3) {
                            const compressedFile = new File(
                                [blob],
                                file.name.replace(/\.[^.]+$/, ".jpg"),
                                { type: "image/jpeg", lastModified: Date.now() }
                            );
                            resolve(compressedFile);
                        } else {
                            quality -= 0.1;
                            tryCompress();
                        }
                    },
                    "image/jpeg",
                    quality
                );
            };

            tryCompress();
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Failed to load image for compression"));
        };

        img.src = url;
    });
}

/**
 * Compress a file if it exceeds the threshold size.
 * Falls back to the original file if compression fails.
 */
export async function maybeCompress(file: File, thresholdBytes = 2 * 1024 * 1024): Promise<File> {
    if (!file.type.startsWith("image/") || file.size <= thresholdBytes) {
        return file;
    }
    try {
        return await compressImage(file);
    } catch (err) {
        console.error("Image compression failed, using original:", err);
        return file;
    }
}
