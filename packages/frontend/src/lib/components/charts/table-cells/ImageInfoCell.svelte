<script lang="ts">
	/**
	 * ImageInfoCell - Reusable image info display with thumbnail, filename, album, and tags
	 */
	import { buildImageUrl } from '$lib/utils/cdn';

	const {
		owner,
		album,
		filename,
		tags = [],
		maxVisibleTags = 3,
		imageSize = 'w-10 h-10',
		textSize = 'text-sm',
	}: {
		owner: string;
		album: string;
		filename: string;
		tags?: string[];
		maxVisibleTags?: number;
		imageSize?: string;
		textSize?: string;
	} = $props();
</script>

<div class="flex items-center gap-2">
	<a href="/app/albums/{album}/{filename}" class="flex-shrink-0">
		<img
			src={buildImageUrl(owner, album, filename, 'w128')}
			alt={filename}
			class="{imageSize} rounded object-cover hover:opacity-80 transition-opacity"
			loading="lazy"
		/>
	</a>
	<div class="min-w-0 flex-1">
		<a
			href="/app/albums/{album}/{filename}"
			class="font-medium {textSize} block hover:underline truncate"
			title={filename}
		>
			{filename}
		</a>
		<div class="text-xs opacity-60 truncate">
			<a href="/app/albums/{album}" class="hover:underline">{album}</a>
			{#if tags.length > 0}
				<span>·</span>
				{#each tags.slice(0, maxVisibleTags) as tag, i}
					<a href="/app/tags/{tag}" class="hover:underline">#{tag}</a>{#if i <
						Math.min(tags.length, maxVisibleTags) - 1}<span>,</span>{/if}
				{/each}
				{#if tags.length > maxVisibleTags}
					<span class="opacity-40">+{tags.length - maxVisibleTags}</span>
				{/if}
			{/if}
		</div>
	</div>
</div>
