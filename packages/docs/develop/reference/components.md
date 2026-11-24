---
title: Components Inventory
description: Svelte components reference and catalog
priority: 55
---

# Components Inventory

Complete catalog of Svelte components in the frontend application.

:::info Components Overview
**309 components** across **25 categories**
:::

:::tip Auto-generated
Generated from [`frontend/src`](https://github.com/Lissy93/pixelflare/tree/main/packages/frontend/src). Run `pnpm docs:gen` to update.
:::

## Categories

### Albums

3 components

#### AlbumCard

**Path:** [`lib/components/albums/AlbumCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/albums/AlbumCard.svelte)

#### CreateAlbumModal

**Path:** [`lib/components/albums/CreateAlbumModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/albums/CreateAlbumModal.svelte)

#### EditAlbumModal

**Path:** [`lib/components/albums/EditAlbumModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/albums/EditAlbumModal.svelte)

---

### Analytics

2 components

#### StatCard

**Path:** [`lib/components/analytics/StatCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/analytics/StatCard.svelte)

#### UsageChart

**Path:** [`lib/components/analytics/UsageChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/analytics/UsageChart.svelte)

---

### Charts

17 components

#### BarChart

**Path:** [`lib/components/charts/BarChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/BarChart.svelte)

Horizontal bar chart for rankings and comparisons.

#### CalendarHeatmap

**Path:** [`lib/components/charts/CalendarHeatmap.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/CalendarHeatmap.svelte)

GitHub-style contribution calendar showing daily metrics over time.

#### CountriesCell

**Path:** [`lib/components/charts/table-cells/CountriesCell.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/table-cells/CountriesCell.svelte)

#### DonutChart

**Path:** [`lib/components/charts/DonutChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/DonutChart.svelte)

Reusable donut/pie chart for displaying distribution data.

#### DualAxisChart

**Path:** [`lib/components/charts/DualAxisChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/DualAxisChart.svelte)

Line chart with dual y-axes for comparing two metrics over time.

#### ImageInfoCell

**Path:** [`lib/components/charts/table-cells/ImageInfoCell.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/table-cells/ImageInfoCell.svelte)

Reusable image info display with thumbnail, filename, album, and tags.

#### MetricCard

**Path:** [`lib/components/charts/MetricCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/MetricCard.svelte)

Enhanced metric display card with trend indicator and icon.

#### MiniBarChart

**Path:** [`lib/components/charts/MiniBarChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/MiniBarChart.svelte)

Compact vertical bar chart for displaying simple distributions.

#### MiniDonutChart

**Path:** [`lib/components/charts/MiniDonutChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/MiniDonutChart.svelte)

Compact donut chart for inline display in tables.

#### SankeyChart

**Path:** [`lib/components/charts/SankeyChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/SankeyChart.svelte)

Sankey diagram showing flow from user → album → image → variant.

#### SparkBar

**Path:** [`lib/components/charts/SparkBar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/SparkBar.svelte)

Compact sparkline bar chart for showing trends in small spaces.

#### StatsCell

**Path:** [`lib/components/charts/table-cells/StatsCell.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/table-cells/StatsCell.svelte)

#### TopImagesTable

**Path:** [`lib/components/charts/TopImagesTable.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/TopImagesTable.svelte)

Orchestration wrapper for stats pages: adds search, sorting, pagination, and lazy stats loading around the ImageDetailsList renderer.

#### TrendCell

**Path:** [`lib/components/charts/table-cells/TrendCell.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/table-cells/TrendCell.svelte)

#### VariantsCountriesCell

**Path:** [`lib/components/charts/table-cells/VariantsCountriesCell.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/table-cells/VariantsCountriesCell.svelte)

#### VariantUsageChart

**Path:** [`lib/components/charts/VariantUsageChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/VariantUsageChart.svelte)

#### WorldMap

**Path:** [`lib/components/charts/WorldMap.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/charts/WorldMap.svelte)

Choropleth world map showing geographic distribution of requests.

---

### Common

1 component

#### FeatureLockedNotice

**Path:** [`lib/components/common/FeatureLockedNotice.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/common/FeatureLockedNotice.svelte)

---

### Dashboard

7 components

#### AlbumsSection

**Path:** [`lib/components/dashboard/AlbumsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/AlbumsSection.svelte)

#### CollapsibleSection

**Path:** [`lib/components/dashboard/CollapsibleSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/CollapsibleSection.svelte)

#### FavouritesSection

**Path:** [`lib/components/dashboard/FavouritesSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/FavouritesSection.svelte)

#### QuickUploadSection

**Path:** [`lib/components/dashboard/QuickUploadSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/QuickUploadSection.svelte)

#### RecentsSection

**Path:** [`lib/components/dashboard/RecentsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/RecentsSection.svelte)

#### SearchSection

**Path:** [`lib/components/dashboard/SearchSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/SearchSection.svelte)

#### UsageLimitAlert

**Path:** [`lib/components/dashboard/UsageLimitAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/dashboard/UsageLimitAlert.svelte)

---

### Data

2 components

#### DataCard

**Path:** [`lib/components/data/DataCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data/DataCard.svelte)

#### StatusAlert

**Path:** [`lib/components/data/StatusAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data/StatusAlert.svelte)

---

### Data Sync

10 components

#### APIKeyCard

**Path:** [`lib/components/data-sync/api-keys/APIKeyCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/api-keys/APIKeyCard.svelte)

#### APIKeysIntro

**Path:** [`lib/components/data-sync/api-keys/APIKeysIntro.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/api-keys/APIKeysIntro.svelte)

#### APIKeysWrapper

**Path:** [`lib/components/data-sync/APIKeysWrapper.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/APIKeysWrapper.svelte)

#### CreateAPIKeyModal

**Path:** [`lib/components/data-sync/api-keys/CreateAPIKeyModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/api-keys/CreateAPIKeyModal.svelte)

#### CreateWebhookModal

**Path:** [`lib/components/data-sync/webhooks/CreateWebhookModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/webhooks/CreateWebhookModal.svelte)

#### S3ConfigForm

**Path:** [`lib/components/data-sync/s3-backup/S3ConfigForm.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/s3-backup/S3ConfigForm.svelte)

#### S3ConfigWrapper

**Path:** [`lib/components/data-sync/S3ConfigWrapper.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/S3ConfigWrapper.svelte)

#### S3SyncStatus

**Path:** [`lib/components/data-sync/s3-backup/S3SyncStatus.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/s3-backup/S3SyncStatus.svelte)

#### WebhookCard

**Path:** [`lib/components/data-sync/webhooks/WebhookCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/webhooks/WebhookCard.svelte)

#### WebhooksWrapper

**Path:** [`lib/components/data-sync/WebhooksWrapper.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/data-sync/WebhooksWrapper.svelte)

---

### Editor

5 components

#### CropOverlay

**Path:** [`lib/components/editor/CropOverlay.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/editor/CropOverlay.svelte)

#### EditorSidebar

**Path:** [`lib/components/editor/EditorSidebar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/editor/EditorSidebar.svelte)

#### EditorToolbar

**Path:** [`lib/components/editor/EditorToolbar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/editor/EditorToolbar.svelte)

#### ImageEditorModal

**Path:** [`lib/components/editor/ImageEditorModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/editor/ImageEditorModal.svelte)

#### QuickActionsPanel

**Path:** [`lib/components/editor/QuickActionsPanel.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/editor/QuickActionsPanel.svelte)

---

### Form

6 components

#### ColorSelector

**Path:** [`lib/components/form/ColorSelector.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/ColorSelector.svelte)

#### Input

**Path:** [`lib/components/form/Input.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/Input.svelte)

#### LicenseSelect

**Path:** [`lib/components/form/LicenseSelect.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/LicenseSelect.svelte)

#### Select

**Path:** [`lib/components/form/Select.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/Select.svelte)

#### TagInput

**Path:** [`lib/components/form/TagInput.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/TagInput.svelte)

#### Textarea

**Path:** [`lib/components/form/Textarea.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/form/Textarea.svelte)

---

### Home

15 components

#### APISection

**Path:** [`lib/components/home/APISection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/APISection.svelte)

#### CloudflareSection

**Path:** [`lib/components/home/CloudflareSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/CloudflareSection.svelte)

#### CoreFeaturesSection

**Path:** [`lib/components/home/CoreFeaturesSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/CoreFeaturesSection.svelte)

#### CTASection

**Path:** [`lib/components/home/CTASection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/CTASection.svelte)

#### DataOwnershipSection

**Path:** [`lib/components/home/DataOwnershipSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/DataOwnershipSection.svelte)

#### DeploymentSection

**Path:** [`lib/components/home/DeploymentSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/DeploymentSection.svelte)

#### FAQSection

**Path:** [`lib/components/home/FAQSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/FAQSection.svelte)

#### FeaturesTimeline

**Path:** [`lib/components/home/FeaturesTimeline.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/FeaturesTimeline.svelte)

#### HeroSection

**Path:** [`lib/components/home/HeroSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/HeroSection.svelte)

#### LoginWelcomeInfo

**Path:** [`lib/components/home/LoginWelcomeInfo.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/LoginWelcomeInfo.svelte)

#### PricingSection

**Path:** [`lib/components/home/PricingSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/PricingSection.svelte)

#### StatsSection

**Path:** [`lib/components/home/StatsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/StatsSection.svelte)

#### TechSpecsSection

**Path:** [`lib/components/home/TechSpecsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/TechSpecsSection.svelte)

#### TestimonialsSection

**Path:** [`lib/components/home/TestimonialsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/TestimonialsSection.svelte)

#### WebUISection

**Path:** [`lib/components/home/WebUISection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/home/WebUISection.svelte)

---

### Image Details

14 components

#### AIAnalysisSection

**Path:** [`lib/components/image-details/AIAnalysisSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/AIAnalysisSection.svelte)

#### CustomVariantBuilder

**Path:** [`lib/components/image-details/CustomVariantBuilder.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/CustomVariantBuilder.svelte)

#### EmbedCodesSection

**Path:** [`lib/components/image-details/EmbedCodesSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/EmbedCodesSection.svelte)

#### EncryptionSection

**Path:** [`lib/components/image-details/EncryptionSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/EncryptionSection.svelte)

#### ExifViewer

**Path:** [`lib/components/image-details/ExifViewer.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ExifViewer.svelte)

#### ExpirationSection

**Path:** [`lib/components/image-details/ExpirationSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ExpirationSection.svelte)

#### FormatUsageChart

**Path:** [`lib/components/image-details/stats/FormatUsageChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/stats/FormatUsageChart.svelte)

Displays dual horizontal bars showing format distribution.

#### ImageDetailsSection

**Path:** [`lib/components/image-details/ImageDetailsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ImageDetailsSection.svelte)

#### ImagePreview

**Path:** [`lib/components/image-details/ImagePreview.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ImagePreview.svelte)

#### ImageStatsSection

**Path:** [`lib/components/image-details/ImageStatsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ImageStatsSection.svelte)

#### ImageStatusBadges

**Path:** [`lib/components/image-details/ImageStatusBadges.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/ImageStatusBadges.svelte)

#### LicenseSection

**Path:** [`lib/components/image-details/LicenseSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/LicenseSection.svelte)

#### SaveCustomVariantModal

**Path:** [`lib/components/image-details/SaveCustomVariantModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/SaveCustomVariantModal.svelte)

#### VariantsList

**Path:** [`lib/components/image-details/VariantsList.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-details/VariantsList.svelte)

---

### Image Embed

2 components

#### ImageLookupCard

**Path:** [`lib/components/image-embed/ImageLookupCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-embed/ImageLookupCard.svelte)

#### ImagePreview

**Path:** [`lib/components/image-embed/ImagePreview.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-embed/ImagePreview.svelte)

---

### Image Viewer

5 components

#### DecryptionAnimation

**Path:** [`lib/components/image-viewer/DecryptionAnimation.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-viewer/DecryptionAnimation.svelte)

#### ImageActionToolbar

**Path:** [`lib/components/image-viewer/ImageActionToolbar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-viewer/ImageActionToolbar.svelte)

#### ImageContainer

**Path:** [`lib/components/image-viewer/ImageContainer.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-viewer/ImageContainer.svelte)

#### ImageViewerSkeleton

**Path:** [`lib/components/image-viewer/ImageViewerSkeleton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-viewer/ImageViewerSkeleton.svelte)

#### MoveImageModal

**Path:** [`lib/components/image-viewer/MoveImageModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/image-viewer/MoveImageModal.svelte)

---

### Images

11 components

#### BulkActionsToolbar

**Path:** [`lib/components/images/BulkActionsToolbar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/BulkActionsToolbar.svelte)

#### BulkTagsModal

**Path:** [`lib/components/images/BulkTagsModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/BulkTagsModal.svelte)

#### EditImageModal

**Path:** [`lib/components/images/EditImageModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/EditImageModal.svelte)

#### ImageCard

**Path:** [`lib/components/images/ImageCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ImageCard.svelte)

#### ImageDetailsList

**Path:** [`lib/components/images/ImageDetailsList.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ImageDetailsList.svelte)

#### ImageGrid

**Path:** [`lib/components/images/ImageGrid.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ImageGrid.svelte)

#### ImageSearchSortHead

**Path:** [`lib/components/images/ImageSearchSortHead.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ImageSearchSortHead.svelte)

#### ImagesViewContainer

**Path:** [`lib/components/images/ImagesViewContainer.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ImagesViewContainer.svelte)

#### Pagination

**Path:** [`lib/components/images/Pagination.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/Pagination.svelte)

#### ReplaceImageModal

**Path:** [`lib/components/images/ReplaceImageModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/ReplaceImageModal.svelte)

#### TagChip

**Path:** [`lib/components/images/TagChip.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/images/TagChip.svelte)

A reusable tag badge component with optional color and link.

---

### Layout

7 components

#### AppSidebar

**Path:** [`lib/components/layout/AppSidebar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/AppSidebar.svelte)

#### Footer

**Path:** [`lib/components/layout/Footer.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/Footer.svelte)

#### LanguageSwitcher

**Path:** [`lib/components/layout/LanguageSwitcher.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/LanguageSwitcher.svelte)

#### Navbar

**Path:** [`lib/components/layout/Navbar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/Navbar.svelte)

#### SectionNav

**Path:** [`lib/components/layout/SectionNav.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/SectionNav.svelte)

#### SidebarNav

**Path:** [`lib/components/layout/SidebarNav.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/SidebarNav.svelte)

#### ThemeSwitcher

**Path:** [`lib/components/layout/ThemeSwitcher.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/layout/ThemeSwitcher.svelte)

---

### Other

3 components

#### ErrorBoundary

**Path:** [`lib/components/ErrorBoundary.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ErrorBoundary.svelte)

Gracefully handles errors in page data loading.

#### KeyboardShortcuts

**Path:** [`lib/components/KeyboardShortcuts.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/KeyboardShortcuts.svelte)

#### PageMeta

**Path:** [`lib/components/PageMeta.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/PageMeta.svelte)

Renders reactive head metadata with i18n support.

---

### Public Profile

15 components

#### AboutPixelflareSection

**Path:** [`lib/components/public-profile/AboutPixelflareSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/AboutPixelflareSection.svelte)

#### EncryptedImageAccessForm

**Path:** [`lib/components/public-profile/EncryptedImageAccessForm.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/EncryptedImageAccessForm.svelte)

#### EncryptedImagePlaceholder

**Path:** [`lib/components/public-profile/EncryptedImagePlaceholder.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/EncryptedImagePlaceholder.svelte)

#### ImageActionBar

**Path:** [`lib/components/public-profile/ImageActionBar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/ImageActionBar.svelte)

#### ImageDetailsPanel

**Path:** [`lib/components/public-profile/ImageDetailsPanel.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/ImageDetailsPanel.svelte)

#### KeyboardShortcutsLegend

**Path:** [`lib/components/public-profile/KeyboardShortcutsLegend.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/KeyboardShortcutsLegend.svelte)

#### LoggedInPublicDashboard

**Path:** [`lib/components/public-profile/LoggedInPublicDashboard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/LoggedInPublicDashboard.svelte)

#### MoreByAuthor

**Path:** [`lib/components/public-profile/MoreByAuthor.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/MoreByAuthor.svelte)

#### ProfileHeader

**Path:** [`lib/components/public-profile/ProfileHeader.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/ProfileHeader.svelte)

#### PublicAlbums

**Path:** [`lib/components/public-profile/PublicAlbums.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/PublicAlbums.svelte)

#### PublicImageCard

**Path:** [`lib/components/public-profile/PublicImageCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/PublicImageCard.svelte)

#### PublicImages

**Path:** [`lib/components/public-profile/PublicImages.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/PublicImages.svelte)

#### PublicProfileIntro

**Path:** [`lib/components/public-profile/PublicProfileIntro.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/PublicProfileIntro.svelte)

#### ShareSection

**Path:** [`lib/components/public-profile/ShareSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/ShareSection.svelte)

#### UserSearchCard

**Path:** [`lib/components/public-profile/UserSearchCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/public-profile/UserSearchCard.svelte)

---

### Routes

61 components

#### / {#route}

**Path:** [`routes/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/+page.svelte)

#### / (error) {#route-error}

**Path:** [`routes/+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/+error.svelte)

#### / (layout) {#route-layout}

**Path:** [`routes/+layout.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/+layout.svelte)

#### /about {#route-about}

**Path:** [`routes/about/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/about/+page.svelte)

#### /about/features {#route-about-features}

**Path:** [`routes/about/features/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/about/features/+page.svelte)

#### /about/pricing {#route-about-pricing}

**Path:** [`routes/about/pricing/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/about/pricing/+page.svelte)

#### /app {#route-app}

**Path:** [`routes/app/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/+page.svelte)

#### /app (layout) {#route-app-layout}

**Path:** [`routes/app/+layout.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/+layout.svelte)

#### /app/albums {#route-app-albums}

**Path:** [`routes/app/albums/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/albums/+page.svelte)

#### /app/albums/[album] {#route-app-albums-album}

**Path:** [`routes/app/albums/[album]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/albums/[album]/+page.svelte)

#### /app/albums/[album] (error) {#route-app-albums-album-error}

**Path:** [`routes/app/albums/[album]/+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/albums/[album]/+error.svelte)

#### /app/albums/[album]/[filename] {#route-app-albums-album-filename}

**Path:** [`routes/app/albums/[album]/[filename]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/albums/[album]/[filename]/+page.svelte)

#### /app/data {#route-app-data}

**Path:** [`routes/app/data/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/data/+page.svelte)

#### /app/favourites {#route-app-favourites}

**Path:** [`routes/app/favourites/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/favourites/+page.svelte)

#### /app/images {#route-app-images}

**Path:** [`routes/app/images/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/images/+page.svelte)

#### /app/recycle-bin {#route-app-recycle-bin}

**Path:** [`routes/app/recycle-bin/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/recycle-bin/+page.svelte)

#### /app/search {#route-app-search}

**Path:** [`routes/app/search/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/search/+page.svelte)

#### /app/settings {#route-app-settings}

**Path:** [`routes/app/settings/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/+page.svelte)

#### /app/settings (layout) {#route-app-settings-layout}

**Path:** [`routes/app/settings/+layout.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/+layout.svelte)

#### /app/settings/account {#route-app-settings-account}

**Path:** [`routes/app/settings/account/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/account/+page.svelte)

#### /app/settings/api-keys {#route-app-settings-api-keys}

**Path:** [`routes/app/settings/api-keys/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/api-keys/+page.svelte)

#### /app/settings/appearance {#route-app-settings-appearance}

**Path:** [`routes/app/settings/appearance/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/appearance/+page.svelte)

#### /app/settings/audit-log {#route-app-settings-audit-log}

**Path:** [`routes/app/settings/audit-log/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/audit-log/+page.svelte)

#### /app/settings/custom-domain {#route-app-settings-custom-domain}

**Path:** [`routes/app/settings/custom-domain/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/custom-domain/+page.svelte)

#### /app/settings/deletion-tools {#route-app-settings-deletion-tools}

**Path:** [`routes/app/settings/deletion-tools/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/deletion-tools/+page.svelte)

#### /app/settings/embed-settings {#route-app-settings-embed-settings}

**Path:** [`routes/app/settings/embed-settings/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/embed-settings/+page.svelte)

#### /app/settings/encryption {#route-app-settings-encryption}

**Path:** [`routes/app/settings/encryption/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/encryption/+page.svelte)

#### /app/settings/info {#route-app-settings-info}

**Path:** [`routes/app/settings/info/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/info/+page.svelte)

#### /app/settings/profile {#route-app-settings-profile}

**Path:** [`routes/app/settings/profile/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/profile/+page.svelte)

#### /app/settings/s3-backup {#route-app-settings-s3-backup}

**Path:** [`routes/app/settings/s3-backup/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/s3-backup/+page.svelte)

#### /app/settings/status {#route-app-settings-status}

**Path:** [`routes/app/settings/status/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/status/+page.svelte)

#### /app/settings/upload-settings {#route-app-settings-upload-settings}

**Path:** [`routes/app/settings/upload-settings/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/upload-settings/+page.svelte)

#### /app/settings/usage {#route-app-settings-usage}

**Path:** [`routes/app/settings/usage/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/usage/+page.svelte)

#### /app/settings/webhooks {#route-app-settings-webhooks}

**Path:** [`routes/app/settings/webhooks/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/settings/webhooks/+page.svelte)

#### /app/stats {#route-app-stats}

**Path:** [`routes/app/stats/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/+page.svelte)

#### /app/stats/activity {#route-app-stats-activity}

**Path:** [`routes/app/stats/activity/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/activity/+page.svelte)

#### /app/stats/albums {#route-app-stats-albums}

**Path:** [`routes/app/stats/albums/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/albums/+page.svelte)

#### /app/stats/countries {#route-app-stats-countries}

**Path:** [`routes/app/stats/countries/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/countries/+page.svelte)

#### /app/stats/countries/[code] {#route-app-stats-countries-code}

**Path:** [`routes/app/stats/countries/[code]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/countries/[code]/+page.svelte)

#### /app/stats/flows {#route-app-stats-flows}

**Path:** [`routes/app/stats/flows/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/flows/+page.svelte)

#### /app/stats/images {#route-app-stats-images}

**Path:** [`routes/app/stats/images/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/images/+page.svelte)

#### /app/stats/referrers {#route-app-stats-referrers}

**Path:** [`routes/app/stats/referrers/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/referrers/+page.svelte)

#### /app/stats/referrers/[host] {#route-app-stats-referrers-host}

**Path:** [`routes/app/stats/referrers/[host]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/referrers/[host]/+page.svelte)

#### /app/stats/requests {#route-app-stats-requests}

**Path:** [`routes/app/stats/requests/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/requests/+page.svelte)

#### /app/stats/storage {#route-app-stats-storage}

**Path:** [`routes/app/stats/storage/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/storage/+page.svelte)

#### /app/stats/variants {#route-app-stats-variants}

**Path:** [`routes/app/stats/variants/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/stats/variants/+page.svelte)

Comprehensive variant usage analytics with detailed breakdowns, optimization metrics, and actionable recommendations.

#### /app/tags {#route-app-tags}

**Path:** [`routes/app/tags/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/tags/+page.svelte)

#### /app/tags/[tag] {#route-app-tags-tag}

**Path:** [`routes/app/tags/[tag]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/tags/[tag]/+page.svelte)

#### /app/upload {#route-app-upload}

**Path:** [`routes/app/upload/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/app/upload/+page.svelte)

#### /docs {#route-docs}

**Path:** [`routes/docs/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/docs/+page.svelte)

#### /i {#route-i}

**Path:** [`routes/i/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/i/+page.svelte)

#### /i (layout) {#route-i-layout}

**Path:** [`routes/i/+layout.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/i/+layout.svelte)

#### /login {#route-login}

**Path:** [`routes/login/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/login/+page.svelte)

#### /u {#route-u}

**Path:** [`routes/u/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/+page.svelte)

#### /u (layout) {#route-u-layout}

**Path:** [`routes/u/+layout.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/+layout.svelte)

#### /u/[user] {#route-u-user}

**Path:** [`routes/u/[user]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/+page.svelte)

#### /u/[user] (error) {#route-u-user-error}

**Path:** [`routes/u/[user]/+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/+error.svelte)

#### /u/[user]/[album] {#route-u-user-album}

**Path:** [`routes/u/[user]/[album]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/[album]/+page.svelte)

#### /u/[user]/[album] (error) {#route-u-user-album-error}

**Path:** [`routes/u/[user]/[album]/+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/[album]/+error.svelte)

#### /u/[user]/[album]/[filename] {#route-u-user-album-filename}

**Path:** [`routes/u/[user]/[album]/[filename]/+page.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/[album]/[filename]/+page.svelte)

#### /u/[user]/[album]/[filename] (error) {#route-u-user-album-filename-error}

**Path:** [`routes/u/[user]/[album]/[filename]/+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/[user]/[album]/[filename]/+error.svelte)

---

### Search

4 components

#### RecentSearches

**Path:** [`lib/components/search/RecentSearches.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/search/RecentSearches.svelte)

#### SearchBar

**Path:** [`lib/components/search/SearchBar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/search/SearchBar.svelte)

#### SearchFilters

**Path:** [`lib/components/search/SearchFilters.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/search/SearchFilters.svelte)

#### SearchResults

**Path:** [`lib/components/search/SearchResults.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/search/SearchResults.svelte)

---

### Settings

48 components

#### AccessibilitySettings

**Path:** [`lib/components/settings/AccessibilitySettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/AccessibilitySettings.svelte)

#### AppInfoCard

**Path:** [`lib/components/settings/status/AppInfoCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/AppInfoCard.svelte)

#### AppStatusCard

**Path:** [`lib/components/settings/status/AppStatusCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/AppStatusCard.svelte)

#### AuthenticationMethodCard

**Path:** [`lib/components/settings/account/AuthenticationMethodCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/account/AuthenticationMethodCard.svelte)

#### CheckoutAlert

**Path:** [`lib/components/settings/billing/CheckoutAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/CheckoutAlert.svelte)

#### CloudflareStatusCard

**Path:** [`lib/components/settings/status/CloudflareStatusCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/CloudflareStatusCard.svelte)

#### ComingSoonAlert

**Path:** [`lib/components/settings/ComingSoonAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ComingSoonAlert.svelte)

#### CustomDomainGuide

**Path:** [`lib/components/settings/CustomDomainGuide.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/CustomDomainGuide.svelte)

#### CustomDomainManager

**Path:** [`lib/components/settings/CustomDomainManager.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/CustomDomainManager.svelte)

#### CustomLicenseManager

**Path:** [`lib/components/settings/CustomLicenseManager.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/CustomLicenseManager.svelte)

#### DangerZoneCard

**Path:** [`lib/components/settings/account/DangerZoneCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/account/DangerZoneCard.svelte)

#### DeleteAccountCard

**Path:** [`lib/components/settings/deletion/DeleteAccountCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/deletion/DeleteAccountCard.svelte)

#### DeleteImagesCard

**Path:** [`lib/components/settings/deletion/DeleteImagesCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/deletion/DeleteImagesCard.svelte)

#### DeletionIntroCard

**Path:** [`lib/components/settings/deletion/DeletionIntroCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/deletion/DeletionIntroCard.svelte)

#### EmbedFormatsSettings

**Path:** [`lib/components/settings/EmbedFormatsSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/EmbedFormatsSettings.svelte)

#### EmbedUrlSettings

**Path:** [`lib/components/settings/EmbedUrlSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/EmbedUrlSettings.svelte)

#### EncryptionGuide

**Path:** [`lib/components/settings/EncryptionGuide.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/EncryptionGuide.svelte)

#### EncryptionStatus

**Path:** [`lib/components/settings/EncryptionStatus.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/EncryptionStatus.svelte)

#### ExportKeyBundle

**Path:** [`lib/components/settings/ExportKeyBundle.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ExportKeyBundle.svelte)

#### FeaturesCard

**Path:** [`lib/components/settings/status/FeaturesCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/FeaturesCard.svelte)

#### HomepageSectionsSettings

**Path:** [`lib/components/settings/HomepageSectionsSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/HomepageSectionsSettings.svelte)

#### ImageViewEmbedSettings

**Path:** [`lib/components/settings/ImageViewEmbedSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ImageViewEmbedSettings.svelte)

#### ImageViewSettings

**Path:** [`lib/components/settings/ImageViewSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ImageViewSettings.svelte)

#### InvoiceTable

**Path:** [`lib/components/settings/billing/InvoiceTable.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/InvoiceTable.svelte)

#### KeyRotation

**Path:** [`lib/components/settings/KeyRotation.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/KeyRotation.svelte)

#### LanguageSelector

**Path:** [`lib/components/settings/LanguageSelector.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/LanguageSelector.svelte)

#### LoginPageButtons

**Path:** [`lib/components/settings/account/LoginPageButtons.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/account/LoginPageButtons.svelte)

#### OptionButton

**Path:** [`lib/components/settings/OptionButton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/OptionButton.svelte)

#### PastDueAlert

**Path:** [`lib/components/settings/billing/PastDueAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/PastDueAlert.svelte)

#### PaymentMethodDisplay

**Path:** [`lib/components/settings/billing/PaymentMethodDisplay.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/PaymentMethodDisplay.svelte)

#### PlanCard

**Path:** [`lib/components/settings/billing/PlanCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/PlanCard.svelte)

#### PlanStatusBadge

**Path:** [`lib/components/settings/billing/PlanStatusBadge.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/PlanStatusBadge.svelte)

#### ProfileInformationCard

**Path:** [`lib/components/settings/profile/ProfileInformationCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/profile/ProfileInformationCard.svelte)

#### ProfileVisibilityCard

**Path:** [`lib/components/settings/profile/ProfileVisibilityCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/profile/ProfileVisibilityCard.svelte)

#### PublicProfileEditor

**Path:** [`lib/components/settings/account/PublicProfileEditor.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/account/PublicProfileEditor.svelte)

#### QuotaCard

**Path:** [`lib/components/settings/billing/QuotaCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/QuotaCard.svelte)

#### SavedVariantsSettings

**Path:** [`lib/components/settings/SavedVariantsSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SavedVariantsSettings.svelte)

#### ScheduledTasksCard

**Path:** [`lib/components/settings/status/ScheduledTasksCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/ScheduledTasksCard.svelte)

#### SettingsCard

**Path:** [`lib/components/settings/SettingsCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SettingsCard.svelte)

#### SettingsSearch

**Path:** [`lib/components/settings/SettingsSearch.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SettingsSearch.svelte)

#### SettingsSelect

**Path:** [`lib/components/settings/SettingsSelect.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SettingsSelect.svelte)

#### SettingsSidebar

**Path:** [`lib/components/settings/SettingsSidebar.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/SettingsSidebar.svelte)

#### SponsorBanner

**Path:** [`lib/components/settings/billing/SponsorBanner.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/SponsorBanner.svelte)

#### SubscriptionDetailsCard

**Path:** [`lib/components/settings/billing/SubscriptionDetailsCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/billing/SubscriptionDetailsCard.svelte)

#### ThemeSelector

**Path:** [`lib/components/settings/ThemeSelector.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ThemeSelector.svelte)

#### ToggleSetting

**Path:** [`lib/components/settings/ToggleSetting.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/ToggleSetting.svelte)

#### UpgradeSponsorCard

**Path:** [`lib/components/settings/UpgradeSponsorCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/UpgradeSponsorCard.svelte)

#### UserConnectionCard

**Path:** [`lib/components/settings/status/UserConnectionCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/status/UserConnectionCard.svelte)

---

### Skeletons

3 components

#### AlbumGridSkeleton

**Path:** [`lib/components/skeletons/AlbumGridSkeleton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/skeletons/AlbumGridSkeleton.svelte)

#### ImageDetailSkeleton

**Path:** [`lib/components/skeletons/ImageDetailSkeleton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/skeletons/ImageDetailSkeleton.svelte)

#### ProfileSkeleton

**Path:** [`lib/components/skeletons/ProfileSkeleton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/skeletons/ProfileSkeleton.svelte)

---

### Stats

37 components

#### ActivityTimelineChart

**Path:** [`lib/components/stats/ActivityTimelineChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/ActivityTimelineChart.svelte)

Stacked bar chart showing audit log activity over time, broken down by action type (create, update, delete, restore).

#### BandwidthEfficiency

**Path:** [`lib/components/stats/BandwidthEfficiency.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/BandwidthEfficiency.svelte)

#### BandwidthEfficiencyCard

**Path:** [`lib/components/stats/BandwidthEfficiencyCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/BandwidthEfficiencyCard.svelte)

Pie chart showing bandwidth distribution.

#### BandwidthOptimizationPanel

**Path:** [`lib/components/stats/variants/BandwidthOptimizationPanel.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/BandwidthOptimizationPanel.svelte)

Comprehensive bandwidth efficiency metrics and optimization recommendations.

#### CollapsibleSection

**Path:** [`lib/components/stats/CollapsibleSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/CollapsibleSection.svelte)

#### CountryList

**Path:** [`lib/components/stats/CountryList.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/CountryList.svelte)

#### CountryTimelineChart

**Path:** [`lib/components/stats/CountryTimelineChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/CountryTimelineChart.svelte)

Shows how top countries trend over time with stacked bar chart.

#### DynamicVariantsSection

**Path:** [`lib/components/stats/variants/DynamicVariantsSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/DynamicVariantsSection.svelte)

Lists and analyzes user-created custom variants.

#### FormatAnalysisSection

**Path:** [`lib/components/stats/FormatAnalysisSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/FormatAnalysisSection.svelte)

Main container for image format statistics visualization.

#### FormatComparisonTable

**Path:** [`lib/components/stats/FormatComparisonTable.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/FormatComparisonTable.svelte)

Sortable table showing format performance metrics.

#### FormatDistributionDonut

**Path:** [`lib/components/stats/FormatDistributionDonut.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/FormatDistributionDonut.svelte)

Dual-ring donut chart of requests and bandwidth by format.

#### FormatMetricsCards

**Path:** [`lib/components/stats/FormatMetricsCards.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/FormatMetricsCards.svelte)

Displays 3 KPI cards showing key format statistics.

#### GeographicDistribution

**Path:** [`lib/components/stats/GeographicDistribution.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/GeographicDistribution.svelte)

World map showing requests by country.

#### MetricsOverview

**Path:** [`lib/components/stats/MetricsOverview.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MetricsOverview.svelte)

Displays key metrics cards with trend indicators.

#### MiniBandwidthChart

**Path:** [`lib/components/stats/MiniBandwidthChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MiniBandwidthChart.svelte)

#### MiniCountryChart

**Path:** [`lib/components/stats/MiniCountryChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MiniCountryChart.svelte)

#### MiniRequestsChart

**Path:** [`lib/components/stats/MiniRequestsChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MiniRequestsChart.svelte)

#### MiniStatCard

**Path:** [`lib/components/stats/MiniStatCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MiniStatCard.svelte)

#### MiniStatsOverview

**Path:** [`lib/components/stats/MiniStatsOverview.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/MiniStatsOverview.svelte)

#### PeriodSelector

**Path:** [`lib/components/stats/PeriodSelector.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/PeriodSelector.svelte)

Reusable period selector for stats pages (7/30/90 days).

#### PresetVariantGrid

**Path:** [`lib/components/stats/variants/PresetVariantGrid.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/PresetVariantGrid.svelte)

Visual grid showcasing all preset variants with usage stats.

#### ReferrerDomainList

**Path:** [`lib/components/stats/ReferrerDomainList.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/ReferrerDomainList.svelte)

#### ReferrerTimelineChart

**Path:** [`lib/components/stats/ReferrerTimelineChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/ReferrerTimelineChart.svelte)

Shows how top referrer domains trend over time with stacked bar chart.

#### RequestsFlowDiagram

**Path:** [`lib/components/stats/RequestsFlowDiagram.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/RequestsFlowDiagram.svelte)

Sankey diagram showing flow from owner → album → image → variant.

#### StackedBarChart

**Path:** [`lib/components/stats/StackedBarChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/StackedBarChart.svelte)

Flexible stacked bar chart supporting multiple dimension types.

#### StorageGrowthChart

**Path:** [`lib/components/stats/StorageGrowthChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/StorageGrowthChart.svelte)

Dual-axis area chart showing library growth over time.

#### TopAlbumsTable

**Path:** [`lib/components/stats/TopAlbumsTable.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TopAlbumsTable.svelte)

Displays top albums with sortable columns, bandwidth stats, and mini sparklines.

#### TopCountriesSection

**Path:** [`lib/components/stats/TopCountriesSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TopCountriesSection.svelte)

Displays top countries driving traffic with flags and stats.

#### TopImagesSection

**Path:** [`lib/components/stats/TopImagesSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TopImagesSection.svelte)

Wrapper for the top images table with stats and analytics.

#### TopReferrersSection

**Path:** [`lib/components/stats/TopReferrersSection.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TopReferrersSection.svelte)

Displays top referrers (sources) driving traffic to images.

#### TrafficChart

**Path:** [`lib/components/stats/TrafficChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TrafficChart.svelte)

Dual-axis chart showing requests and bandwidth usage over time.

#### TrafficDetail

**Path:** [`lib/components/stats/TrafficDetail.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/TrafficDetail.svelte)

Requests, bandwidth and share of traffic for one country or referrer host, over time.

#### VariantBandwidthChart

**Path:** [`lib/components/stats/VariantBandwidthChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/VariantBandwidthChart.svelte)

Donut chart showing bandwidth distribution across variants (original, w128, w256, etc.).

#### VariantBreakdownTable

**Path:** [`lib/components/stats/variants/VariantBreakdownTable.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/VariantBreakdownTable.svelte)

Comprehensive sortable table showing all variant metrics.

#### VariantComparisonChart

**Path:** [`lib/components/stats/variants/VariantComparisonChart.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/VariantComparisonChart.svelte)

Side-by-side comparison of selected variants.

#### VariantStatsOverview

**Path:** [`lib/components/stats/variants/VariantStatsOverview.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/VariantStatsOverview.svelte)

Displays key variant metrics in card format with loading skeletons.

#### VariantUsageTimeline

**Path:** [`lib/components/stats/variants/VariantUsageTimeline.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/stats/variants/VariantUsageTimeline.svelte)

Time-series chart showing variant usage over time.

---

### Tags

2 components

#### TagCard

**Path:** [`lib/components/tags/TagCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/tags/TagCard.svelte)

#### TagModal

**Path:** [`lib/components/tags/TagModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/tags/TagModal.svelte)

---

### UI

18 components

#### Breadcrumb

**Path:** [`lib/components/ui/Breadcrumb.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/Breadcrumb.svelte)

#### ConfirmDialog

**Path:** [`lib/components/ui/ConfirmDialog.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/ConfirmDialog.svelte)

#### ContextMenu

**Path:** [`lib/components/ui/ContextMenu.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/ContextMenu.svelte)

#### CopyInput

**Path:** [`lib/components/ui/CopyInput.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/CopyInput.svelte)

#### EmptyState

**Path:** [`lib/components/ui/EmptyState.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/EmptyState.svelte)

#### FavouriteButton

**Path:** [`lib/components/ui/FavouriteButton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/FavouriteButton.svelte)

#### GithubIcon

**Path:** [`lib/components/ui/GithubIcon.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/GithubIcon.svelte)

#### InlineAlert

**Path:** [`lib/components/ui/InlineAlert.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/InlineAlert.svelte)

#### LoadingSpinner

**Path:** [`lib/components/ui/LoadingSpinner.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/LoadingSpinner.svelte)

#### Modal

**Path:** [`lib/components/ui/Modal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/Modal.svelte)

#### NotFound

**Path:** [`lib/components/ui/NotFound.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/NotFound.svelte)

#### ProgressiveImage

**Path:** [`lib/components/ui/ProgressiveImage.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/ProgressiveImage.svelte)

#### SegmentedControl

**Path:** [`lib/components/ui/SegmentedControl.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/SegmentedControl.svelte)

#### Select

**Path:** [`lib/components/ui/Select.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/Select.svelte)

#### ShareButtons

**Path:** [`lib/components/ui/ShareButtons.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/ShareButtons.svelte)

#### ShareModal

**Path:** [`lib/components/ui/ShareModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/ShareModal.svelte)

#### Skeleton

**Path:** [`lib/components/ui/Skeleton.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/Skeleton.svelte)

Displays an animated placeholder for loading content.

#### Toaster

**Path:** [`lib/components/ui/Toast/Toaster.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/ui/Toast/Toaster.svelte)

---

### Upload

11 components

#### AlbumDropdown

**Path:** [`lib/components/upload/AlbumDropdown.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/AlbumDropdown.svelte)

#### BackgroundUploadToast

**Path:** [`lib/components/upload/BackgroundUploadToast.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/BackgroundUploadToast.svelte)

#### CameraModal

**Path:** [`lib/components/upload/CameraModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/CameraModal.svelte)

#### CustomDropzone

**Path:** [`lib/components/upload/CustomDropzone.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/CustomDropzone.svelte)

#### FileUploadCard

**Path:** [`lib/components/upload/FileUploadCard.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/FileUploadCard.svelte)

#### ImageMetadataFields

**Path:** [`lib/components/upload/ImageMetadataFields.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/ImageMetadataFields.svelte)

#### ImportFromURLModal

**Path:** [`lib/components/upload/ImportFromURLModal.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/ImportFromURLModal.svelte)

#### UploadCompleteToast

**Path:** [`lib/components/upload/UploadCompleteToast.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/UploadCompleteToast.svelte)

#### UploadFooter

**Path:** [`lib/components/upload/UploadFooter.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/UploadFooter.svelte)

#### UploadProgressList

**Path:** [`lib/components/upload/UploadProgressList.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/UploadProgressList.svelte)

#### UploadSettings

**Path:** [`lib/components/upload/UploadSettings.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/upload/UploadSettings.svelte)

---

## Quick Reference

| Component                              | Category       | Path                                   |
| -------------------------------------- | -------------- | -------------------------------------- |
| `AlbumCard`                            | Albums         | `lib/components/albums`                |
| `CreateAlbumModal`                     | Albums         | `lib/components/albums`                |
| `EditAlbumModal`                       | Albums         | `lib/components/albums`                |
| `StatCard`                             | Analytics      | `lib/components/analytics`             |
| `UsageChart`                           | Analytics      | `lib/components/analytics`             |
| `BarChart`                             | Charts         | `lib/components/charts`                |
| `CalendarHeatmap`                      | Charts         | `lib/components/charts`                |
| `CountriesCell`                        | Charts         | `lib/components/charts/table-cells`    |
| `DonutChart`                           | Charts         | `lib/components/charts`                |
| `DualAxisChart`                        | Charts         | `lib/components/charts`                |
| `ImageInfoCell`                        | Charts         | `lib/components/charts/table-cells`    |
| `MetricCard`                           | Charts         | `lib/components/charts`                |
| `MiniBarChart`                         | Charts         | `lib/components/charts`                |
| `MiniDonutChart`                       | Charts         | `lib/components/charts`                |
| `SankeyChart`                          | Charts         | `lib/components/charts`                |
| `SparkBar`                             | Charts         | `lib/components/charts`                |
| `StatsCell`                            | Charts         | `lib/components/charts/table-cells`    |
| `TopImagesTable`                       | Charts         | `lib/components/charts`                |
| `TrendCell`                            | Charts         | `lib/components/charts/table-cells`    |
| `VariantsCountriesCell`                | Charts         | `lib/components/charts/table-cells`    |
| `VariantUsageChart`                    | Charts         | `lib/components/charts`                |
| `WorldMap`                             | Charts         | `lib/components/charts`                |
| `FeatureLockedNotice`                  | Common         | `lib/components/common`                |
| `AlbumsSection`                        | Dashboard      | `lib/components/dashboard`             |
| `CollapsibleSection`                   | Dashboard      | `lib/components/dashboard`             |
| `FavouritesSection`                    | Dashboard      | `lib/components/dashboard`             |
| `QuickUploadSection`                   | Dashboard      | `lib/components/dashboard`             |
| `RecentsSection`                       | Dashboard      | `lib/components/dashboard`             |
| `SearchSection`                        | Dashboard      | `lib/components/dashboard`             |
| `UsageLimitAlert`                      | Dashboard      | `lib/components/dashboard`             |
| `DataCard`                             | Data           | `lib/components/data`                  |
| `StatusAlert`                          | Data           | `lib/components/data`                  |
| `APIKeyCard`                           | Data Sync      | `lib/components/data-sync/api-keys`    |
| `APIKeysIntro`                         | Data Sync      | `lib/components/data-sync/api-keys`    |
| `APIKeysWrapper`                       | Data Sync      | `lib/components/data-sync`             |
| `CreateAPIKeyModal`                    | Data Sync      | `lib/components/data-sync/api-keys`    |
| `CreateWebhookModal`                   | Data Sync      | `lib/components/data-sync/webhooks`    |
| `S3ConfigForm`                         | Data Sync      | `lib/components/data-sync/s3-backup`   |
| `S3ConfigWrapper`                      | Data Sync      | `lib/components/data-sync`             |
| `S3SyncStatus`                         | Data Sync      | `lib/components/data-sync/s3-backup`   |
| `WebhookCard`                          | Data Sync      | `lib/components/data-sync/webhooks`    |
| `WebhooksWrapper`                      | Data Sync      | `lib/components/data-sync`             |
| `CropOverlay`                          | Editor         | `lib/components/editor`                |
| `EditorSidebar`                        | Editor         | `lib/components/editor`                |
| `EditorToolbar`                        | Editor         | `lib/components/editor`                |
| `ImageEditorModal`                     | Editor         | `lib/components/editor`                |
| `QuickActionsPanel`                    | Editor         | `lib/components/editor`                |
| `ColorSelector`                        | Form           | `lib/components/form`                  |
| `Input`                                | Form           | `lib/components/form`                  |
| `LicenseSelect`                        | Form           | `lib/components/form`                  |
| `Select`                               | Form           | `lib/components/form`                  |
| `TagInput`                             | Form           | `lib/components/form`                  |
| `Textarea`                             | Form           | `lib/components/form`                  |
| `APISection`                           | Home           | `lib/components/home`                  |
| `CloudflareSection`                    | Home           | `lib/components/home`                  |
| `CoreFeaturesSection`                  | Home           | `lib/components/home`                  |
| `CTASection`                           | Home           | `lib/components/home`                  |
| `DataOwnershipSection`                 | Home           | `lib/components/home`                  |
| `DeploymentSection`                    | Home           | `lib/components/home`                  |
| `FAQSection`                           | Home           | `lib/components/home`                  |
| `FeaturesTimeline`                     | Home           | `lib/components/home`                  |
| `HeroSection`                          | Home           | `lib/components/home`                  |
| `LoginWelcomeInfo`                     | Home           | `lib/components/home`                  |
| `PricingSection`                       | Home           | `lib/components/home`                  |
| `StatsSection`                         | Home           | `lib/components/home`                  |
| `TechSpecsSection`                     | Home           | `lib/components/home`                  |
| `TestimonialsSection`                  | Home           | `lib/components/home`                  |
| `WebUISection`                         | Home           | `lib/components/home`                  |
| `AIAnalysisSection`                    | Image Details  | `lib/components/image-details`         |
| `CustomVariantBuilder`                 | Image Details  | `lib/components/image-details`         |
| `EmbedCodesSection`                    | Image Details  | `lib/components/image-details`         |
| `EncryptionSection`                    | Image Details  | `lib/components/image-details`         |
| `ExifViewer`                           | Image Details  | `lib/components/image-details`         |
| `ExpirationSection`                    | Image Details  | `lib/components/image-details`         |
| `FormatUsageChart`                     | Image Details  | `lib/components/image-details/stats`   |
| `ImageDetailsSection`                  | Image Details  | `lib/components/image-details`         |
| `ImagePreview`                         | Image Details  | `lib/components/image-details`         |
| `ImageStatsSection`                    | Image Details  | `lib/components/image-details`         |
| `ImageStatusBadges`                    | Image Details  | `lib/components/image-details`         |
| `LicenseSection`                       | Image Details  | `lib/components/image-details`         |
| `SaveCustomVariantModal`               | Image Details  | `lib/components/image-details`         |
| `VariantsList`                         | Image Details  | `lib/components/image-details`         |
| `ImageLookupCard`                      | Image Embed    | `lib/components/image-embed`           |
| `ImagePreview`                         | Image Embed    | `lib/components/image-embed`           |
| `DecryptionAnimation`                  | Image Viewer   | `lib/components/image-viewer`          |
| `ImageActionToolbar`                   | Image Viewer   | `lib/components/image-viewer`          |
| `ImageContainer`                       | Image Viewer   | `lib/components/image-viewer`          |
| `ImageViewerSkeleton`                  | Image Viewer   | `lib/components/image-viewer`          |
| `MoveImageModal`                       | Image Viewer   | `lib/components/image-viewer`          |
| `BulkActionsToolbar`                   | Images         | `lib/components/images`                |
| `BulkTagsModal`                        | Images         | `lib/components/images`                |
| `EditImageModal`                       | Images         | `lib/components/images`                |
| `ImageCard`                            | Images         | `lib/components/images`                |
| `ImageDetailsList`                     | Images         | `lib/components/images`                |
| `ImageGrid`                            | Images         | `lib/components/images`                |
| `ImageSearchSortHead`                  | Images         | `lib/components/images`                |
| `ImagesViewContainer`                  | Images         | `lib/components/images`                |
| `Pagination`                           | Images         | `lib/components/images`                |
| `ReplaceImageModal`                    | Images         | `lib/components/images`                |
| `TagChip`                              | Images         | `lib/components/images`                |
| `AppSidebar`                           | Layout         | `lib/components/layout`                |
| `Footer`                               | Layout         | `lib/components/layout`                |
| `LanguageSwitcher`                     | Layout         | `lib/components/layout`                |
| `Navbar`                               | Layout         | `lib/components/layout`                |
| `SectionNav`                           | Layout         | `lib/components/layout`                |
| `SidebarNav`                           | Layout         | `lib/components/layout`                |
| `ThemeSwitcher`                        | Layout         | `lib/components/layout`                |
| `ErrorBoundary`                        | Other          | `lib/components`                       |
| `KeyboardShortcuts`                    | Other          | `lib/components`                       |
| `PageMeta`                             | Other          | `lib/components`                       |
| `AboutPixelflareSection`               | Public Profile | `lib/components/public-profile`        |
| `EncryptedImageAccessForm`             | Public Profile | `lib/components/public-profile`        |
| `EncryptedImagePlaceholder`            | Public Profile | `lib/components/public-profile`        |
| `ImageActionBar`                       | Public Profile | `lib/components/public-profile`        |
| `ImageDetailsPanel`                    | Public Profile | `lib/components/public-profile`        |
| `KeyboardShortcutsLegend`              | Public Profile | `lib/components/public-profile`        |
| `LoggedInPublicDashboard`              | Public Profile | `lib/components/public-profile`        |
| `MoreByAuthor`                         | Public Profile | `lib/components/public-profile`        |
| `ProfileHeader`                        | Public Profile | `lib/components/public-profile`        |
| `PublicAlbums`                         | Public Profile | `lib/components/public-profile`        |
| `PublicImageCard`                      | Public Profile | `lib/components/public-profile`        |
| `PublicImages`                         | Public Profile | `lib/components/public-profile`        |
| `PublicProfileIntro`                   | Public Profile | `lib/components/public-profile`        |
| `ShareSection`                         | Public Profile | `lib/components/public-profile`        |
| `UserSearchCard`                       | Public Profile | `lib/components/public-profile`        |
| `/`                                    | Routes         | `routes`                               |
| `/ (error)`                            | Routes         | `routes`                               |
| `/ (layout)`                           | Routes         | `routes`                               |
| `/about`                               | Routes         | `routes/about`                         |
| `/about/features`                      | Routes         | `routes/about/features`                |
| `/about/pricing`                       | Routes         | `routes/about/pricing`                 |
| `/app`                                 | Routes         | `routes/app`                           |
| `/app (layout)`                        | Routes         | `routes/app`                           |
| `/app/albums`                          | Routes         | `routes/app/albums`                    |
| `/app/albums/[album]`                  | Routes         | `routes/app/albums/[album]`            |
| `/app/albums/[album] (error)`          | Routes         | `routes/app/albums/[album]`            |
| `/app/albums/[album]/[filename]`       | Routes         | `routes/app/albums/[album]/[filename]` |
| `/app/data`                            | Routes         | `routes/app/data`                      |
| `/app/favourites`                      | Routes         | `routes/app/favourites`                |
| `/app/images`                          | Routes         | `routes/app/images`                    |
| `/app/recycle-bin`                     | Routes         | `routes/app/recycle-bin`               |
| `/app/search`                          | Routes         | `routes/app/search`                    |
| `/app/settings`                        | Routes         | `routes/app/settings`                  |
| `/app/settings (layout)`               | Routes         | `routes/app/settings`                  |
| `/app/settings/account`                | Routes         | `routes/app/settings/account`          |
| `/app/settings/api-keys`               | Routes         | `routes/app/settings/api-keys`         |
| `/app/settings/appearance`             | Routes         | `routes/app/settings/appearance`       |
| `/app/settings/audit-log`              | Routes         | `routes/app/settings/audit-log`        |
| `/app/settings/custom-domain`          | Routes         | `routes/app/settings/custom-domain`    |
| `/app/settings/deletion-tools`         | Routes         | `routes/app/settings/deletion-tools`   |
| `/app/settings/embed-settings`         | Routes         | `routes/app/settings/embed-settings`   |
| `/app/settings/encryption`             | Routes         | `routes/app/settings/encryption`       |
| `/app/settings/info`                   | Routes         | `routes/app/settings/info`             |
| `/app/settings/profile`                | Routes         | `routes/app/settings/profile`          |
| `/app/settings/s3-backup`              | Routes         | `routes/app/settings/s3-backup`        |
| `/app/settings/status`                 | Routes         | `routes/app/settings/status`           |
| `/app/settings/upload-settings`        | Routes         | `routes/app/settings/upload-settings`  |
| `/app/settings/usage`                  | Routes         | `routes/app/settings/usage`            |
| `/app/settings/webhooks`               | Routes         | `routes/app/settings/webhooks`         |
| `/app/stats`                           | Routes         | `routes/app/stats`                     |
| `/app/stats/activity`                  | Routes         | `routes/app/stats/activity`            |
| `/app/stats/albums`                    | Routes         | `routes/app/stats/albums`              |
| `/app/stats/countries`                 | Routes         | `routes/app/stats/countries`           |
| `/app/stats/countries/[code]`          | Routes         | `routes/app/stats/countries/[code]`    |
| `/app/stats/flows`                     | Routes         | `routes/app/stats/flows`               |
| `/app/stats/images`                    | Routes         | `routes/app/stats/images`              |
| `/app/stats/referrers`                 | Routes         | `routes/app/stats/referrers`           |
| `/app/stats/referrers/[host]`          | Routes         | `routes/app/stats/referrers/[host]`    |
| `/app/stats/requests`                  | Routes         | `routes/app/stats/requests`            |
| `/app/stats/storage`                   | Routes         | `routes/app/stats/storage`             |
| `/app/stats/variants`                  | Routes         | `routes/app/stats/variants`            |
| `/app/tags`                            | Routes         | `routes/app/tags`                      |
| `/app/tags/[tag]`                      | Routes         | `routes/app/tags/[tag]`                |
| `/app/upload`                          | Routes         | `routes/app/upload`                    |
| `/docs`                                | Routes         | `routes/docs`                          |
| `/i`                                   | Routes         | `routes/i`                             |
| `/i (layout)`                          | Routes         | `routes/i`                             |
| `/login`                               | Routes         | `routes/login`                         |
| `/u`                                   | Routes         | `routes/u`                             |
| `/u (layout)`                          | Routes         | `routes/u`                             |
| `/u/[user]`                            | Routes         | `routes/u/[user]`                      |
| `/u/[user] (error)`                    | Routes         | `routes/u/[user]`                      |
| `/u/[user]/[album]`                    | Routes         | `routes/u/[user]/[album]`              |
| `/u/[user]/[album] (error)`            | Routes         | `routes/u/[user]/[album]`              |
| `/u/[user]/[album]/[filename]`         | Routes         | `routes/u/[user]/[album]/[filename]`   |
| `/u/[user]/[album]/[filename] (error)` | Routes         | `routes/u/[user]/[album]/[filename]`   |
| `RecentSearches`                       | Search         | `lib/components/search`                |
| `SearchBar`                            | Search         | `lib/components/search`                |
| `SearchFilters`                        | Search         | `lib/components/search`                |
| `SearchResults`                        | Search         | `lib/components/search`                |
| `AccessibilitySettings`                | Settings       | `lib/components/settings`              |
| `AppInfoCard`                          | Settings       | `lib/components/settings/status`       |
| `AppStatusCard`                        | Settings       | `lib/components/settings/status`       |
| `AuthenticationMethodCard`             | Settings       | `lib/components/settings/account`      |
| `CheckoutAlert`                        | Settings       | `lib/components/settings/billing`      |
| `CloudflareStatusCard`                 | Settings       | `lib/components/settings/status`       |
| `ComingSoonAlert`                      | Settings       | `lib/components/settings`              |
| `CustomDomainGuide`                    | Settings       | `lib/components/settings`              |
| `CustomDomainManager`                  | Settings       | `lib/components/settings`              |
| `CustomLicenseManager`                 | Settings       | `lib/components/settings`              |
| `DangerZoneCard`                       | Settings       | `lib/components/settings/account`      |
| `DeleteAccountCard`                    | Settings       | `lib/components/settings/deletion`     |
| `DeleteImagesCard`                     | Settings       | `lib/components/settings/deletion`     |
| `DeletionIntroCard`                    | Settings       | `lib/components/settings/deletion`     |
| `EmbedFormatsSettings`                 | Settings       | `lib/components/settings`              |
| `EmbedUrlSettings`                     | Settings       | `lib/components/settings`              |
| `EncryptionGuide`                      | Settings       | `lib/components/settings`              |
| `EncryptionStatus`                     | Settings       | `lib/components/settings`              |
| `ExportKeyBundle`                      | Settings       | `lib/components/settings`              |
| `FeaturesCard`                         | Settings       | `lib/components/settings/status`       |
| `HomepageSectionsSettings`             | Settings       | `lib/components/settings`              |
| `ImageViewEmbedSettings`               | Settings       | `lib/components/settings`              |
| `ImageViewSettings`                    | Settings       | `lib/components/settings`              |
| `InvoiceTable`                         | Settings       | `lib/components/settings/billing`      |
| `KeyRotation`                          | Settings       | `lib/components/settings`              |
| `LanguageSelector`                     | Settings       | `lib/components/settings`              |
| `LoginPageButtons`                     | Settings       | `lib/components/settings/account`      |
| `OptionButton`                         | Settings       | `lib/components/settings`              |
| `PastDueAlert`                         | Settings       | `lib/components/settings/billing`      |
| `PaymentMethodDisplay`                 | Settings       | `lib/components/settings/billing`      |
| `PlanCard`                             | Settings       | `lib/components/settings/billing`      |
| `PlanStatusBadge`                      | Settings       | `lib/components/settings/billing`      |
| `ProfileInformationCard`               | Settings       | `lib/components/settings/profile`      |
| `ProfileVisibilityCard`                | Settings       | `lib/components/settings/profile`      |
| `PublicProfileEditor`                  | Settings       | `lib/components/settings/account`      |
| `QuotaCard`                            | Settings       | `lib/components/settings/billing`      |
| `SavedVariantsSettings`                | Settings       | `lib/components/settings`              |
| `ScheduledTasksCard`                   | Settings       | `lib/components/settings/status`       |
| `SettingsCard`                         | Settings       | `lib/components/settings`              |
| `SettingsSearch`                       | Settings       | `lib/components/settings`              |
| `SettingsSelect`                       | Settings       | `lib/components/settings`              |
| `SettingsSidebar`                      | Settings       | `lib/components/settings`              |
| `SponsorBanner`                        | Settings       | `lib/components/settings/billing`      |
| `SubscriptionDetailsCard`              | Settings       | `lib/components/settings/billing`      |
| `ThemeSelector`                        | Settings       | `lib/components/settings`              |
| `ToggleSetting`                        | Settings       | `lib/components/settings`              |
| `UpgradeSponsorCard`                   | Settings       | `lib/components/settings`              |
| `UserConnectionCard`                   | Settings       | `lib/components/settings/status`       |
| `AlbumGridSkeleton`                    | Skeletons      | `lib/components/skeletons`             |
| `ImageDetailSkeleton`                  | Skeletons      | `lib/components/skeletons`             |
| `ProfileSkeleton`                      | Skeletons      | `lib/components/skeletons`             |
| `ActivityTimelineChart`                | Stats          | `lib/components/stats`                 |
| `BandwidthEfficiency`                  | Stats          | `lib/components/stats`                 |
| `BandwidthEfficiencyCard`              | Stats          | `lib/components/stats`                 |
| `BandwidthOptimizationPanel`           | Stats          | `lib/components/stats/variants`        |
| `CollapsibleSection`                   | Stats          | `lib/components/stats`                 |
| `CountryList`                          | Stats          | `lib/components/stats`                 |
| `CountryTimelineChart`                 | Stats          | `lib/components/stats`                 |
| `DynamicVariantsSection`               | Stats          | `lib/components/stats/variants`        |
| `FormatAnalysisSection`                | Stats          | `lib/components/stats`                 |
| `FormatComparisonTable`                | Stats          | `lib/components/stats`                 |
| `FormatDistributionDonut`              | Stats          | `lib/components/stats`                 |
| `FormatMetricsCards`                   | Stats          | `lib/components/stats`                 |
| `GeographicDistribution`               | Stats          | `lib/components/stats`                 |
| `MetricsOverview`                      | Stats          | `lib/components/stats`                 |
| `MiniBandwidthChart`                   | Stats          | `lib/components/stats`                 |
| `MiniCountryChart`                     | Stats          | `lib/components/stats`                 |
| `MiniRequestsChart`                    | Stats          | `lib/components/stats`                 |
| `MiniStatCard`                         | Stats          | `lib/components/stats`                 |
| `MiniStatsOverview`                    | Stats          | `lib/components/stats`                 |
| `PeriodSelector`                       | Stats          | `lib/components/stats`                 |
| `PresetVariantGrid`                    | Stats          | `lib/components/stats/variants`        |
| `ReferrerDomainList`                   | Stats          | `lib/components/stats`                 |
| `ReferrerTimelineChart`                | Stats          | `lib/components/stats`                 |
| `RequestsFlowDiagram`                  | Stats          | `lib/components/stats`                 |
| `StackedBarChart`                      | Stats          | `lib/components/stats`                 |
| `StorageGrowthChart`                   | Stats          | `lib/components/stats`                 |
| `TopAlbumsTable`                       | Stats          | `lib/components/stats`                 |
| `TopCountriesSection`                  | Stats          | `lib/components/stats`                 |
| `TopImagesSection`                     | Stats          | `lib/components/stats`                 |
| `TopReferrersSection`                  | Stats          | `lib/components/stats`                 |
| `TrafficChart`                         | Stats          | `lib/components/stats`                 |
| `TrafficDetail`                        | Stats          | `lib/components/stats`                 |
| `VariantBandwidthChart`                | Stats          | `lib/components/stats`                 |
| `VariantBreakdownTable`                | Stats          | `lib/components/stats/variants`        |
| `VariantComparisonChart`               | Stats          | `lib/components/stats/variants`        |
| `VariantStatsOverview`                 | Stats          | `lib/components/stats/variants`        |
| `VariantUsageTimeline`                 | Stats          | `lib/components/stats/variants`        |
| `TagCard`                              | Tags           | `lib/components/tags`                  |
| `TagModal`                             | Tags           | `lib/components/tags`                  |
| `Breadcrumb`                           | UI             | `lib/components/ui`                    |
| `ConfirmDialog`                        | UI             | `lib/components/ui`                    |
| `ContextMenu`                          | UI             | `lib/components/ui`                    |
| `CopyInput`                            | UI             | `lib/components/ui`                    |
| `EmptyState`                           | UI             | `lib/components/ui`                    |
| `FavouriteButton`                      | UI             | `lib/components/ui`                    |
| `GithubIcon`                           | UI             | `lib/components/ui`                    |
| `InlineAlert`                          | UI             | `lib/components/ui`                    |
| `LoadingSpinner`                       | UI             | `lib/components/ui`                    |
| `Modal`                                | UI             | `lib/components/ui`                    |
| `NotFound`                             | UI             | `lib/components/ui`                    |
| `ProgressiveImage`                     | UI             | `lib/components/ui`                    |
| `SegmentedControl`                     | UI             | `lib/components/ui`                    |
| `Select`                               | UI             | `lib/components/ui`                    |
| `ShareButtons`                         | UI             | `lib/components/ui`                    |
| `ShareModal`                           | UI             | `lib/components/ui`                    |
| `Skeleton`                             | UI             | `lib/components/ui`                    |
| `Toaster`                              | UI             | `lib/components/ui/Toast`              |
| `AlbumDropdown`                        | Upload         | `lib/components/upload`                |
| `BackgroundUploadToast`                | Upload         | `lib/components/upload`                |
| `CameraModal`                          | Upload         | `lib/components/upload`                |
| `CustomDropzone`                       | Upload         | `lib/components/upload`                |
| `FileUploadCard`                       | Upload         | `lib/components/upload`                |
| `ImageMetadataFields`                  | Upload         | `lib/components/upload`                |
| `ImportFromURLModal`                   | Upload         | `lib/components/upload`                |
| `UploadCompleteToast`                  | Upload         | `lib/components/upload`                |
| `UploadFooter`                         | Upload         | `lib/components/upload`                |
| `UploadProgressList`                   | Upload         | `lib/components/upload`                |
| `UploadSettings`                       | Upload         | `lib/components/upload`                |

---

**Source:** `packages/frontend/src`
