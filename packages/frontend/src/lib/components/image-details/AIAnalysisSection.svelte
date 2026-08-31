<script lang="ts">
  import {
    Tag,
    Palette,
    Image as ImageIcon,
    TriangleAlert,
    Sparkles,
    ChevronDown,
  } from '@lucide/svelte';
  import type { ImageResource, AIAnalysisResource } from '@pixflare/shared/types';
  import { getImageAI, analyzeImageAI } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { formatDateTime, copyToClipboard } from '$lib/utils/format';
  import toast from '$lib/components/ui/Toast';
  import { tooltip } from '$lib/actions/tooltip';
  import { slide } from 'svelte/transition';
  import { t, m } from '$lib/utils/language';
  import { isFormatSupportedForAI } from '@pixflare/config';

  const { image }: { image: ImageResource } = $props();

  let loading = $state(true);
  let analyzing = $state(false);
  let showMore = $state(false);
  let aiAnalysis = $state<AIAnalysisResource | null>(null);
  let error = $state<string | null>(null);
  let aiDisabled = $state(false);

  async function loadAIAnalysis() {
    loading = true;
    error = null;

    // Check if format is supported for AI analysis (skip GIF, SVG, HEIC, HEIF)
    if (!isFormatSupportedForAI(image.info?.content_type)) {
      aiDisabled = true;
      loading = false;
      return;
    }

    try {
      aiAnalysis = await getImageAI(image.id);
      if (
        !aiAnalysis ||
        (aiAnalysis.labels.length === 0 && !aiAnalysis.caption && !aiAnalysis.colors.length)
      ) {
        aiDisabled = true;
      }
    } catch (err: unknown) {
      const errorWithStatus = err as { status?: number };
      // Check if AI is disabled (we hide this section entirely)
      if (errorWithStatus.status === 503) {
        error = t(m.ai_analysis_disabled);
        aiDisabled = true;
        return;
      }
      // Check if AI not analyzed yet (we trigger analysis)
      if (errorWithStatus.status === 404) {
        error = t(m.ai_analysis_not_found);
        triggerAnalysis();
        return;
      }
      // Otherwise, it's an unspecified error, and we handle appropriately
      handleError(err, {
        operation: 'Load AI analysis',
        component: 'AIAnalysisSection',
      });
      error = err instanceof Error ? err.message : t(m.ai_analysis_load_failed);
    } finally {
      loading = false;
    }
  }

  async function triggerAnalysis() {
    analyzing = true;
    error = null;
    try {
      const analysis = await analyzeImageAI(image.id);
      aiAnalysis = analysis;
      toast.success(t(m.ai_analysis_completed), { duration: 0.5 });
    } catch (err) {
      handleError(err, {
        operation: 'Trigger AI analysis',
        component: 'AIAnalysisSection',
      });
      error = err instanceof Error ? err.message : t(m.ai_analysis_failed);
    } finally {
      analyzing = false;
    }
  }

  function capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  async function copyColor(color: { r: number; g: number; b: number }) {
    const rgb = `rgb(${color.r}, ${color.g}, ${color.b})`;
    try {
      await copyToClipboard(rgb);
      toast.success(t(m.ai_color_copied, { color: rgb }));
    } catch (err) {
      handleError(err, {
        operation: 'Copy color',
        component: 'AIAnalysisSection',
        toast: 'Failed to copy to clipboard',
      });
    }
  }

  loadAIAnalysis();
</script>

