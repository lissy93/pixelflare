/**
 * License Metadata Embedding
 *
 * Embeds license information into image file metadata (XMP/IPTC/EXIF).
 * Pure binary manipulation — no external dependencies required.
 * All operations are non-fatal; errors return the original buffer.
 */

import { getPresetLicenseMetadata } from '@pixflare/config';
import { logger } from '@/lib/logger';

export interface LicenseMetadataInput {
  licenseName: string;
  copyrightNotice?: string;
  usageTerms?: string;
  spdxIdentifier?: string;
  author?: string;
  attributionRequired: boolean;
  commercialUse: boolean;
  derivativesAllowed: boolean;
  shareAlike: boolean;
  webStatementUrl?: string;
}

/**
 * Resolve license metadata from preset key or custom license data
 */
export function resolveLicenseMetadata(
  presetKey: string | null,
  customData?: {
    name: string;
    spdx_identifier: string | null;
    copyright_notice: string | null;
    author: string | null;
    attribution_required: boolean;
    commercial_use: boolean;
    derivatives_allowed: boolean;
    share_alike: boolean;
  }
): LicenseMetadataInput | null {
  if (customData) {
    const usageParts: string[] = [];
    if (customData.attribution_required) usageParts.push('Attribution required.');
    if (!customData.commercial_use) usageParts.push('Non-commercial use only.');
    if (!customData.derivatives_allowed) usageParts.push('No derivative works allowed.');
    if (customData.share_alike) usageParts.push('Share-alike required.');

    return {
      licenseName: customData.name,
      copyrightNotice: customData.copyright_notice || undefined,
      author: customData.author || undefined,
      usageTerms:
        usageParts.length > 0 ? usageParts.join(' ') : `Licensed under ${customData.name}.`,
      spdxIdentifier: customData.spdx_identifier || undefined,
      attributionRequired: customData.attribution_required,
      commercialUse: customData.commercial_use,
      derivativesAllowed: customData.derivatives_allowed,
      shareAlike: customData.share_alike,
    };
  }

  if (presetKey) {
    const preset = getPresetLicenseMetadata(presetKey);
    if (preset) {
      return {
        licenseName: preset.fullName || presetKey,
        usageTerms: preset.usageTerms,
        spdxIdentifier: preset.spdxIdentifier,
        webStatementUrl: preset.webStatementUrl,
        attributionRequired: preset.attributionRequired,
        commercialUse: preset.commercialUse,
        derivativesAllowed: preset.derivativesAllowed,
        shareAlike: preset.shareAlike,
      };
    }
  }

  return null;
}

// ============================================================================
// XMP Builder
// ============================================================================

