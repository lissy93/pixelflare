/**
 * Image Processing Utilities
 *
 * Functions for processing images including EXIF metadata removal
 */

/**
 * Strip EXIF metadata from JPEG images by removing EXIF segment
 *
 * JPEG structure:
 * - Starts with FF D8 (SOI - Start of Image)
 * - Contains various segments marked by FF XX
 * - EXIF data is in APP1 segment (FF E1)
 * - Ends with FF D9 (EOI - End of Image)
 *
 * This function removes APP1 (EXIF) and APP2 (ICC/FlashPix) segments while preserving image data
 *
 * @param imageBuffer - The original JPEG image buffer
 * @returns Processed image buffer without EXIF metadata
 */
export function stripJpegMetadata(imageBuffer: ArrayBuffer): ArrayBuffer {
  const bytes = new Uint8Array(imageBuffer);

  // Check if it's a valid JPEG (starts with FF D8)
  if (bytes.length < 2 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    // Not a JPEG, return original
    return imageBuffer;
  }

  const result: number[] = [];
  let i = 0;

  // Copy SOI marker (FF D8)
  result.push(bytes[i++], bytes[i++]);

  // Process markers
  while (i < bytes.length - 1) {
    // Check for marker (should be FF)
    // eslint-disable-next-line security/detect-object-injection
    if (bytes[i] !== 0xff) {
      // Invalid JPEG, return original
      return imageBuffer;
    }

    const marker = bytes[i + 1];

    // Check if this is a segment we want to remove
    // APP1 (0xE1) = EXIF, APP2 (0xE2) = ICC/FlashPix
    if (marker === 0xe1 || marker === 0xe2) {
      // Skip this segment
      // Segment length is in the next 2 bytes (big-endian)
      const segmentLength = (bytes[i + 2] << 8) | bytes[i + 3];
      i += 2 + segmentLength; // Skip marker (2 bytes) + segment data
      continue;
    }

    // For all other segments, copy them
    result.push(bytes[i++], bytes[i++]);

    // Check if this is EOI (End of Image) or other standalone markers
    if (
      marker === 0xd9 || // EOI
      marker === 0xd0 ||
      marker === 0xd1 ||
      marker === 0xd2 || // RSTn markers
      marker === 0xd3 ||
      marker === 0xd4 ||
      marker === 0xd5 ||
      marker === 0xd6 ||
      marker === 0xd7 ||
      marker === 0x01 // TEM
    ) {
      // These markers have no data, continue to next
      continue;
    }

    // For markers with data, read length and copy segment
    if (i + 1 < bytes.length) {
      // eslint-disable-next-line security/detect-object-injection
      const segmentLength = (bytes[i] << 8) | bytes[i + 1];
      // Copy the length bytes and segment data
      for (let j = 0; j < segmentLength; j++) {
        if (i + j < bytes.length) {
          result.push(bytes[i + j]);
        }
      }
      i += segmentLength;
    }

    // Break if we've reached SOS (Start of Scan) - image data follows
    if (marker === 0xda) {
      // Copy remaining bytes (compressed image data + EOI)
      while (i < bytes.length) {
        result.push(bytes[i++]);
      }
      break;
    }
  }

  return new Uint8Array(result).buffer;
}

/**
 * Check if content type is an image that supports EXIF metadata
 * SVG and GIF typically don't have EXIF data
 */
export function supportsExifMetadata(contentType: string | null): boolean {
  if (!contentType) return false;

  const typesThatSupportExif = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/tiff',
    'image/heic',
    'image/heif',
  ];

  return typesThatSupportExif.includes(contentType.toLowerCase());
}
