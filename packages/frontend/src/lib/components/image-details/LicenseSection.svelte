<script lang="ts">
  import { onMount } from 'svelte';
  import ExifReader from 'exifreader';
  import { Scale, User, BadgeInfo, FileCheck } from '@lucide/svelte';
  import { LICENSES, isCustomLicenseKey, parseCustomLicenseId } from '@pixflare/config';
  import type { LicenseMetadata } from '@pixflare/config';
  import { licenseStore } from '$lib/stores/library-state/licenses.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();

  // Embedded license data read from the image file's XMP/IPTC metadata
  interface EmbeddedLicense {
    rights?: string;
    usageTerms?: string;
    webStatement?: string;
    creator?: string;
    credit?: string;
    marked?: string;
  }

  let embedded = $state<EmbeddedLicense | null>(null);
  let embeddedLoading = $state(true);

  onMount(async () => {
    if (image.status.is_encrypted) {
      embeddedLoading = false;
      return;
    }

    try {
      const tags = await ExifReader.load(image.urls.default);
      const data: EmbeddedLicense = {};

      // ExifReader strips namespace prefixes: dc:rights -> rights, xmpRights:UsageTerms -> UsageTerms
      const rights = tags.rights?.description ?? tags.Copyright?.description;
      const usageTerms = tags.UsageTerms?.description;
      const webStatement = tags.WebStatement?.description;
      const byLine = tags['By-line'];
      const byLineDesc =
        byLine && 'description' in byLine && typeof byLine.description === 'string'
          ? byLine.description
          : undefined;
      const creator = tags.creator?.description ?? tags.Artist?.description ?? byLineDesc;
      const credit = tags.Credit?.description;
      const marked = tags.Marked?.description;

      if (rights) data.rights = rights;
      if (usageTerms) data.usageTerms = usageTerms;
      if (webStatement) data.webStatement = webStatement;
      if (creator) data.creator = creator;
      if (credit && credit !== creator) data.credit = credit;
      if (marked) data.marked = marked;

      if (Object.keys(data).length > 0) embedded = data;
    } catch {
      // Silently ignore — embedded data is supplementary
    } finally {
      embeddedLoading = false;
    }
  });

  // Resolve license info from the image record (preset or custom)
  const licenseInfo = $derived.by(() => {
    const key = image.license;
    if (!key || key === 'none') return null;

    if (isCustomLicenseKey(key)) {
      const id = parseCustomLicenseId(key);
      const custom = licenseStore.customLicenses.find((l) => l.id === id);
      if (!custom) return null;
      return {
        name: custom.name,
        fullName: null as string | null,
        description: null as string | null,
        usageTerms: null as string | null,
        spdxIdentifier: custom.spdx_identifier,
        copyrightNotice: custom.copyright_notice,
        author: custom.author,
        attributionRequired: custom.attribution_required,
        commercialUse: custom.commercial_use,
        derivativesAllowed: custom.derivatives_allowed,
        shareAlike: custom.share_alike,
        webStatementUrl: null as string | null,
      };
    }

    const preset = LICENSES.find((l) => l.key === key);
    if (!preset) return null;
    const meta: LicenseMetadata | undefined = preset.metadata;
    return {
      name: preset.name,
      fullName: meta?.fullName ?? null,
      description: preset.description,
      usageTerms: meta?.usageTerms ?? null,
      spdxIdentifier: meta?.spdxIdentifier ?? null,
      copyrightNotice: null as string | null,
      author: null as string | null,
      attributionRequired: meta?.attributionRequired ?? false,
      commercialUse: meta?.commercialUse ?? true,
      derivativesAllowed: meta?.derivativesAllowed ?? true,
      shareAlike: meta?.shareAlike ?? false,
      webStatementUrl: meta?.webStatementUrl ?? null,
    };
  });

  const isLoading = $derived(
    (isCustomLicenseKey(image.license) && licenseStore.loading && !licenseStore.loaded) ||
      embeddedLoading
  );

  // Show the card if we have license info or embedded data
  const shouldShow = $derived(!isLoading && (licenseInfo !== null || embedded !== null));
</script>