function buildXmpPacket(metadata: LicenseMetadataInput): string {
  const rights = escapeXml(metadata.copyrightNotice || metadata.licenseName);
  const usageTerms = escapeXml(metadata.usageTerms || metadata.licenseName);
  const marked =
    metadata.commercialUse === false || metadata.attributionRequired ? 'True' : 'False';

  let xmp = '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>\n';
  xmp += '<x:xmpmeta xmlns:x="adobe:ns:meta/">\n';
  xmp += '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n';
  xmp += '<rdf:Description rdf:about=""\n';
  xmp += '  xmlns:dc="http://purl.org/dc/elements/1.1/"\n';
  xmp += '  xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"\n';
  xmp += '  xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/">\n';

  // dc:rights — copyright/license notice (standard XMP rights field)
  xmp += `  <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${rights}</rdf:li></rdf:Alt></dc:rights>\n`;

  // dc:creator — author/creator (maps to IPTC Creator, EXIF Artist)
  if (metadata.author) {
    xmp += `  <dc:creator><rdf:Seq><rdf:li>${escapeXml(metadata.author)}</rdf:li></rdf:Seq></dc:creator>\n`;
  }

  // photoshop:Credit — credit line (maps to IPTC Credit)
  if (metadata.author) {
    xmp += `  <photoshop:Credit>${escapeXml(metadata.author)}</photoshop:Credit>\n`;
  }

  // xmpRights:UsageTerms — license usage terms
  xmp += `  <xmpRights:UsageTerms><rdf:Alt><rdf:li xml:lang="x-default">${usageTerms}</rdf:li></rdf:Alt></xmpRights:UsageTerms>\n`;

  // xmpRights:Marked — True if copyrighted (attribution/restrictions apply)
  xmp += `  <xmpRights:Marked>${marked}</xmpRights:Marked>\n`;

  // xmpRights:WebStatement — URL to license deed
  if (metadata.webStatementUrl) {
    xmp += `  <xmpRights:WebStatement>${escapeXml(metadata.webStatementUrl)}</xmpRights:WebStatement>\n`;
  }

  xmp += '</rdf:Description>\n';
  xmp += '</rdf:RDF>\n';
  xmp += '</x:xmpmeta>\n';

  // Pad to allow in-place editing by other software
  const padding = ' '.repeat(Math.max(0, 2048 - xmp.length - 20));
  xmp += padding + '\n';
  xmp += '<?xpacket end="w"?>';

  return xmp;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ============================================================================
// JPEG Embedding
// ============================================================================

function embedJpegLicense(imageBuffer: ArrayBuffer, metadata: LicenseMetadataInput): ArrayBuffer {
  const bytes = new Uint8Array(imageBuffer);

  // Validate JPEG (starts with FF D8)
  if (bytes.length < 2 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return imageBuffer;
  }

  const xmpPacket = buildXmpPacket(metadata);
  const xmpBytes = new TextEncoder().encode(xmpPacket);

  // Build APP1 XMP segment: FF E1 + length (2 bytes) + namespace + XMP data
  const namespace = 'http://ns.adobe.com/xap/1.0/\0';
  const namespaceBytes = new TextEncoder().encode(namespace);
  const segmentDataLength = 2 + namespaceBytes.length + xmpBytes.length;

  // APP1 segment length is stored as 2 bytes (max 65535)
  if (segmentDataLength > 65535) {
    return imageBuffer;
  }

  // Build IPTC segment with copyright
  const iptcSegment = buildIptcSegment(metadata);

  // Calculate total output size
  const totalSize =
    2 + // SOI
    2 +
    segmentDataLength + // APP1 XMP segment
    (iptcSegment ? 2 + iptcSegment.length : 0) + // APP13 IPTC segment
    (bytes.length - 2); // Rest of original file

  const result = new Uint8Array(totalSize);
  let offset = 0;

  // Copy SOI (FF D8)
  result[offset++] = 0xff;
  result[offset++] = 0xd8;

  // Write APP1 XMP segment
  result[offset++] = 0xff;
  result[offset++] = 0xe1;
  result[offset++] = (segmentDataLength >> 8) & 0xff;
  result[offset++] = segmentDataLength & 0xff;
  result.set(namespaceBytes, offset);
  offset += namespaceBytes.length;
  result.set(xmpBytes, offset);
  offset += xmpBytes.length;

  // Write IPTC segment if we have one
  if (iptcSegment) {
    result[offset++] = 0xff;
    result[offset++] = 0xed;
    result.set(iptcSegment, offset);
    offset += iptcSegment.length;
  }

  // Copy rest of original file (everything after SOI)
  result.set(bytes.subarray(2), offset);

  return result.buffer;
}

/**
 * Build a single IPTC record: 0x1C + record(1) + dataset(1) + length(2) + data
 */
function buildIptcRecord(dataset: number, text: string): Uint8Array | null {
  const textBytes = new TextEncoder().encode(text);
  if (textBytes.length > 32765) return null; // IPTC field size limit
  const record = new Uint8Array(5 + textBytes.length);
  record[0] = 0x1c; // Tag marker
  record[1] = 0x02; // Record 2 (Application Record)
  record[2] = dataset;
  record[3] = (textBytes.length >> 8) & 0xff;
  record[4] = textBytes.length & 0xff;
  record.set(textBytes, 5);
  return record;
}

function buildIptcSegment(metadata: LicenseMetadataInput): Uint8Array | null {
  // Build individual IPTC records
  const records: Uint8Array[] = [];

  // Dataset 80 (0x50) — By-line / Creator / Author
  if (metadata.author) {
    const rec = buildIptcRecord(0x50, metadata.author);
    if (rec) records.push(rec);
  }

  // Dataset 116 (0x74) — Copyright Notice
  const copyright = metadata.copyrightNotice || metadata.licenseName;
  if (copyright) {
    const rec = buildIptcRecord(0x74, copyright);
    if (rec) records.push(rec);
  }

  if (records.length === 0) return null;

  // Calculate total IPTC data size
  let iptcDataSize = 0;
  for (const rec of records) iptcDataSize += rec.length;

  // Photoshop 3.0 header + 8BIM resource
  const header = new TextEncoder().encode('Photoshop 3.0\0');
  const bimMarker = new Uint8Array([0x38, 0x42, 0x49, 0x4d]); // "8BIM"
  const resourceId = new Uint8Array([0x04, 0x04]); // IPTC-NAA record
  const pascalString = new Uint8Array([0x00, 0x00]); // Empty pascal string + padding

  const dataSizeBytes = new Uint8Array(4);
  dataSizeBytes[0] = (iptcDataSize >> 24) & 0xff;
  dataSizeBytes[1] = (iptcDataSize >> 16) & 0xff;
  dataSizeBytes[2] = (iptcDataSize >> 8) & 0xff;
  dataSizeBytes[3] = iptcDataSize & 0xff;

  // Assemble: header + 8BIM + resourceId + pascalString + dataSizeBytes + all records
  const totalLength =
    header.length +
    bimMarker.length +
    resourceId.length +
    pascalString.length +
    dataSizeBytes.length +
    iptcDataSize;

  // Segment length (2 bytes, includes itself)
  const segmentLength = 2 + totalLength;
  const segment = new Uint8Array(2 + totalLength);
  segment[0] = (segmentLength >> 8) & 0xff;
  segment[1] = segmentLength & 0xff;

  let pos = 2;
  segment.set(header, pos);
  pos += header.length;
  segment.set(bimMarker, pos);
  pos += bimMarker.length;
  segment.set(resourceId, pos);
  pos += resourceId.length;
  segment.set(pascalString, pos);
  pos += pascalString.length;
  segment.set(dataSizeBytes, pos);
  pos += dataSizeBytes.length;
  for (const rec of records) {
    segment.set(rec, pos);
    pos += rec.length;
  }

  return segment;
}

// ============================================================================
// PNG Embedding
// ============================================================================

function embedPngLicense(imageBuffer: ArrayBuffer, metadata: LicenseMetadataInput): ArrayBuffer {
  const bytes = new Uint8Array(imageBuffer);

  // Validate PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length < 8 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return imageBuffer;
  }

  // Find IEND chunk position
  let iendPos = -1;
  let pos = 8;
  while (pos + 12 <= bytes.length) {
    // Use >>> 0 to ensure unsigned 32-bit interpretation (avoids negative lengths on malformed PNGs)
    const chunkLength =
      ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
    const chunkType = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );

    if (chunkType === 'IEND') {
      iendPos = pos;
      break;
    }

    pos += 12 + chunkLength; // 4 length + 4 type + data + 4 CRC
  }

  if (iendPos === -1) return imageBuffer;

  // Build iTXt chunk with XMP data
  const xmpPacket = buildXmpPacket(metadata);
  const keyword = 'XML:com.adobe.xmp';
  const keywordBytes = new TextEncoder().encode(keyword);
  const xmpBytes = new TextEncoder().encode(xmpPacket);

  // iTXt format: keyword + \0 + compression flag (0) + compression method (0) + language tag + \0 + translated keyword + \0 + text
  const chunkData = new Uint8Array(keywordBytes.length + 1 + 1 + 1 + 1 + 1 + xmpBytes.length);
  let offset = 0;
  chunkData.set(keywordBytes, offset);
  offset += keywordBytes.length;
  chunkData[offset++] = 0; // Null separator
  chunkData[offset++] = 0; // Compression flag (no compression)
  chunkData[offset++] = 0; // Compression method
  chunkData[offset++] = 0; // Language tag (empty)
  chunkData[offset++] = 0; // Translated keyword (empty)
  chunkData.set(xmpBytes, offset);

  // Build complete chunk: length (4) + type (4) + data + CRC (4)
  const chunkTypeBytes = new TextEncoder().encode('iTXt');
  const chunkLength = chunkData.length;
  const chunkWithType = new Uint8Array(4 + chunkData.length);
  chunkWithType.set(chunkTypeBytes, 0);
  chunkWithType.set(chunkData, 4);

  const crc = crc32(chunkWithType);

  const fullChunk = new Uint8Array(12 + chunkData.length);
  fullChunk[0] = (chunkLength >> 24) & 0xff;
  fullChunk[1] = (chunkLength >> 16) & 0xff;
  fullChunk[2] = (chunkLength >> 8) & 0xff;
  fullChunk[3] = chunkLength & 0xff;
  fullChunk.set(chunkWithType, 4);
  fullChunk[8 + chunkData.length] = (crc >> 24) & 0xff;
  fullChunk[9 + chunkData.length] = (crc >> 16) & 0xff;
  fullChunk[10 + chunkData.length] = (crc >> 8) & 0xff;
  fullChunk[11 + chunkData.length] = crc & 0xff;

  // Insert before IEND
  const result = new Uint8Array(bytes.length + fullChunk.length);
  result.set(bytes.subarray(0, iendPos), 0);
  result.set(fullChunk, iendPos);
  result.set(bytes.subarray(iendPos), iendPos + fullChunk.length);

  return result.buffer;
}

