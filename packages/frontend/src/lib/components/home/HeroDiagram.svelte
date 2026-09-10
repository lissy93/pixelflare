<script module lang="ts">
  export type SeatKind = 'website' | 'readme' | 'blog' | 'email';
</script>

<script lang="ts">
  /**
   * A real CDN image dropping into whatever the visitor writes. Each seat kind
   * is the same document sketch with a different chrome above it.
   */
  import { DEMO_IMAGE_PATH, demoImage } from '$lib/constants/homeAssets';
  import { t, m } from '$lib/utils/language';

  interface Props {
    kind: SeatKind;
    animate?: boolean;
  }

  const { kind, animate = false }: Props = $props();

  // Filenames, not copy, so they are deliberately not translated
  const README_FILE = 'README.md';

  // Greeked body copy around the seat, as line widths in percent
  const LINES: Record<SeatKind, { before: number[]; after: number[] }> = {
    website: { before: [], after: [] },
    readme: { before: [50, 90, 75], after: [80] },
    blog: { before: [], after: [95, 85, 70] },
    email: { before: [90, 70], after: [60] },
  };

  const embed = $derived(
    kind === 'readme'
      ? `![dino](${demoImage('w512')})`
      : `<img src="${demoImage('w512')}" alt="dino">`
  );
</script>