{#if isLoading}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <div class="flex items-center gap-2">
        <div class="skeleton h-5 w-5 rounded"></div>
        <div class="skeleton h-5 w-20"></div>
      </div>
      <div class="mt-3 space-y-2">
        <div class="skeleton h-4 w-3/4"></div>
        <div class="skeleton h-4 w-1/2"></div>
        <div class="flex gap-2 mt-2">
          <div class="skeleton h-5 w-20 rounded-full"></div>
          <div class="skeleton h-5 w-24 rounded-full"></div>
        </div>
      </div>
    </div>
  </div>
{:else if shouldShow}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title text-base gap-2">
        <Scale class="w-4 h-4 opacity-70" />
        {t(m.image_license_title)}
      </h2>

      {#if licenseInfo}
        <div class="space-y-2 text-sm">
          <div class="flex items-center justify-between gap-2">
            <span class="font-medium">{licenseInfo.name}</span>
            {#if licenseInfo.spdxIdentifier}
              <span class="badge badge-sm badge-soft shrink-0">{licenseInfo.spdxIdentifier}</span>
            {/if}
          </div>

          {#if licenseInfo.fullName && licenseInfo.fullName !== licenseInfo.name}
            <p class="text-xs">{licenseInfo.fullName}</p>
          {/if}

          {#if licenseInfo.description}
            <p class="text-xs">{licenseInfo.description}</p>
          {/if}

          {#if licenseInfo.usageTerms}
            <p class="text-xs italic opacity-60">{licenseInfo.usageTerms}</p>
          {/if}

          {#if licenseInfo.webStatementUrl}
            <a
              href={licenseInfo.webStatementUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary text-xs"
            >
              {licenseInfo.webStatementUrl}
            </a>
          {/if}

          {#if licenseInfo.author}
            <p class="flex items-center gap-2 opacity-70 text-xs">
              <User class="w-3.5 h-3.5 shrink-0" />
              {licenseInfo.author}
            </p>
          {/if}

          {#if licenseInfo.copyrightNotice}
            <p class="flex items-center gap-2 opacity-70 text-xs">
              <BadgeInfo class="w-3.5 h-3.5 shrink-0" />
              {licenseInfo.copyrightNotice}
            </p>
          {/if}

          <div class="flex gap-2 mt-2 flex-wrap">
            <span
              class="badge badge-xs cursor-help"
              class:badge-success={licenseInfo.commercialUse}
              class:badge-error={!licenseInfo.commercialUse}
              use:tooltip={t(m.settings_customLicenses_commercialTooltip)}
            >
              {licenseInfo.commercialUse
                ? t(m.settings_customLicenses_commercial)
                : t(m.settings_customLicenses_nonCommercial)}
            </span>
            <span
              class="badge badge-xs cursor-help"
              class:badge-success={licenseInfo.derivativesAllowed}
              class:badge-error={!licenseInfo.derivativesAllowed}
              use:tooltip={t(m.settings_customLicenses_derivativesTooltip)}
            >
              {licenseInfo.derivativesAllowed
                ? t(m.settings_customLicenses_derivatives)
                : t(m.settings_customLicenses_noDerivatives)}
            </span>
            {#if licenseInfo.attributionRequired}
              <span
                class="badge badge-xs badge-warning cursor-help"
                use:tooltip={t(m.settings_customLicenses_attributionTooltip)}
              >
                {t(m.settings_customLicenses_attribution)}
              </span>
            {/if}
            {#if licenseInfo.shareAlike}
              <span
                class="badge badge-xs badge-info cursor-help"
                use:tooltip={t(m.settings_customLicenses_shareAlikeTooltip)}
              >
                {t(m.settings_customLicenses_shareAlike)}
              </span>
            {/if}
          </div>
        </div>
      {/if}

      {#if embedded}
        <div class="border-t border-base-100 mt-1 bg-base-300 p-4 rounded shadow-md">
          <div class="flex items-center gap-2 mb-2">
            <FileCheck class="w-3.5 h-3.5 opacity-70" />
            <span class="text-xs font-medium opacity-70">{t(m.image_license_embedded)}</span>
          </div>
          <dl class="space-y-1.5 text-xs">
            {#if embedded.rights}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_copyright)}</dt>
                <dd class="text-right">{embedded.rights}</dd>
              </div>
            {/if}
            {#if embedded.usageTerms}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_usageTerms)}</dt>
                <dd class="text-right">{embedded.usageTerms}</dd>
              </div>
            {/if}
            {#if embedded.creator}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_author)}</dt>
                <dd class="text-right">{embedded.creator}</dd>
              </div>
            {/if}
            {#if embedded.credit && embedded.credit !== embedded.creator}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_credit)}</dt>
                <dd class="text-right">{embedded.credit}</dd>
              </div>
            {/if}
            {#if embedded.webStatement}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_webStatement)}</dt>
                <dd class="text-right">
                  <a
                    href={embedded.webStatement}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    {embedded.webStatement}
                  </a>
                </dd>
              </div>
            {/if}
            {#if embedded.marked}
              <div class="flex justify-between gap-4">
                <dt class="opacity-60">{t(m.image_license_copyrighted)}</dt>
                <dd>{embedded.marked}</dd>
              </div>
            {/if}
          </dl>
        </div>
      {/if}
    </div>
  </div>
{/if}
