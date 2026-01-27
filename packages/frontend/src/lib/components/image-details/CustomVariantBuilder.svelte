<script lang="ts">
  import { CUSTOM_TRANSFORM_FIELDS } from '@pixflare/config';
  import type { CustomTransformParams } from '$lib/utils/embedCodes';
  import { Play, RotateCcw, Save, Zap } from 'lucide-svelte';

  interface Props {
    params: CustomTransformParams;
    onUpdate: (params: CustomTransformParams) => void;
    onClear: () => void;
    onTest?: (url: string) => void;
    testUrl?: string;
    onSave?: () => void;
    canAccessFeature?: boolean;
  }

  const {
    params,
    onUpdate,
    onClear,
    onTest,
    testUrl,
    onSave,
    canAccessFeature = true,
  }: Props = $props();

  const showUpgradePrompt = $derived(!canAccessFeature);

  function updateParam(key: string, value: string | number | undefined) {
    const newParams = { ...params };
    if (value === '' || value === undefined) {
      delete newParams[key as keyof CustomTransformParams];
    } else {
      newParams[key as keyof CustomTransformParams] = value as never;
    }
    onUpdate(newParams);
  }

  function handleNumberInput(
    key: string,
    value: string,
    min?: number,
    max?: number,
    step?: number
  ) {
    if (value === '') {
      updateParam(key, undefined);
      return;
    }
    const num = parseFloat(value);
    if (isNaN(num)) return;

    let validated = num;
    if (min !== undefined && validated < min) validated = min;
    if (max !== undefined && validated > max) validated = max;

    if (step !== undefined && step < 1) {
      validated = Math.round(validated / step) * step;
      validated = parseFloat(validated.toFixed(1));
    }

    updateParam(key, validated);
  }

  function handleColorInput(key: string, value: string) {
    const cleaned = value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
    updateParam(key, cleaned || undefined);
  }

  function hexToColor(hex: string | undefined): string {
    return hex ? `#${hex}` : '#ffffff';
  }

  function colorToHex(color: string): string {
    return color.replace('#', '');
  }
</script>

<div class="p-4 bg-base-300 rounded-lg space-y-4">
  {#if showUpgradePrompt}
    <div class="alert alert-neutral alert-soft">
      <Zap class="w-5 h-5" />
      <div class="flex-1">
        <p class="font-medium">Custom variants require a Starter plan or higher</p>
        <p class="text-sm opacity-80">
          Upgrade to unlock custom image transformations, plus much more!
        </p>
      </div>
      <a href="/app/settings/usage" class="btn btn-secondary btn-sm"> Upgrade </a>
    </div>
  {/if}

  <fieldset disabled={showUpgradePrompt} class:opacity-50={showUpgradePrompt}>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {#each CUSTOM_TRANSFORM_FIELDS as field}
        {#if field.type === 'number'}
          <label class="form-control w-full" class:sm:col-span-2={field.grid === 'full'}>
            <div class="label">
              <span class="label-text">{field.label}</span>
            </div>
            <input
              type="number"
              class="input input-bordered input-sm w-full"
              value={params[field.key as keyof CustomTransformParams] ?? ''}
              oninput={(e) =>
                handleNumberInput(
                  field.key,
                  e.currentTarget.value,
                  field.min,
                  field.max,
                  field.step
                )}
              onblur={() => {
                const val = params[field.key as keyof CustomTransformParams];
                if (val !== undefined) {
                  handleNumberInput(field.key, String(val), field.min, field.max, field.step);
                }
              }}
              placeholder={field.placeholder}
              min={field.min}
              max={field.max}
              step={field.step}
            />
          </label>
        {:else if field.type === 'select'}
          <label class="form-control w-full" class:sm:col-span-2={field.grid === 'full'}>
            <div class="label">
              <span class="label-text">{field.label}</span>
            </div>
            <select
              class="select select-bordered select-sm w-full"
              value={params[field.key as keyof CustomTransformParams] ?? ''}
              onchange={(e) => updateParam(field.key, e.currentTarget.value)}
            >
              {#each field.options || [] as option}
                <option value={option.value}>{option.label}</option>
              {/each}
            </select>
          </label>
        {:else if field.type === 'color'}
          <label class="form-control w-full sm:col-span-2">
            <div class="label">
              <span class="label-text">{field.label}</span>
            </div>
            <div class="flex gap-2">
              <input
                type="color"
                class="w-12 h-9 rounded-2xl cursor-pointer"
                value={hexToColor(params[field.key as keyof CustomTransformParams] as string)}
                oninput={(e) => handleColorInput(field.key, colorToHex(e.currentTarget.value))}
              />
              <input
                type="text"
                class="input input-bordered input-sm flex-1"
                value={params[field.key as keyof CustomTransformParams] ?? ''}
                oninput={(e) => handleColorInput(field.key, e.currentTarget.value)}
                placeholder={field.placeholder}
                pattern="[0-9a-fA-F]{6}"
                maxlength="6"
              />
            </div>
          </label>
        {/if}
      {/each}
    </div>

    <div class="flex gap-2 flex-wrap justify-between items-center">
      <button class="btn btn-sm btn-warning btn-soft" onclick={onClear}>
        <RotateCcw class="w-3 h-3" />
        Clear All
      </button>
      <div class="flex gap-2 flex-wrap justify-end items-end">
        {#if onSave}
          <button class="btn btn-sm btn-info btn-soft" onclick={onSave}>
            <Save class="w-3 h-3" />
            Save Variant
          </button>
        {/if}
        {#if testUrl && onTest}
          <button class="btn btn-sm btn-success btn-soft" onclick={() => onTest?.(testUrl)}>
            <Play class="w-3 h-3" />
            Test
          </button>
        {/if}
      </div>
    </div>
  </fieldset>
</div>
