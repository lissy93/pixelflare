<script lang="ts">
  import { CUSTOM_TRANSFORM_FIELDS } from '@pixflare/config';
  import type { CustomTransformParams } from '$lib/utils/embedCodes';
  import { Play, RotateCcw, Save, Zap, FlipHorizontal2, FlipVertical2, Info } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import type { CustomTransformField, CustomTransformFieldOrSeparator } from '@pixflare/config';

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

  /** Update a single transform parameter */
  function updateParam(key: string, value: string | number | undefined) {
    const newParams = { ...params };
    if (value === '' || value === undefined) {
      delete newParams[key as keyof CustomTransformParams];
    } else {
      newParams[key as keyof CustomTransformParams] = value as never;
    }
    onUpdate(newParams);
  }

  /** Validate and clamp numeric inputs */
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

  /** Sanitize hex color input */
  function handleColorInput(key: string, value: string) {
    const cleaned = value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
    updateParam(key, cleaned || undefined);
  }

  /** Convert hex string to color picker format */
  function hexToColor(hex: string | undefined): string {
    return hex ? `#${hex}` : '#ffffff';
  }

  /** Convert color picker value to hex string */
  function colorToHex(color: string): string {
    return color.replace('#', '');
  }

  /** Toggle horizontal/vertical flip independently */
  function handleFlipToggle(axis: 'h' | 'v') {
    const current = (params.flip as string) || '';
    let newValue = current.includes(axis) ? current.replace(axis, '') : current + axis;

    if (newValue.includes('v') && newValue.includes('h')) {
      newValue = 'hv';
    }

    updateParam('flip', newValue || undefined);
  }

  /** Get responsive column span classes */
  function getColSpanClass(cols: number | undefined): string {
    const span = cols ?? 3;
    return `col-span-6 ${span === 2 ? 'sm:col-span-2' : span === 3 ? 'sm:col-span-3' : 'sm:col-span-6'}`;
  }

  /** Get current parameter value */
  function getParamValue(field: CustomTransformField): string | number | undefined {
    return params[field.key as keyof CustomTransformParams];
  }

  /** Get range input default value */
  function getRangeValue(field: CustomTransformField): number {
    const value = getParamValue(field);
    if (value !== undefined) return Number(value);
    if (field.placeholder) return parseInt(field.placeholder);
    return field.min ?? 0;
  }

  /** Check if segmented option is active */
  function isSegmentedActive(field: CustomTransformField, optionValue: string): boolean {
    const value = getParamValue(field);
    return value === optionValue || (!value && optionValue === '');
  }

  /** Check if toggle group option is active */
  function isToggleGroupActive(field: CustomTransformField, optionValue: string): boolean {
    return getParamValue(field)?.toString().includes(optionValue) ?? false;
  }

  /** Get icon component by name */
  function getIconComponent(iconName: string | undefined) {
    if (iconName === 'FlipHorizontal2') return FlipHorizontal2;
    if (iconName === 'FlipVertical2') return FlipVertical2;
    return null;
  }

  /** Type guard to check if item is a separator */
  function isSeparator(
    item: CustomTransformFieldOrSeparator
  ): item is { type: 'separator'; label: string } {
    return item.type === 'separator';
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
      <a href="/app/settings/usage" class="btn btn-secondary btn-sm">Upgrade</a>
    </div>
  {/if}

  <fieldset disabled={showUpgradePrompt} class:opacity-50={showUpgradePrompt}>
    <div class="grid grid-cols-6 gap-4">
      {#each CUSTOM_TRANSFORM_FIELDS as item}
        {#if isSeparator(item)}
          <!-- Separator -->
          <div class="col-span-6 flex items-center gap-3 my-2">
            <div class="h-px bg-base-content/20 flex-1"></div>
            <!-- <span class="text-sm font-medium text-base-content/60 uppercase tracking-wide">
              {item.label}
            </span> -->
            <!-- <div class="h-px bg-base-content/20 flex-1"></div> -->
          </div>
        {:else}
          {@const field = item}
          {@const value = getParamValue(field)}

          {#if field.type === 'number'}
            <!-- Number input -->
            <label class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                {value}
                oninput={(e) =>
                  handleNumberInput(
                    field.key,
                    e.currentTarget.value,
                    field.min,
                    field.max,
                    field.step
                  )}
                onblur={() => {
                  if (value !== undefined) {
                    handleNumberInput(field.key, String(value), field.min, field.max, field.step);
                  }
                }}
                placeholder={field.placeholder}
                min={field.min}
                max={field.max}
                step={field.step}
              />
            </label>
          {:else if field.type === 'select'}
            <!-- Dropdown select -->
            <label class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <select
                class="select select-bordered select-sm w-full"
                value={value ?? ''}
                onchange={(e) => updateParam(field.key, e.currentTarget.value)}
              >
                {#each field.options || [] as option}
                  <option value={option.value}>{option.label}</option>
                {/each}
              </select>
            </label>
          {:else if field.type === 'color'}
            <!-- Color picker with hex input -->
            <label class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <div class="flex gap-2">
                <input
                  type="color"
                  class="w-12 h-9 rounded-2xl cursor-pointer"
                  value={hexToColor(value as string)}
                  oninput={(e) => handleColorInput(field.key, colorToHex(e.currentTarget.value))}
                />
                <input
                  type="text"
                  class="input input-bordered input-sm flex-1"
                  value={value ?? ''}
                  oninput={(e) => handleColorInput(field.key, e.currentTarget.value)}
                  placeholder={field.placeholder}
                  pattern="[0-9a-fA-F]{6}"
                  maxlength="6"
                />
              </div>
            </label>
          {:else if field.type === 'range'}
            <!-- Range slider -->
            <div class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <div class="flex items-center gap-1">
                  <span class="label-text truncate">{field.label}</span>
                  {#if field.tooltip}
                    <button
                      type="button"
                      class="btn btn-ghost btn-xs btn-circle"
                      use:tooltip={field.tooltip}
                      tabindex="-1"
                    >
                      <Info class="w-3 h-3 opacity-50" />
                    </button>
                  {/if}
                </div>
                {#if field.showValue}
                  <span class="label-text-alt font-mono">
                    {value ?? field.placeholder ?? ''}
                  </span>
                {/if}
              </div>
              <div class="flex items-center">
                <input
                  type="range"
                  class="range range-xs range-primary w-full"
                  value={getRangeValue(field)}
                  oninput={(e) =>
                    handleNumberInput(
                      field.key,
                      e.currentTarget.value,
                      field.min,
                      field.max,
                      field.step
                    )}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                />
              </div>
            </div>
          {:else if field.type === 'segmented'}
            <!-- Segmented button control -->
            <div class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <div class="flex items-center">
                <div class="join join-horizontal w-full" role="group">
                  {#each field.options || [] as option}
                    <button
                      type="button"
                      class="btn btn-xs join-item flex-1"
                      class:btn-primary={isSegmentedActive(field, option.value)}
                      onclick={() => updateParam(field.key, option.value || undefined)}
                      aria-pressed={isSegmentedActive(field, option.value)}
                    >
                      {option.label}
                    </button>
                  {/each}
                </div>
              </div>
            </div>
          {:else if field.type === 'toggle'}
            <!-- Toggle switch -->
            <div class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <div class="flex items-center h-full">
                <label class="label cursor-pointer justify-start gap-3">
                  <input
                    type="checkbox"
                    class="toggle toggle-primary toggle-sm"
                    checked={value === 'foreground'}
                    onchange={(e) =>
                      updateParam(field.key, e.currentTarget.checked ? 'foreground' : undefined)}
                  />
                  <span class="label-text">
                    {value === 'foreground' ? 'Remove background' : 'Keep background'}
                  </span>
                </label>
              </div>
            </div>
          {:else if field.type === 'toggleGroup'}
            <!-- Toggle button group -->
            <div class="form-control w-full {getColSpanClass(field.cols)}">
              <div class="label">
                <span class="label-text truncate">{field.label}</span>
                {#if field.tooltip}
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs btn-circle"
                    use:tooltip={field.tooltip}
                    tabindex="-1"
                  >
                    <Info class="w-3 h-3 opacity-50" />
                  </button>
                {/if}
              </div>
              <div class="flex items-center gap-2">
                {#each field.options || [] as option}
                  {@const isActive = isToggleGroupActive(field, option.value)}
                  {@const IconComponent = getIconComponent(option.icon)}
                  <button
                    type="button"
                    class="btn btn-sm gap-2 flex-1"
                    class:btn-primary={isActive}
                    onclick={() => handleFlipToggle(option.value as 'h' | 'v')}
                    aria-pressed={isActive}
                  >
                    {#if IconComponent}
                      <IconComponent class="w-4 h-4" />
                    {/if}
                    {option.label}
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        {/if}
      {/each}
    </div>

    <!-- Action buttons -->
    <div class="flex gap-2 flex-wrap justify-between items-center mt-4">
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
