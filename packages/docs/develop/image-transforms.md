---
title: Image Transforms
description: How custom image transformations work in Pixelflare
mermaid: true
---

# Image Transforms

This doc explains how Pixelflare's image transformation system works and how to add new transform options.

## Architecture

Pixelflare supports two types of image variants:

1. **Preset variants** - Pre-defined sizes like `w800`, `thumb`, etc.
2. **Custom transforms** - On-demand transformations using URL query parameters

Both types use Cloudflare's Image Resizing API under the hood. The first request generates the variant, stores it in R2, and subsequent requests serve from cache.

## Request Flow

```mermaid
graph TD
    A[User requests image] --> B{Has query params?}
    B -->|No| C{Variant in URL path?}
    B -->|Yes| D[Parse custom params]
    C -->|No| E[Serve original]
    C -->|Yes| F[Check R2 cache]
    D --> G[Validate params]
    G -->|Invalid| H[Return 400]
    G -->|Valid| I[Check R2 cache]
    I -->|Cached| J[Serve from R2]
    I -->|Not cached| K[Check rate limit]
    K -->|Exceeded| L[Return 429]
    K -->|OK| M[Check variant count]
    M -->|>100| N[Return 400]
    M -->|OK| O[Fetch original from R2]
    O --> P[Transform via CF Image API]
    P --> Q[Cache to R2]
    Q --> J
    F -->|Cached| R[Serve from R2]
    F -->|Not cached| S[Generate via queue]
    S --> T[Transform and cache]
    T --> R
```

### Custom Transform Flow

1. Request comes in with query params (e.g. `?w=400&h=300&fit=cover`)
2. [`parseCustomTransformParams`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts) validates all parameters
3. If valid, build variant key (e.g. `w400-h300-fitcover`)
4. Check if variant exists in R2 at `{owner}/{album}/{filename}-custom-{variantKey}`
5. If cached, serve it
6. If not cached:
   - Check rate limit (10 new variants per 60s per IP)
   - Check variant count (max 100 custom variants per image)
   - Fetch original from R2
   - Transform using Cloudflare Image Resizing API
   - Cache result to R2
   - Serve transformed image

### Preset Variant Flow

1. Request comes in with variant in path (e.g. `/{owner}/{album}/{filename}/w800`)
2. Check if variant exists in R2
3. If cached, serve it
4. If not cached, enqueue generation job
5. Job fetches original and generates variant
6. Variant cached to R2 for future requests

## Available Transform Parameters

All parameters are optional. If you don't specify dimensions, the original size is used.

