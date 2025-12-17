<script lang="ts">
  import { onMount } from 'svelte';
  import ExifReader from 'exifreader';
  import {
    Camera,
    MapPin,
    Calendar,
    Info,
    ShieldCheck,
    ShieldAlert,
    Aperture,
    ScanEye,
  } from 'lucide-svelte';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();

  type ExifData = Record<string, { description?: string; value?: unknown }>;

  let loading = $state(true);
  let exifData = $state<ExifData | null>(null);
  let error = $state<string | null>(null);

  const isEncrypted = $derived(
    image.status && 'is_encrypted' in image.status && image.status.is_encrypted
  );

  onMount(async () => {
    if (isEncrypted) {
      loading = false;
      return;
    }

    try {
      // Extract all available EXIF data
      const tags = await ExifReader.load(image.urls.default);
      if (tags && Object.keys(tags).length > 0) {
        exifData = tags;
      }
    } catch (err) {
      console.warn('Failed to extract EXIF data:', err);
      error = 'Unable to read metadata';
    } finally {
      loading = false;
    }
  });

  // Parse EXIF date format (YYYY:MM:DD HH:MM:SS) to JavaScript Date
  function parseExifDate(dateStr: string): Date | null {
    if (!dateStr || typeof dateStr !== 'string') return null;
    try {
      // EXIF format: "2024:10:30 09:38:46"
      // Convert to ISO format: "2024-10-30T09:38:46"
      const isoFormat = dateStr.replace(/^(\d{4}):(\d{2}):(\d{2}) /, '$1-$2-$3T');
      const date = new Date(isoFormat);
      return isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }

  // Format shutter speed for display
  function formatShutterSpeed(value: number): string {
    if (value >= 1) return `${value}s`;
    const reciprocal = Math.round(1 / value);
    return `1/${reciprocal}s`;
  }

  // Format GPS coordinates
  function formatGPS(lat: number, lon: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lonDir = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(6)}° ${latDir}, ${Math.abs(lon).toFixed(6)}° ${lonDir}`;
  }

  // Helper to get tag value
  function getTagValue(tag: { description?: string; value?: unknown } | undefined): string | null {
    if (!tag) return null;
    return (tag.description ?? tag.value ?? null) as string | null;
  }

  // Group metadata into categories for display
  const categories = $derived.by(() => {
    if (!exifData) return null;

    const groups: Record<string, Record<string, string>> = {};

    // Camera & Lens Info
    const camera: Record<string, string> = {};
    const make = getTagValue(exifData.Make);
    const model = getTagValue(exifData.Model);
    const lensModel = getTagValue(exifData.LensModel);
    const lensMake = getTagValue(exifData.LensMake);

    if (make) camera['Make'] = make;
    if (model) camera['Model'] = model;
    if (lensModel) camera['Lens'] = lensModel;
    if (lensMake) camera['Lens Make'] = lensMake;
    if (Object.keys(camera).length > 0) groups['Camera'] = camera;

    // Exposure Settings
    const exposure: Record<string, string> = {};
    const iso = getTagValue(exifData.ISOSpeedRatings) || getTagValue(exifData.ISO);
    const fNumber = getTagValue(exifData.FNumber);
    const exposureTime = getTagValue(exifData.ExposureTime);
    const focalLength = getTagValue(exifData.FocalLength);
    const focalLength35 = getTagValue(exifData.FocalLengthIn35mmFormat);
    const exposureMode = getTagValue(exifData.ExposureMode);
    const whiteBalance = getTagValue(exifData.WhiteBalance);
    const exposureCompensation = getTagValue(exifData.ExposureCompensation);
    const meteringMode = getTagValue(exifData.MeteringMode);
    const lightSource = getTagValue(exifData.LightSource);
    const maxAperture = getTagValue(exifData.MaxApertureValue);

    if (iso) exposure['ISO'] = iso;
    if (fNumber) exposure['Aperture'] = `f/${fNumber}`;
    if (maxAperture && !fNumber) exposure['Max Aperture'] = `f/${maxAperture}`;
    if (exposureTime) {
      const timeValue = typeof exposureTime === 'string' ? parseFloat(exposureTime) : exposureTime;
      exposure['Shutter Speed'] = formatShutterSpeed(timeValue);
    }
    if (focalLength) {
      const focalValue = typeof focalLength === 'string' ? parseFloat(focalLength) : focalLength;
      exposure['Focal Length'] = `${focalValue}mm`;
    }
    if (focalLength35) exposure['Focal Length (35mm)'] = `${focalLength35}mm`;
    if (exposureCompensation !== null && exposureCompensation !== undefined) {
      const ev =
        typeof exposureCompensation === 'string'
          ? parseFloat(exposureCompensation)
          : exposureCompensation;
      exposure['Exposure Compensation'] = `${ev > 0 ? '+' : ''}${ev} EV`;
    }
    if (exposureMode !== null && exposureMode !== undefined) {
      const modes = ['Auto', 'Manual', 'Auto bracket'];
      exposure['Exposure Mode'] = modes[Number(exposureMode)] || exposureMode;
    }
    if (meteringMode !== null && meteringMode !== undefined) {
      const modes = [
        'Unknown',
        'Average',
        'Center-weighted',
        'Spot',
        'Multi-spot',
        'Pattern',
        'Partial',
      ];
      exposure['Metering Mode'] = modes[Number(meteringMode)] || meteringMode;
    }
    if (whiteBalance !== null && whiteBalance !== undefined) {
      exposure['White Balance'] = Number(whiteBalance) === 0 ? 'Auto' : 'Manual';
    }
    if (lightSource !== null && lightSource !== undefined) {
      const sources = [
        'Unknown',
        'Daylight',
        'Fluorescent',
        'Tungsten',
        'Flash',
        'Fine weather',
        'Cloudy',
        'Shade',
        'Daylight fluorescent',
        'Day white fluorescent',
        'Cool white fluorescent',
        'White fluorescent',
        'Standard light A',
        'Standard light B',
        'Standard light C',
        'D55',
        'D65',
        'D75',
        'D50',
        'ISO studio tungsten',
      ];
      exposure['Light Source'] = sources[Number(lightSource)] || lightSource;
    }
    if (Object.keys(exposure).length > 0) groups['Exposure'] = exposure;

    // Date & Time
    const datetime: Record<string, string> = {};
    const dateTimeOriginal = getTagValue(exifData.DateTimeOriginal);
    const createDate = getTagValue(exifData.CreateDate);
    const modifyDate = getTagValue(exifData.ModifyDate);

    if (dateTimeOriginal) {
      const parsed = parseExifDate(dateTimeOriginal);
      datetime['Taken'] = parsed ? parsed.toLocaleString() : dateTimeOriginal;
    }
    if (createDate && !dateTimeOriginal) {
      const parsed = parseExifDate(createDate);
      datetime['Created'] = parsed ? parsed.toLocaleString() : createDate;
    }
    if (modifyDate) {
      const parsed = parseExifDate(modifyDate);
      datetime['Modified'] = parsed ? parsed.toLocaleString() : modifyDate;
    }
    if (Object.keys(datetime).length > 0) groups['Date & Time'] = datetime;

    // GPS Location
    const gps: Record<string, string> = {};
    const latitude = getTagValue(exifData.GPSLatitude);
    const longitude = getTagValue(exifData.GPSLongitude);
    const altitude = getTagValue(exifData.GPSAltitude);

    if (latitude && longitude) {
      const lat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
      const lon = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
      gps['Coordinates'] = formatGPS(lat, lon);
      if (altitude) {
        const alt = typeof altitude === 'string' ? parseFloat(altitude) : altitude;
        gps['Altitude'] = `${alt.toFixed(1)}m`;
      }
    }
    if (Object.keys(gps).length > 0) groups['Location'] = gps;

    // Basic Image Info (JFIF/JPEG metadata) - excluding dimensions as they're shown in Details section
    const imageInfo: Record<string, string> = {};
    const bitsPerSample = getTagValue(exifData['Bits Per Sample']);
    const colorComponents = getTagValue(exifData['Color Components']);
    const xRes = getTagValue(exifData.XResolution);
    const yRes = getTagValue(exifData.YResolution);
    const resUnit = getTagValue(exifData['Resolution Unit']);
    const iccDesc = getTagValue(exifData['ICC Description']);
    const subsampling = getTagValue(exifData.Subsampling);

    if (bitsPerSample) imageInfo['Bit Depth'] = `${bitsPerSample}-bit`;
    if (colorComponents) imageInfo['Color Components'] = colorComponents;
    if (subsampling) imageInfo['Chroma Subsampling'] = subsampling;
    if (xRes && yRes && resUnit) {
      const unit = String(resUnit).toLowerCase();
      if (unit !== 'none' && unit !== '0') {
        imageInfo['Resolution'] = `${xRes} × ${yRes} ${unit === 'cm' ? 'dpcm' : 'dpi'}`;
      }
    }
    if (iccDesc) imageInfo['Color Profile'] = iccDesc;
    if (Object.keys(imageInfo).length > 0) groups['Image Info'] = imageInfo;

    // Additional Info
    const additional: Record<string, string> = {};
    const software = getTagValue(exifData.Software);
    const copyright = getTagValue(exifData.Copyright);
    const artist = getTagValue(exifData.Artist);
    const flash = getTagValue(exifData.Flash);
    const orientation = getTagValue(exifData.Orientation);
    const colorSpace = getTagValue(exifData.ColorSpace);
    const fileType = getTagValue(exifData.FileType);
    const contrast = getTagValue(exifData.Contrast);
    const saturation = getTagValue(exifData.Saturation);
    const sharpness = getTagValue(exifData.Sharpness);
    const sceneType = getTagValue(exifData.SceneType);
    const subjectDistance = getTagValue(exifData.SubjectDistance);
    const digitalZoom = getTagValue(exifData.DigitalZoomRatio);

    if (fileType) additional['File Type'] = fileType.toUpperCase();
    if (software) additional['Software'] = software;
    if (copyright) additional['Copyright'] = copyright;
    if (artist) additional['Artist'] = artist;
    if (flash !== null && flash !== undefined) {
      additional['Flash'] = Number(flash) & 1 ? 'Fired' : 'Did not fire';
    }
    if (orientation) additional['Orientation'] = orientation;
    if (colorSpace !== null && colorSpace !== undefined) {
      additional['Color Space'] = Number(colorSpace) === 1 ? 'sRGB' : 'Uncalibrated';
    }
    if (contrast !== null && contrast !== undefined) {
      const levels = ['Normal', 'Soft', 'Hard'];
      additional['Contrast'] = levels[Number(contrast)] || contrast;
    }
    if (saturation !== null && saturation !== undefined) {
      const levels = ['Normal', 'Low', 'High'];
      additional['Saturation'] = levels[Number(saturation)] || saturation;
    }
    if (sharpness !== null && sharpness !== undefined) {
      const levels = ['Normal', 'Soft', 'Hard'];
      additional['Sharpness'] = levels[Number(sharpness)] || sharpness;
    }
    if (sceneType !== null && sceneType !== undefined) {
      additional['Scene Type'] = Number(sceneType) === 1 ? 'Directly photographed' : sceneType;
    }
    if (subjectDistance) {
      const dist =
        typeof subjectDistance === 'string' ? parseFloat(subjectDistance) : subjectDistance;
      additional['Subject Distance'] = `${dist.toFixed(2)}m`;
    }
    if (digitalZoom && Number(digitalZoom) !== 1) {
      additional['Digital Zoom'] = `${digitalZoom}x`;
    }
    if (Object.keys(additional).length > 0) groups['Additional'] = additional;

    return Object.keys(groups).length > 0 ? groups : null;
  });

  // Check if only basic/minimal metadata exists (metadata stripped)
  const isMetadataStripped = $derived.by(() => {
    if (!exifData) return false;

    // Sensitive metadata fields that should not be present if stripped
    const hasCameraInfo = exifData.Make || exifData.Model || exifData.LensModel;
    const hasExposureInfo =
      exifData.ISOSpeedRatings || exifData.ISO || exifData.FNumber || exifData.ExposureTime;
    const hasDateTime = exifData.DateTimeOriginal || exifData.CreateDate;
    const hasGPS = exifData.GPSLatitude || exifData.GPSLongitude;
    const hasSoftware = exifData.Software;
    const hasArtist = exifData.Artist || exifData.Copyright;

    // If none of the sensitive fields are present, metadata is stripped
    return (
      !hasCameraInfo && !hasExposureInfo && !hasDateTime && !hasGPS && !hasSoftware && !hasArtist
    );
  });

  type IconComponent = typeof Camera;
  const categoryIcons: Record<string, IconComponent> = {
    Camera: Camera,
    Exposure: Aperture,
    'Date & Time': Calendar,
    Location: MapPin,
    'Image Info': ScanEye,
    Additional: Info,
  };
</script>

{#if !loading && categories}
  <!-- Show full metadata details -->
  <div class="card bg-base-200 shadow-lg w-full">
    <div class="card-body">
      <h2 class="card-title">{t(m.image_exif)}</h2>

      {#if isMetadataStripped}
        <!-- Show success message when metadata is stripped -->
        <div class="alert alert-success alert-soft shadow-md h-fit w-full">
          <ShieldCheck />
          <div>
            <h3 class="font-bold">Privacy Protected</h3>
            <div class="text-sm">
              No sensitive metadata detected. Location, camera info, and dates have been removed.
            </div>
          </div>
        </div>
      {:else if categories}
        <!-- Show extracted EXIF data -->
        <div class="alert alert-warning alert-soft shadow-lg">
          <ShieldAlert />
          <div>
            <h3 class="font-bold">This image contains some EXIF data</h3>
            <div class="text-sm">
              To protect your privacy, consider stripping metadata before sharing images online.
            </div>
          </div>
        </div>
        <div class="space-y-4">
          {#each Object.entries(categories) as [category, fields] (category)}
            {@const Icon = categoryIcons[category] || Info}
            <div class="border-t border-base-300 pt-3 first:border-t-0 first:pt-0">
              <div class="flex items-center gap-2 mb-2">
                <Icon class="w-4 h-4 opacity-70" />
                <h3 class="font-semibold text-sm">{category}</h3>
              </div>
              <dl class="space-y-1.5 text-sm ml-6">
                {#each Object.entries(fields) as [key, value] (key)}
                  <div class="flex justify-between gap-4">
                    <dt class="opacity-70">{key}</dt>
                    <dd class="text-right font-medium">{value}</dd>
                  </div>
                {/each}
              </dl>
            </div>
          {/each}
        </div>
      {:else}
        <div class="text-center py-8 text-base-content/60">
          <div>
            <p>No EXIF metadata found</p>
          </div>
        </div>
      {/if}
    </div>
  </div>
{:else if loading}
  <div class="card bg-base-200 shadow-lg w-full">
    <div class="card-body">
      <h2 class="card-title">{t(m.image_exif)}</h2>
      <div class="flex items-center justify-center py-8">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    </div>
  </div>
{:else if error}
  <!-- Silently skip if metadata extraction fails -->
{/if}
