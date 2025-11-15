<script lang="ts">
  interface Props {
    title: string;
    description: string;
  }

  const { title, description }: Props = $props();
</script>

<div>
  <h2 class="text-2xl font-bold">{title}</h2>
  <p class="text-base-content/70 mt-1">{description}</p>
</div>
