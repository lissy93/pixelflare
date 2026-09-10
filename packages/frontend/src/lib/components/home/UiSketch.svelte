<script module lang="ts">
  export type SketchKind = 'upload' | 'organize' | 'search' | 'viewer' | 'analytics' | 'sharing';
</script>

<script lang="ts">
  /**
   * Wordless sketch of one web app feature. Two are real screenshots, the
   * rest are drawn from the same live CDN image the hero uses, hue-rotated
   * so a grid of them reads as a library.
   */
  import { CloudUpload, Folder, Heart, Link2, Lock, Search, Tag } from '@lucide/svelte';
  import { SCREENSHOTS, demoImage } from '$lib/constants/homeAssets';
  import { t, m } from '$lib/utils/language';

  interface Props {
    kind: SketchKind;
  }

  const { kind }: Props = $props();

  const thumb = demoImage('w128');
  const hues = (count: number, step: number) => Array.from({ length: count }, (_, i) => i * step);

  const UPLOAD_PROGRESS = [92, 64, 28];
  const ALBUMS = [true, false, false, true];
  const SHARE_TOGGLES = [true, false, true];
</script>

<div class="sketch sketch--{kind}">
  {#if kind === 'upload'}
    <div class="dropzone">
      <span class="pf-icon pf-icon--red"><CloudUpload size={22} strokeWidth={2.25} /></span>
      <div class="pf-greek" style="--w: 50%"></div>
    </div>
    <ul class="queue">
      {#each UPLOAD_PROGRESS as pct, i (pct)}
        <li>
          <img
            src={thumb}
            alt=""
            width="128"
            height="128"
            style="filter: hue-rotate({i * 70}deg)"
          />
          <div class="bar"><span style="width: {pct}%"></span></div>
        </li>
      {/each}
    </ul>
  {:else if kind === 'organize'}
    <div class="tree">
      {#each ALBUMS as active, i (i)}
        <div class="tree-row" class:active>
          <Folder size={16} strokeWidth={2.25} />
          <div class="pf-greek" style="--w: {45 + i * 12}%"></div>
        </div>
      {/each}
      <div class="tree-row">
        <Tag size={16} strokeWidth={2.25} />
        <div class="pf-greek" style="--w: 40%"></div>
      </div>
      <div class="tree-row">
        <Heart size={16} strokeWidth={2.25} />
        <div class="pf-greek" style="--w: 30%"></div>
      </div>
    </div>
    <div class="grid">
      {#each hues(8, 45) as hue (hue)}
        <img src={thumb} alt="" width="128" height="128" style="filter: hue-rotate({hue}deg)" />
      {/each}
    </div>
  {:else if kind === 'search'}
    <div class="searchbar">
      <Search size={18} strokeWidth={2.25} />
      <div class="pf-greek" style="--w: 40%"></div>
      <span class="pf-tag">AI</span>
    </div>
    <div class="grid grid--3">
      {#each hues(6, 60) as hue, i (hue)}
        <div class="hit" class:hit--top={i < 2}>
          <img src={thumb} alt="" width="128" height="128" style="filter: hue-rotate({hue}deg)" />
        </div>
      {/each}
    </div>
  {:else if kind === 'viewer'}
    <img
      class="shot"
      src={SCREENSHOTS.imagePage.src}
      alt={t(m.home_web_ui_viewer_screenshot_alt)}
      loading="lazy"
      width={SCREENSHOTS.imagePage.width}
      height={SCREENSHOTS.imagePage.height}
    />
  {:else if kind === 'analytics'}
    <img
      class="shot"
      src={SCREENSHOTS.statsPage.src}
      alt={t(m.home_stats_screenshot_alt)}
      loading="lazy"
      width={SCREENSHOTS.statsPage.width}
      height={SCREENSHOTS.statsPage.height}
    />
  {:else}
    <div class="share">
      <div class="share-hero">
        <img src={thumb} alt="" width="128" height="128" />
        <span class="pf-icon pf-icon--yellow lock"><Lock size={18} strokeWidth={2.25} /></span>
      </div>
      <div class="share-rows">
        {#each SHARE_TOGGLES as on, i (i)}
          <div class="share-row">
            <div class="pf-greek" style="--w: {50 + i * 10}%"></div>
            <span class="toggle" class:on></span>
          </div>
        {/each}
        <div class="linkrow">
          <Link2 size={16} strokeWidth={2.25} />
          <div class="pf-greek" style="--w: 70%"></div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .sketch {
    display: grid;
    gap: 1.25rem;
    padding: 1.5rem;
    min-height: 18rem;
    height: 100%;
    align-content: center;
  }

  .sketch--viewer,
  .sketch--analytics {
    padding: 0;
    overflow: hidden;
    border-radius: calc(var(--pf-radius) - 2px);
    align-content: stretch;
  }

  .shot {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 18rem;
    object-fit: cover;
    object-position: top;
  }

  img {
    border-radius: 8px;
    border: var(--pf-line) solid var(--pf-paper-line);
  }

  /* Upload */
  .dropzone {
    display: grid;
    place-items: center;
    gap: 0.8rem;
    padding: 3rem 1.5rem;
    border: 2px dashed var(--pf-red);
    border-radius: var(--pf-radius-sm);
    background: color-mix(in srgb, var(--pf-red) 5%, var(--pf-paper));
  }

  .queue {
    display: grid;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .queue li {
    display: grid;
    grid-template-columns: 3.25rem 1fr;
    gap: 0.9rem;
    align-items: center;
  }

  .queue img {
    width: 3.25rem;
    height: 3.25rem;
  }

  .bar {
    height: 0.6rem;
    border-radius: 999px;
    border: var(--pf-line) solid var(--pf-paper-ink);
    overflow: hidden;
  }

  .bar span {
    display: block;
    height: 100%;
    background: var(--pf-green);
  }

  /* Organize */
  .sketch--organize {
    grid-template-columns: 9rem 1fr;
  }

  .tree {
    display: grid;
    gap: 0.45rem;
    align-content: start;
    padding-inline-end: 0.75rem;
    border-inline-end: var(--pf-line) solid var(--pf-paper-line);
  }

  .tree-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.35rem 0.5rem;
    border-radius: 8px;
    color: var(--pf-paper-muted);
  }

  .tree-row.active {
    background: color-mix(in srgb, var(--pf-sky) 40%, var(--pf-paper));
    color: var(--pf-paper-ink);
  }

  .tree-row .pf-greek {
    flex: none;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
    align-content: start;
  }

  .grid--3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .grid img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }

  /* Search */
  .searchbar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.7rem 0.9rem;
    border: var(--pf-line) solid var(--pf-paper-ink);
    border-radius: var(--pf-radius-sm);
  }

  .searchbar .pf-greek {
    flex: 1;
  }

  .hit {
    position: relative;
  }

  .hit--top img {
    border-color: var(--pf-red);
  }

  /* Sharing */
  .share {
    display: grid;
    grid-template-columns: 8rem 1fr;
    gap: 1.25rem;
    align-items: start;
  }

  .share-hero {
    position: relative;
  }

  .share-hero img {
    width: 100%;
    height: auto;
  }

  .lock {
    position: absolute;
    inset-inline-end: -0.6rem;
    bottom: -0.6rem;
  }

  .share-rows {
    display: grid;
    gap: 0.9rem;
  }

  .share-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .toggle {
    flex: none;
    width: 2.2rem;
    height: 1.25rem;
    border-radius: 999px;
    border: var(--pf-line) solid var(--pf-paper-ink);
    position: relative;
    background: var(--pf-paper-line);
  }

  .toggle::after {
    content: '';
    position: absolute;
    top: 0.1rem;
    inset-inline-start: 0.1rem;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
    background: var(--pf-paper-ink);
  }

  .toggle.on {
    background: var(--pf-green);
  }

  .toggle.on::after {
    inset-inline-start: auto;
    inset-inline-end: 0.1rem;
    background: #ffffff;
  }

  .linkrow {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 0.8rem;
    border: var(--pf-line) solid var(--pf-paper-line);
    border-radius: 8px;
    color: var(--pf-paper-muted);
  }

  .linkrow .pf-greek {
    flex: 1;
  }

  @media (max-width: 480px) {
    .sketch--organize,
    .share {
      grid-template-columns: 1fr;
    }
    .tree {
      border-inline-end: 0;
      padding-inline-end: 0;
    }
  }
</style>