// ============================================================================
// WebP Embedding
// ============================================================================

function embedWebpLicense(imageBuffer: ArrayBuffer, metadata: LicenseMetadataInput): ArrayBuffer {
  const bytes = new Uint8Array(imageBuffer);

  // Validate RIFF/WEBP header
  if (bytes.length < 12) return imageBuffer;
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff !== 'RIFF' || webp !== 'WEBP') return imageBuffer;

  // Check format type
  const formatType = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);

  // Only handle simple VP8/VP8L or existing VP8X
  if (formatType !== 'VP8 ' && formatType !== 'VP8L' && formatType !== 'VP8X') {
    return imageBuffer;
  }

  const xmpPacket = buildXmpPacket(metadata);
  const xmpBytes = new TextEncoder().encode(xmpPacket);
  const xmpFourCC = new TextEncoder().encode('XMP ');

  // Build XMP chunk: FourCC (4) + size (4) + data + padding if odd
  const xmpChunkSize = xmpBytes.length;
  const xmpPadding = xmpChunkSize % 2 === 1 ? 1 : 0;
  const xmpChunk = new Uint8Array(8 + xmpChunkSize + xmpPadding);
  xmpChunk.set(xmpFourCC, 0);
  xmpChunk[4] = xmpChunkSize & 0xff;
  xmpChunk[5] = (xmpChunkSize >> 8) & 0xff;
  xmpChunk[6] = (xmpChunkSize >> 16) & 0xff;
  xmpChunk[7] = (xmpChunkSize >> 24) & 0xff;
  xmpChunk.set(xmpBytes, 8);

  if (formatType === 'VP8X') {
    // Already extended - append XMP chunk and update flags
    const result = new Uint8Array(bytes.length + xmpChunk.length);
    result.set(bytes);
    result.set(xmpChunk, bytes.length);

    // Update RIFF size (bytes 4-7, little-endian)
    const newRiffSize = result.length - 8;
    result[4] = newRiffSize & 0xff;
    result[5] = (newRiffSize >> 8) & 0xff;
    result[6] = (newRiffSize >> 16) & 0xff;
    result[7] = (newRiffSize >> 24) & 0xff;

    // Set XMP flag in VP8X flags (bit 2, byte 20)
    result[20] = result[20] | 0x04;

    return result.buffer;
  }

  // Simple VP8/VP8L — need to add VP8X header
  // VP8X chunk: FourCC (4) + size (4) + flags (4) + canvas width-1 (3) + canvas height-1 (3) = 18 bytes total
  // We don't know exact canvas dimensions easily; skip conversion for safety
  // This is complex to get right, so return original for simple WebP
  return imageBuffer;
}

