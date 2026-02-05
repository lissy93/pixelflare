/**
 * Generates test images using Sharp.
 * Creates diverse images with different formats, sizes, and content.
 */

import sharp from 'sharp';

/**
 * Generates a solid color image.
 */
async function generateSolidColor(width, height, color, format) {
  const { r, g, b } = color;
  const buffer = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r, g, b },
    },
  })
    .toFormat(format)
    .toBuffer();

  return buffer;
}

/**
 * Generates a gradient image.
 */
async function generateGradient(width, height, format) {
  // Create an SVG gradient
  const svg = `
    <svg width="${width}" height="${height}">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:rgb(255,0,150);stop-opacity:1" />
          <stop offset="100%" style="stop-color:rgb(0,150,255);stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#grad)" />
    </svg>
  `;

  const buffer = await sharp(Buffer.from(svg)).resize(width, height).toFormat(format).toBuffer();

  return buffer;
}

/**
 * Generates a checkerboard pattern image.
 */
async function generateCheckerboard(width, height, format, squareSize = 32) {
  // Create checkerboard pattern
  const svg = [];
  svg.push(`<svg width="${width}" height="${height}">`);

  for (let y = 0; y < height; y += squareSize) {
    for (let x = 0; x < width; x += squareSize) {
      const isEven = (x / squareSize + y / squareSize) % 2 === 0;
      const color = isEven ? '#000000' : '#FFFFFF';
      svg.push(
        `<rect x="${x}" y="${y}" width="${squareSize}" height="${squareSize}" fill="${color}" />`
      );
    }
  }

  svg.push('</svg>');

  const buffer = await sharp(Buffer.from(svg.join('')))
    .resize(width, height)
    .toFormat(format)
    .toBuffer();

  return buffer;
}

/**
 * Generates an image with text overlay.
 */
async function generateTextImage(width, height, text, format) {
  const svg = `
    <svg width="${width}" height="${height}">
      <rect width="${width}" height="${height}" fill="#4A90E2" />
      <text x="50%" y="50%" font-family="Arial" font-size="48" fill="white" text-anchor="middle" dominant-baseline="middle">
        ${text}
      </text>
    </svg>
  `;

  const buffer = await sharp(Buffer.from(svg)).resize(width, height).toFormat(format).toBuffer();

  return buffer;
}

/**
 * Generates a grid pattern image.
 */
async function generateGrid(width, height, format, gridSize = 100) {
  const svg = [];
  svg.push(`<svg width="${width}" height="${height}">`);
  svg.push(`<rect width="${width}" height="${height}" fill="#E8E8E8" />`);

  // Vertical lines
  for (let x = 0; x <= width; x += gridSize) {
    svg.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="#333333" stroke-width="2" />`
    );
  }

  // Horizontal lines
  for (let y = 0; y <= height; y += gridSize) {
    svg.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#333333" stroke-width="2" />`);
  }

  svg.push('</svg>');

  const buffer = await sharp(Buffer.from(svg.join('')))
    .resize(width, height)
    .toFormat(format)
    .toBuffer();

  return buffer;
}

/**
 * Generates noise image.
 */
async function generateNoise(width, height, format) {
  // Create random noise pattern
  const pixels = width * height * 3;
  const noiseBuffer = Buffer.alloc(pixels);

  for (let i = 0; i < pixels; i++) {
    noiseBuffer[i] = Math.floor(Math.random() * 256);
  }

  const buffer = await sharp(noiseBuffer, {
    raw: {
      width,
      height,
      channels: 3,
    },
  })
    .toFormat(format)
    .toBuffer();

  return buffer;
}

/**
 * Generates a geometric shapes image.
 */