| Parameter | Type | Range | Description |
|-----------|------|-------|-------------|
| `w` | number | 1-9999 | Width in pixels |
| `h` | number | 1-9999 | Height in pixels |
| `fit` | select | scale-down, contain, cover, crop, pad | Resize mode |
| `q` | number | 1-100 | Quality (default 85) |
| `f` | select | auto, avif, webp, jpeg, png | Output format |
| `g` | select | auto, center, face, top, bottom, left, right | Gravity/focus point |
| `blur` | number | 1-250 | Blur radius |
| `sharpen` | number | 1-10 | Sharpen amount |
| `br` | number | 0.5-2.0 | Brightness |
| `co` | number | 0.5-2.0 | Contrast |
| `sat` | number | 0-2.0 | Saturation |
| `gam` | number | 0.5-2.0 | Gamma |
| `r` | select | 0, 90, 180, 270 | Rotation degrees |
| `flip` | select | h, v, hv | Flip direction |
| `bg` | color | 6-digit hex | Background color (without #) |
| `meta` | select | keep, copyright, none | Metadata handling |

## Preset Variants

Preset variants are defined in [`image-variants.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-variants.ts):

- `original` - Full resolution (default)
- `w128`, `w256`, `w512`, `w800`, `w1024`, `w1600`, `w2400` - Width-constrained
- `thumb` - 256x256 square thumbnail

These are pre-configured and have no rate limiting since they're generated asynchronously via queue.

## Configuration Constants

These constants control the custom transform feature and can be adjusted in [`custom-transform-params.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts):

```typescript
// Rate limiting
CUSTOM_TRANSFORM_RATE_LIMIT = 10              // Max new variants per window
CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS = 60000 // Window size (60 seconds)

// Storage limits
MAX_CUSTOM_VARIANTS_PER_IMAGE = 100            // Max custom variants per image

// Dimension limits
MAX_DIMENSION = 9999
MIN_DIMENSION = 1

// Color adjustment ranges
COLOR_FACTOR_MIN = 0.5
COLOR_FACTOR_MAX = 2.0
SATURATION_MIN = 0
SATURATION_MAX = 2.0
```

The rate limit prevents abuse by limiting how many new variants can be generated per IP. Once a variant is cached, it can be accessed unlimited times.

The 100 variant limit per image prevents unbounded storage growth. When this limit is hit, users get a 400 error suggesting they use existing variants or delete old ones.

## Adding a New Transform Option

To add a new transform parameter, you need to edit three files:

### 1. Add validation in [`custom-transform-params.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts)

Add your parameter to the interface:

```typescript
export interface CustomTransformParams {
  // ... existing params
  yourparam?: number; // or string
}
```

Add it to the param keys array:

```typescript
export const CUSTOM_PARAM_KEYS = [
  // ... existing keys
  'yourparam',
] as const;
```

Add validation logic in `parseCustomTransformParams`:

```typescript
const yourparam = searchParams.yourparam;
if (yourparam) {
  const value = parseInt(yourparam, 10);
  if (isNaN(value) || value < MIN || value > MAX) return null;
  params.yourparam = value;
  hasParams = true;
}
```

Add it to `buildCustomVariantKey` (for cache key generation):

```typescript
if (params.yourparam) parts.push(`yourparam${params.yourparam}`);
```

Add conversion to Cloudflare format in `customParamsToImageTransformOptions`:

```typescript
if (params.yourparam !== undefined) options.yourCloudflareParam = params.yourparam;
```

### 2. Add UI field in [`custom-transform-fields.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-fields.ts)

Add your field to the array:

```typescript
export const CUSTOM_TRANSFORM_FIELDS: CustomTransformField[] = [
  // ... existing fields
  {
    key: 'yourparam',
    label: 'Your Param Label',
    type: 'number', // or 'select' or 'color'
    placeholder: '1.0',
    min: 0,
    max: 100,
    step: 0.1, // optional, for decimal inputs
    grid: 'half', // or 'full' for full width
  },
];
```

For select fields, add options:

```typescript
{
  key: 'yourparam',
  label: 'Your Param',
  type: 'select',
  options: [
    { value: '', label: 'Default' },
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
  ],
  grid: 'half',
}
```

### 3. Update OpenAPI schema in [`cdn.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/api/src/schemas/cdn.ts)

Add your parameter to the `CustomTransformQueryParams` schema:

```typescript
const CustomTransformQueryParams = z.object({
  // ... existing params
  yourparam: z.coerce.number().min(MIN).max(MAX).optional().openapi({
    param: { name: 'yourparam', in: 'query', description: 'Your parameter description', example: 50 },
  }),
});
```

That's it! The UI will automatically render your new field, validation will work on both client and server, and the parameter will be documented in the OpenAPI spec.

## Modifying an Existing Option

To change the range, validation, or UI for an existing parameter:

1. Update constants in [`custom-transform-params.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts)
2. Update validation logic in `parseCustomTransformParams` if needed
3. Update field definition in [`custom-transform-fields.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-fields.ts)
4. Update OpenAPI schema in [`cdn.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/api/src/schemas/cdn.ts)

The UI automatically picks up min/max/step from the field definition, so changing those values in one place updates both validation and UI constraints.

## Storage and Caching

Custom variants are stored in R2 with this key format:

```
{owner}/{album}/{filename}-custom-{variantKey}
```

The variant key is a normalized string of all parameters, e.g.:

```
w400-h300-q85-fitcover-gface
```

This ensures each unique combination of parameters gets its own cached variant. Parameters are always sorted in a consistent order regardless of URL parameter order.

Cached variants are immutable - they're served directly from R2 with `Cache-Control: public, max-age=31536000, immutable` headers.

## Error Handling

Custom transforms return specific error codes:

- **400 INVALID_PARAMS** - Invalid parameter values or variant key too long (>500 chars)
- **400 VARIANT_LIMIT_EXCEEDED** - Image already has 100 custom variants
- **429 RATE_LIMITED** - Too many new variants requested (>10 per minute)
- **404 NOT_FOUND** - Original image doesn't exist
- **403 FORBIDDEN** - Image is private and user not authenticated

## Frontend Components

The custom variant builder UI is in [`CustomVariantBuilder.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/CustomVariantBuilder.svelte).

It automatically generates form fields from `CUSTOM_TRANSFORM_FIELDS`, handles validation with min/max clamping, and provides:

- Color picker for background color
- Test button to preview variant in popup
- Clear button to reset all params
- Save button to save custom variant combinations
- Responsive grid layout (2 cols on desktop, 1 col on mobile)

Parameters are validated on input and clamped to valid ranges on blur.

## Saved Custom Variants

Users can save their custom transform parameter combinations for quick reuse across different images.

### How It Works

1. Users build a custom variant using the [`CustomVariantBuilder`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/CustomVariantBuilder.svelte)
2. Click "Save Variant" to open the save modal
3. Enter a name (1-50 chars, alphanumeric with spaces/hyphens/underscores)
4. The variant is saved to their user settings (max 20 per user)
5. Saved variants appear at the top of the Image Size dropdown with a ⭐ prefix
6. Clicking a saved variant loads its parameters into the custom builder

### Storage

Saved variants are stored in the `user_settings` table in the `saved_custom_variants` column as JSON:

```typescript
interface SavedCustomVariant {
  id: string;                    // Unique ID (variant_xxxxxxxxxxxx)
  name: string;                  // User-defined name
  params: CustomTransformParams; // Transform parameters
  created_at: string;            // ISO timestamp
  updated_at: string;            // ISO timestamp
}
```

### API Endpoints

**Save a variant:**
```http
PATCH /v1/settings
{
  "saved_custom_variant": {
    "name": "Blog Thumbnail",
    "params": { "w": 400, "h": 300, "fit": "cover", "q": 85 }
  }
}
```

**Delete a variant:**
```http
PATCH /v1/settings
{
  "delete_variant_id": "variant_abc123"
}
```

**Update variant name:**
```http
PATCH /v1/settings
{
  "update_variant": {
    "id": "variant_abc123",
    "name": "New Name"
  }
}
```

### Validation Rules

- **Max variants**: 20 per user (enforced server-side)
- **Name length**: 1-50 characters
- **Name format**: `/^[a-zA-Z0-9\s\-_]+$/` (alphanumeric, spaces, hyphens, underscores)
- **Name uniqueness**: Case-insensitive duplicate check
- **Parameters**: Must have at least one transform parameter

### Management UI

Users can manage their saved variants at `/app/settings/appearance` in the "Saved Custom Variants" section:

- View all saved variants with parameter preview
- Edit variant names inline
- Delete variants
- See count (X of 20)

The UI is implemented in [`SavedVariantsSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SavedVariantsSettings.svelte).
