===============================================================================
                Pixelflare E2E Synthetic CDN Workflow Test
===============================================================================
End-to-end automation test suite for the complete upload → serve → del lifecycle
Primary purpose of which is to ensure that every image permutation work correctly

At a high-level, it:
1. Generates a set of images (using Sharp)
2. Uses the Pixelflare API to upload these images
3. Makes requests to each image
    - In various formats, sizes, transformations and URL patterns
    - Analyses the response image to ensure it's exactly as expected
4. Uses the API to manage the images in the account's library
    - Validates the state after each operation
5. Deletes uploaded assets, and returns everything to it's initial state

-------------------------------------------------------------------------------
TESTS COVERED
-------------------------------------------------------------------------------
Phase 0: Public Endpoints (Unauthenticated)
  ✓ Authentication rejection test (401 Unauthorized)
  ✓ Basic health check (GET /status)
  ✓ Detailed status endpoint (GET /status/detailed)
  ✓ Public user profile (GET /public/users/:owner)
  ✓ Public albums list (GET /public/users/:owner/albums)
  ✓ Public images list (GET /public/users/:owner/images)

Phase 1: Setup & Initialization
  ✓ Environment variable validation
  ✓ Sharp dependency check
  ✓ User info fetch and username auto-detection
  ✓ Account settings retrieval
  ✓ Plan tier detection

Phase 2: Album Creation
  ✓ Album creation via API
  ✓ Album verification and retrieval

Phase 3: Image Upload
  ✓ Test image generation (multiple formats, sizes, dimensions)
  ✓ Image metadata creation
  ✓ R2 upload via signed URLs
  ✓ Upload completion marking
  ✓ Image verification in API

Phase 4: Image Serving
  ✓ Original image serving on all URL patterns
    - Full path: /{username}/{album}/{filename}
    - Short ID: /{username}/{image_id}
    - Custom domain (if configured)
  ✓ Preset variant serving (w128, w256, w512, w1024, etc..)
  ✓ Response header validation
  ✓ Image dimensions and format validation

Phase 5: Format Conversion
  ✓ Cross-format conversion (PNG↔WebP, JPEG↔AVIF, etc)
  ✓ Format + variant combinations
  ✓ AVIF size limit handling (1200px)
  ✓ PNG conversion restrictions (PNG source only)

Phase 6: Custom Transformations (optional, requires paid plan)
  ✓ Width/height parameters
  ✓ Fit modes (scale-down, contain, cover, crop, pad)
  ✓ Quality adjustments
  ✓ Format specification
  ✓ Combination transformations

Phase 7: Variant Management API
  ✓ List variants for image
  ✓ Request variant generation
  ✓ Delete specific variants
  ✓ Regenerate variants

Phase 8: Metadata Operations
  ✓ PATCH image metadata (alt text, tags)
  ✓ Create custom tags
  ✓ Mark/unmark images as favourite
  ✓ Filter images by tag
  ✓ Batch image retrieval

Phase 9: Analytics Verification
  ✓ Overall usage analytics
  ✓ Per-image analytics
  ✓ Batch image analytics
  ✓ Analytics propagation handling

Phase 10: Encrypted Images (optional)
  ✓ Placeholder for future encryption tests

Phase 11: AI Classification (optional)
  ✓ Placeholder for future AI analysis tests

Phase 12: Cleanup & Verification
  ✓ Soft delete all test images
  ✓ Verify soft delete (410 Gone status)
  ✓ Test image restore functionality
  ✓ Permanent deletion of images
  ✓ Album deletion
  ✓ Tag cleanup (including auto-generated tags)
  ✓ Final resource verification

-------------------------------------------------------------------------------
USAGE
-------------------------------------------------------------------------------
make e2e-setup          # Setup dependencies and create .env
                        # Then add PIXFLARE_API_TOKEN to packages/e2e/.env
make e2e                # Run the tests!

-------------------------------------------------------------------------------
PREREQUISITES
-------------------------------------------------------------------------------
- Node.js ^22.13.0 || ^24.0.0 || >=26.0.0
- PixelFlare account with API token
- Production or staging environment access

-------------------------------------------------------------------------------
TROUBLESHOOTING
-------------------------------------------------------------------------------
Q: Tests fail with "PIXFLARE_API_TOKEN is required"
A: Set the environment variable with your API token

Q: Do I need to specify PIXFLARE_USERNAME?
A: No, it's auto-detected from /api/v1/me
   You can override it with the env var if needed

Q: Tests fail during upload
A: Check your API token has upload permissions
   Verify you haven't exceeded storage quota

Q: Cleanup fails
A: Check e2e/notes/steps.txt for manual cleanup steps
   Filter images by tag: e2e-test-{timestamp}
   Manually delete test album

Q: Format conversion tests fail
A: Some formats may not be available on your plan
   Check that Sharp is installed correctly

Q: Custom transformation tests skipped
A: Custom transforms require a paid plan
   Tests will skip gracefully on free tier

-------------------------------------------------------------------------------
CONTRIBUTING
-------------------------------------------------------------------------------
To add new tests:
1. Create test module in tests/
2. Export async run(testConfig) function
3. Add to testPhases array in index.js
4. Update notes/steps.txt documentation

-------------------------------------------------------------------------------
SUPPORT
-------------------------------------------------------------------------------
For issues:
- Check notes/steps.txt for detailed test flow
- Review test logs with DEBUG=1
- Inspect context for remaining resources

-------------------------------------------------------------------------------
LICENSE
-------------------------------------------------------------------------------
See: https://github.com/Lissy93/pixelflare/blob/main/LICENSE