<div class="diagram" class:animate>
  <div class="piece pf-sheet">
    <span class="pf-sheet-tab pf-sheet-tab--mono">{DEMO_IMAGE_PATH}</span>
    <img src={demoImage('w512')} alt={t(m.home_hero_piece_alt)} width="512" height="512" />
  </div>

  <svg class="pf-arrow arrow" viewBox="0 0 200 180" aria-hidden="true">
    <path class="dashed" d="M190 6 C 190 70, 30 50, 30 96" />
    <path class="head" d="M30 122 L17 98 L43 98 Z" />
  </svg>

  <div class="doc pf-sheet">
    {#key kind}
      <div class="frame">
        {#if kind === 'website'}
          <div class="chrome">
            <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            <span class="address"></span>
          </div>
        {:else if kind === 'readme'}
          <div class="chrome"><span class="file">{README_FILE}</span></div>
        {:else if kind === 'email'}
          <div class="chrome">
            <span class="avatar"></span>
            <div class="stack">
              <div class="pf-greek thick" style="--w: 40%"></div>
              <div class="pf-greek" style="--w: 60%"></div>
            </div>
          </div>
        {/if}

        <div class="body">
          {#if kind === 'website'}
            <div class="cols">
              {@render seat()}
              <div class="stack">
                <div class="pf-greek thick" style="--w: 70%"></div>
                <div class="pf-greek" style="--w: 90%"></div>
                <div class="pf-greek" style="--w: 80%"></div>
                <div class="pf-greek" style="--w: 60%"></div>
                <div class="cta-greek"></div>
              </div>
            </div>
          {:else}
            {#if kind === 'blog'}
              <div class="pf-greek title" style="--w: 80%"></div>
              <div class="byline">
                <span class="avatar"></span><span class="pf-greek" style="--w: 30%"></span>
              </div>
            {/if}
            {@render greek(LINES[kind].before)}
            {@render seat()}
            {#if kind === 'readme'}
              <div class="codeblock"></div>
            {/if}
            {@render greek(LINES[kind].after)}
          {/if}
        </div>
      </div>
    {/key}
  </div>

  <pre class="embed pf-code"><code>{embed}</code></pre>
</div>

{#snippet greek(widths: number[])}
  {#each widths as width, i (i)}
    <div class="pf-greek" style="--w: {width}%"></div>
  {/each}
{/snippet}

{#snippet seat()}
  <div class="slot" class:slot--inline={kind !== 'website'}>
    <img src={demoImage('w256')} alt="" width="256" height="256" />
  </div>
{/snippet}

<style>
  .diagram {
    position: relative;
    width: 100%;
    max-width: 34rem;
    margin-inline: auto;
  }

  .piece {
    position: relative;
    z-index: 2;
    width: 11rem;
    padding: 1.4rem 0.9rem 0.9rem;
    margin-inline-start: auto;
    margin-inline-end: 1rem;
  }

  .piece img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 6px;
  }

  .arrow {
    position: absolute;
    top: 9rem;
    inset-inline-start: 5.5rem;
    width: 16rem;
    height: auto;
    z-index: 3;
    overflow: visible;
    pointer-events: none;
  }

  .doc {
    margin-top: 1.5rem;
    overflow: hidden;
    min-height: 19rem;
  }

  .body {
    display: grid;
    gap: 0.7rem;
    padding: 1.25rem 1.5rem 1.5rem;
  }

  .chrome {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.7rem 1rem;
    border-bottom: var(--pf-line) solid var(--pf-paper-line);
  }

  .stack {
    display: grid;
    gap: 0.5rem;
    flex: 1;
  }

  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    border: 2px solid var(--pf-paper-ink);
  }

  .address {
    flex: 1;
    height: 1rem;
    margin-inline-start: 0.5rem;
    border-radius: 999px;
    border: 2px solid var(--pf-paper-line);
  }

  .file {
    font-family: var(--pf-mono);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.2rem 0.55rem;
    border: 2px solid var(--pf-paper-ink);
    border-radius: 6px;
  }

  .avatar {
    flex: none;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    border: 2px solid var(--pf-paper-ink);
    background: var(--pf-yellow);
  }

  .byline {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .cols {
    display: grid;
    grid-template-columns: 9rem 1fr;
    gap: 1.25rem;
    align-items: start;
  }

  .cols .stack {
    gap: 0.7rem;
    padding-top: 0.4rem;
  }

  .cta-greek {
    width: 5.5rem;
    height: 1.6rem;
    border-radius: 8px;
    background: var(--pf-red);
    border: 2px solid var(--pf-paper-ink);
    margin-top: 0.25rem;
  }

  .codeblock {
    height: 2.6rem;
    border-radius: 8px;
    background: color-mix(in srgb, var(--pf-sky) 20%, var(--pf-paper));
    border: 2px solid var(--pf-paper-line);
  }

  .thick {
    height: 0.8rem;
  }

  .title {
    height: 1.1rem;
    background: var(--pf-paper-ink);
  }

  /* The dashed seat, and the piece landing in it */
  .slot {
    display: grid;
    place-items: center;
    width: 9rem;
    aspect-ratio: 1;
    border: 2px dashed var(--pf-red);
    border-radius: 10px;
    background: color-mix(in srgb, var(--pf-red) 6%, var(--pf-paper));
  }

  .slot--inline {
    width: 8rem;
    margin-block: 0.15rem;
  }

  .slot img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 6px;
  }

  .animate .slot img {
    animation: seat 700ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .animate .frame {
    animation: page-in 320ms ease-out both;
  }

  @keyframes seat {
    0% {
      opacity: 0;
      transform: translateY(-9rem) scale(1.2);
    }
    60% {
      opacity: 1;
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes page-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .embed {
    margin-top: 0.9rem;
    font-size: 0.72rem;
    white-space: pre-wrap;
    word-break: break-all;
    background: var(--pf-paper);
    border-color: var(--pf-ink);
    box-shadow: var(--pf-shadow);
  }

  @media (max-width: 640px) {
    .piece {
      width: 8.5rem;
      margin-inline-end: 0.5rem;
    }
    .arrow {
      top: 7rem;
      inset-inline-start: 2rem;
      width: 12rem;
    }
    .cols {
      grid-template-columns: 6.5rem 1fr;
    }
    .slot {
      width: 6.5rem;
    }
    .slot--inline {
      width: 6rem;
    }
    .body {
      padding: 1rem;
    }
    .doc {
      min-height: 15rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .animate .slot img,
    .animate .frame {
      animation: none;
    }
  }
</style>
