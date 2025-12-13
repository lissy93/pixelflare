/**
 * Tooltip action for accessible, animated tooltips
 *
 * Usage:
 *   <button use:tooltip="Save changes">Save</button>
 *   <button use:tooltip={{ text: "Delete", position: "left" }}>Delete</button>
 */

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';
export type TooltipSize = 'normal' | 'mini';

export interface TooltipOptions {
  text: string;
  position?: TooltipPosition;
  maxWidth?: number;
  delay?: number;
  size?: TooltipSize;
}

type TooltipParameter = string | TooltipOptions;

const POSITION_CLASSES: Record<TooltipPosition, string> = {
  top: 'tooltip-top',
  bottom: 'tooltip-bottom',
  left: 'tooltip-left',
  right: 'tooltip-right',
};

export function tooltip(node: HTMLElement, param: TooltipParameter) {
  let options: TooltipOptions;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let isActive = false;
  let suppressUntil = 0;

  function parseOptions(param: TooltipParameter): TooltipOptions {
    if (typeof param === 'string') {
      return { text: param, position: 'top', delay: 200, size: 'normal' };
    }
    return {
      text: param.text,
      position: param.position || 'top',
      delay: param.delay ?? 200,
      maxWidth: param.maxWidth,
      size: param.size || 'normal',
    };
  }

  function isTextEmpty(text: string | undefined): boolean {
    return !text || text.trim().length === 0;
  }

  function applyTooltip(opts: TooltipOptions) {
    // Skip if text is empty or undefined
    if (isTextEmpty(opts.text)) {
      return;
    }

    isActive = true;

    // Add DaisyUI tooltip class
    node.classList.add('tooltip');

    // Add position class
    const positionClass = POSITION_CLASSES[opts.position!];
    node.classList.add(positionClass);

    // Set tooltip text
    node.setAttribute('data-tip', opts.text);

    // Add high z-index to tooltip pseudo-element
    node.style.setProperty('--tooltip-z-index', '9999');
    if (opts.maxWidth) {
      node.style.setProperty('--tooltip-max-width', `${opts.maxWidth}px`);
    }

    // Apply size styles
    if (opts.size === 'mini') {
      node.style.setProperty('--tooltip-font-size', '0.65rem');
      node.style.setProperty('--tooltip-padding', '0.15rem 0.35rem');
    }

    // Ensure accessible label
    if (!node.getAttribute('aria-label')) {
      node.setAttribute('aria-label', opts.text);
    }
  }

  function removeTooltip() {
    if (!isActive) return;
    isActive = false;
    node.classList.remove('tooltip');
    Object.values(POSITION_CLASSES).forEach((cls) => node.classList.remove(cls));
    node.removeAttribute('data-tip');
  }

  function handleMouseEnter() {
    // Skip if tooltip is not active
    if (!isActive) return;

    // Skip if tooltip is suppressed
    if (Date.now() < suppressUntil) return;

    // Clear any existing timeout
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    if (options.delay && options.delay > 0) {
      // Wait for delay before showing
      timeoutId = setTimeout(() => {
        // Check again if still not suppressed
        if (Date.now() >= suppressUntil) {
          node.classList.add('tooltip-open');
        }
        timeoutId = null;
      }, options.delay);
    } else {
      // Show immediately
      node.classList.add('tooltip-open');
    }
  }

  function handleMouseLeave() {
    if (!isActive) return;

    // Clear timeout if mouse leaves before tooltip shows
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    // Hide tooltip
    node.classList.remove('tooltip-open');
  }

  function handleFocus() {
    if (!isActive) return;
    if (Date.now() < suppressUntil) return;
    node.classList.add('tooltip-open');
  }

  function handleBlur() {
    if (!isActive) return;
    node.classList.remove('tooltip-open');
  }

  function handleClick() {
    if (!isActive) return;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    node.classList.remove('tooltip-open');
    suppressUntil = Date.now() + 2000;
  }

  // Initialize
  options = parseOptions(param);
  applyTooltip(options);

  // Add event listeners for hover
  node.addEventListener('mouseenter', handleMouseEnter);
  node.addEventListener('mouseleave', handleMouseLeave);

  // Add event listeners for keyboard focus (accessibility)
  node.addEventListener('focus', handleFocus);
  node.addEventListener('blur', handleBlur);

  // Add event listeners for click and contextmenu
  node.addEventListener('click', handleClick);
  node.addEventListener('contextmenu', handleClick);

  return {
    update(newParam: TooltipParameter) {
      removeTooltip();
      options = parseOptions(newParam);
      applyTooltip(options);
    },

    destroy() {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      removeTooltip();
      node.classList.remove('tooltip-open');
      node.removeEventListener('mouseenter', handleMouseEnter);
      node.removeEventListener('mouseleave', handleMouseLeave);
      node.removeEventListener('focus', handleFocus);
      node.removeEventListener('blur', handleBlur);
      node.removeEventListener('click', handleClick);
      node.removeEventListener('contextmenu', handleClick);
    },
  };
}
