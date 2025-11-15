<script lang="ts">
  interface Props {
    title: string;
    description: string;
    checked: boolean;
    onToggle?: () => void;
  }

  // eslint-disable-next-line prefer-const
  let { title, description, checked = $bindable(), onToggle }: Props = $props();

  function handleChange() {
    if (onToggle) {
      onToggle();
    }
  }
</script>

<label class="flex items-start justify-between gap-4 cursor-pointer">
  <div class="flex-1">
    <h3 class="card-title text-lg">{title}</h3>
    <p class="text-sm text-base-content/70">{description}</p>
  </div>
  <input
    type="checkbox"
    bind:checked
    onchange={handleChange}
    class="toggle toggle-primary"
    aria-label={title}
    aria-describedby="{title}-description"
  />
</label>