async function generateShapes(width, height, format) {
  const svg = `
    <svg width="${width}" height="${height}">
      <rect width="${width}" height="${height}" fill="#F5F5F5" />
      <circle cx="${width * 0.3}" cy="${height * 0.3}" r="${Math.min(width, height) * 0.15}" fill="#FF6B6B" />
      <rect x="${width * 0.5}" y="${height * 0.2}" width="${width * 0.3}" height="${height * 0.3}" fill="#4ECDC4" />
      <polygon points="${width * 0.2},${height * 0.8} ${width * 0.4},${height * 0.8} ${width * 0.3},${height * 0.6}" fill="#FFE66D" />
    </svg>
  `;

  const buffer = await sharp(Buffer.from(svg)).resize(width, height).toFormat(format).toBuffer();

  return buffer;
}

/**
 * Defines test image configurations.
 */
const imageConfigs = [
  {
    width: 1920,
    height: 1080,
    format: 'png',
    generator: 'solidColor',
    params: { color: { r: 100, g: 150, b: 200 } },
    filename: 'landscape-solid',
  },
  {
    width: 1080,
    height: 1920,
    format: 'jpeg',
    generator: 'gradient',
    params: {},
    filename: 'portrait-gradient.jpg',
  },
  {
    width: 800,
    height: 800,
    format: 'webp',
    generator: 'checkerboard',
    params: {},
    filename: 'square-pattern.webp',
  },
  {
    width: 1600,
    height: 900,
    format: 'png',
    generator: 'textImage',
    params: { text: 'E2E TEST' },
    filename: 'hd-text.png',
  },
  {
    width: 640,
    height: 480,
    format: 'jpeg',
    generator: 'noise',
    params: {},
    filename: 'small-noise.jpg',
  },
  {
    width: 1280,
    height: 720,
    format: 'png',
    generator: 'solidColor',
    params: { color: { r: 255, g: 100, b: 50 } },
    filename: 'hd-solid.png',
  },
  {
    width: 1024,
    height: 2048,
    format: 'webp',
    generator: 'shapes',
    params: {},
    filename: 'tall-shapes.webp',
  },
  {
    width: 1200,
    height: 630,
    format: 'jpeg',
    generator: 'grid',
    params: {},
    filename: 'og-grid.jpg',
  },
  {
    width: 256,
    height: 256,
    format: 'png',
    generator: 'checkerboard',
    params: { squareSize: 16 },
    filename: 'tiny-checker.png',
  },
  {
    width: 1920,
    height: 1440,
    format: 'webp',
    generator: 'textImage',
    params: { text: 'TEST' },
    filename: 'large-test.webp',
  },
];

/**
 * Generates all test images.
 * @param {number} count - Number of images to generate (1-10), defaults to all 10
 * @returns {Promise<Array>} Array of {buffer, format, width, height, filename}
 */
export async function generateTestImages(count = 10) {
  // Clamp count between 1 and 10
  const numImages = Math.max(1, Math.min(10, count));

  const generators = {
    solidColor: (w, h, f, p) => generateSolidColor(w, h, p.color, f),
    gradient: (w, h, f) => generateGradient(w, h, f),
    checkerboard: (w, h, f, p) => generateCheckerboard(w, h, f, p.squareSize),
    textImage: (w, h, f, p) => generateTextImage(w, h, p.text, f),
    grid: (w, h, f, p) => generateGrid(w, h, f, p.gridSize),
    noise: (w, h, f) => generateNoise(w, h, f),
    shapes: (w, h, f) => generateShapes(w, h, f),
  };

  const images = [];

  for (const config of imageConfigs.slice(0, numImages)) {
    const generator = generators[config.generator];
    const buffer = await generator(config.width, config.height, config.format, config.params);

    images.push({
      buffer,
      format: config.format,
      width: config.width,
      height: config.height,
      filename: config.filename,
    });
  }

  return images;
}

/**
 * Gets the expected MIME type for a format.
 */
export function getMimeType(format) {
  const mimeTypes = {
    png: 'image/png',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    avif: 'image/avif',
  };

  return mimeTypes[format.toLowerCase()] || 'application/octet-stream';
}