// ============================================================================
// CRC32 (for PNG chunks)
// ============================================================================

const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xedb88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    // eslint-disable-next-line security/detect-object-injection
    table[n] = c;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    // eslint-disable-next-line security/detect-object-injection
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ============================================================================
// Main Entry Point
// ============================================================================

const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

/**
 * Embed license metadata into an image file.
 * Returns the modified buffer, or the original buffer on any error or unsupported format.
 */
export function embedLicenseMetadata(
  imageBuffer: ArrayBuffer,
  contentType: string,
  metadata: LicenseMetadataInput
): ArrayBuffer {
  const normalizedType = contentType.toLowerCase();

  if (!SUPPORTED_TYPES.has(normalizedType)) {
    logger.info('License embedding skipped: unsupported format', { contentType });
    return imageBuffer;
  }

  try {
    if (normalizedType === 'image/jpeg' || normalizedType === 'image/jpg') {
      return embedJpegLicense(imageBuffer, metadata);
    }
    if (normalizedType === 'image/png') {
      return embedPngLicense(imageBuffer, metadata);
    }
    if (normalizedType === 'image/webp') {
      return embedWebpLicense(imageBuffer, metadata);
    }
  } catch (err) {
    logger.warn('License embedding failed, returning original', {
      contentType,
      error: err instanceof Error ? err.message : String(err),
    });
  }

  return imageBuffer;
}