{#if !aiDisabled}
  <div class="card bg-base-200 shadow-lg w-full">
    <div class="card-body">
      <div class="flex items-center justify-between">
        <h2 class="card-title">{t(m.image_attributes)}</h2>
        {#if error && !analyzing}
          <button
            use:tooltip={{ text: t(m.ai_analyze_image), position: 'left' }}
            class="btn btn-circle btn-sm btn-secondary gap-2"
            onclick={triggerAnalysis}
            disabled={analyzing}
          >
            <Sparkles class="w-4 h-4" />
          </button>
        {/if}
      </div>
      <div class="space-y-4">
        {#if loading || analyzing}
          <div class="flex flex-col items-center gap-3 py-6">
            <div class="relative w-16 h-16">
              <div class="absolute inset-0 rounded-full bg-primary/20 blur-md animate-pulse"></div>
              <div
                class="absolute inset-2 rounded-full border-2 border-primary/40 animate-spin-slow"
              ></div>
              <div
                class="absolute inset-4 rounded-full bg-base-100 flex items-center justify-center shadow-lg"
              >
                <Sparkles class="w-6 h-6 text-primary animate-soft-pulse" />
              </div>
            </div>
            <p class="text-sm text-base-content/60 flex items-center gap-2">
              <span class="loading loading-dots loading-sm text-primary"></span>
              {t(m.ai_analyzing)}
            </p>
          </div>
        {:else if error}
          <div class="alert alert-warning alert-soft">
            <TriangleAlert class="w-5 h-5" />
            <div>
              <h4 class="font-semibold">{t(m.ai_no_attributes)}</h4>
              <p class="text-sm">{error}</p>
            </div>
          </div>
        {:else if aiAnalysis}
          <div class="space-y-4">
            <!-- Caption -->
            {#if aiAnalysis.caption}
              <div>
                <p class="text-sm font-medium opacity-60 mb-1 flex items-center gap-2">
                  <ImageIcon class="w-4 h-4 opacity-60" />
                  {t(m.image_ai_analysis)}
                </p>
                <p class="text-base">{aiAnalysis.caption}</p>
              </div>
            {/if}

            {#if showMore}
              <div transition:slide class="space-y-4">
                <!-- Labels -->
                {#if aiAnalysis.labels.length > 0}
                  <div>
                    <div class="flex items-center gap-2 mb-2">
                      <Tag class="w-4 h-4 opacity-60" />
                      <p class="text-sm font-medium opacity-60">{t(m.image_objects_detected)}</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                      {#each aiAnalysis.labels as label, i}
                        <div class="badge badge-lg gap-2">
                          <span>{capitalize(label)}</span>
                          {#if aiAnalysis.label_scores[i]}
                            <span class="opacity-60 text-xs">
                              {Math.round(aiAnalysis.label_scores[i] * 100)}%
                            </span>
                          {/if}
                        </div>
                      {/each}
                    </div>
                  </div>
                {/if}

                <!-- Dominant Colors Bar -->
                {#if aiAnalysis.colors.length > 0}
                  <div>
                    <div class="flex items-center gap-2 mb-2">
                      <Palette class="w-4 h-4 opacity-60" />
                      <p class="text-sm font-medium opacity-60">{t(m.image_colors)}</p>
                    </div>
                    <div class="flex rounded-lg h-4 border border-base-300">
                      {#each aiAnalysis.colors as color}
                        <button
                          class="transition-transform hover:scale-105 cursor-pointer"
                          style="background-color: rgb({color.r}, {color.g}, {color.b}); flex: {color.percentage}"
                          aria-label={t(m.aiAnalysis_copyColor)}
                          use:tooltip={{
                            text: `rgb(${color.r}, ${color.g}, ${color.b}) - ${color.percentage.toFixed(1)}%`,
                            position: 'top',
                          }}
                          onclick={() => copyColor(color)}
                        ></button>
                      {/each}
                    </div>
                  </div>
                {/if}

                <!-- NSFW Detection -->
                {#if aiAnalysis.nsfw_score !== null}
                  <div class="card bg-base-200">
                    <div class="card-body p-4">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                          <TriangleAlert class="w-4 h-4 opacity-60" />
                          <span class="text-sm font-medium">{t(m.aiAnalysis_nsfwDetection)}</span>
                        </div>
                        <div class="text-right">
                          <div
                            class="badge {aiAnalysis.nsfw_flagged
                              ? 'badge-warning'
                              : 'badge-success'}"
                          >
                            {aiAnalysis.nsfw_flagged ? t(m.ai_nsfw_flagged) : t(m.ai_nsfw_safe)}
                          </div>
                          <div class="text-xs opacity-60 mt-1">
                            {t(m.ai_nsfw_score)}: {(aiAnalysis.nsfw_score * 100).toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                {/if}

                <!-- Metadata -->
                <div class="text-xs opacity-60">
                  {t(m.ai_processed_with)}
                  <b>{aiAnalysis.model_version}</b>
                  {t(m.ai_in)} <b>{aiAnalysis.processing_time_ms}ms</b>
                  {t(m.ai_on)} <b>{formatDateTime(aiAnalysis.created_at)}</b>
                </div>
              </div>
            {/if}

            <!-- Show More Button -->
            <button
              class="btn btn-sm btn-ghost w-full gap-2"
              onclick={() => (showMore = !showMore)}
            >
              {showMore ? t(m.common_showLess) : t(m.common_showMore)}
              <ChevronDown class="w-4 h-4 transition-transform {showMore ? 'rotate-180' : ''}" />
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <style>
    .animate-spin-slow {
      animation: spin 3s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    .animate-soft-pulse {
      animation: soft-pulse 1.6s ease-in-out infinite;
    }
    @keyframes soft-pulse {
      0%,
      100% {
        opacity: 0.7;
        transform: scale(1);
      }
      50% {
        opacity: 1;
        transform: scale(1.15);
      }
    }
  </style>
{/if}
