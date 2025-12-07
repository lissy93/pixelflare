<script lang="ts">
	import type { ComponentType } from 'svelte';
	import {
		Clock,
		Globe,
		BarChart,
		Database,
		Code,
		Sparkles,
		FolderTree,
		Brain,
		Settings,
		Heart,
		Zap,
		Shield,
		Palette,
		FileType,
		Lock,
		Users,
	} from 'lucide-svelte';
	import { scrollReveal } from '$lib/actions/scrollReveal';

	type FeatureSize = 'mini' | 'small' | 'medium' | 'large';

	interface Feature {
		icon: ComponentType;
		title: string;
		description: string;
		size: FeatureSize;
		highlight?: boolean;
		desktopOnly?: boolean;
	}

	const ICON_SIZES: Record<FeatureSize, number> = {
		mini: 20,
		small: 28,
		medium: 28,
		large: 32,
	};

	const features: Feature[] = [
		{
			icon: Clock,
			title: 'Never expires',
			description:
				'Your images stay online forever. No expiration dates, no surprises. Upload once, use everywhere, always.',
			size: 'medium',
		},
		{
			icon: Sparkles,
			title: 'On-the-fly transformations',
			description:
				'Resize, crop, format, and optimize images on demand. One upload, infinite variants with URL parameters.',
			size: 'large',
			highlight: true,
		},
		{
			icon: Globe,
			title: 'Custom domains',
			description: 'Use your own domain for a professional look. Fully branded image URLs.',
			size: 'small',
		},
		{
			icon: Zap,
			title: 'Lightning fast',
			description: 'Global CDN delivery',
			size: 'mini',
			desktopOnly: true,
		},
		{
			icon: Brain,
			title: 'AI-classification and deep search',
			description:
				'Automatic image tagging and intelligent search. Find any image by content, not just filename.',
			size: 'large',
			highlight: true,
		},
		{
			icon: BarChart,
			title: 'Real-time stats',
			description: 'Track views, bandwidth, and geographic data with detailed analytics.',
			size: 'small',
		},
		{
			icon: Shield,
			title: 'Secure & private',
			description: 'Your data, your control',
			size: 'mini',
			desktopOnly: true,
		},
		{
			icon: Database,
			title: 'Automated S3 backups',
			description:
				'Never lose your images. Automatic backups to your own S3-compatible storage.',
			size: 'medium',
		},
		{
			icon: Code,
			title: 'Public API',
			description: 'Full REST API with comprehensive documentation. Integrate seamlessly.',
			size: 'small',
		},
		{
			icon: Palette,
			title: 'Theme support',
			description: 'Light, dark, and more',
			size: 'mini',
			desktopOnly: true,
		},
		{
			icon: FolderTree,
			title: 'Powerful organizational features',
			description: 'Albums, tags, favorites, and smart search. Organize thousands of images.',
			size: 'medium',
		},
		{
			icon: FileType,
			title: 'Format support',
			description: 'WebP, AVIF, PNG, JPEG',
			size: 'mini',
			desktopOnly: true,
		},
		{
			icon: Settings,
			title: 'Highly customizable',
			description: 'Configure defaults, visibility, licenses, and more.',
			size: 'small',
		},
		{
			icon: Heart,
			title: 'Free and open source',
			description: 'MIT licensed and community-driven. Self-host or use our free tier.',
			size: 'medium',
			highlight: true,
		},
	];

	const isMini = (size: FeatureSize) => size === 'mini';
</script>

<section class="py-20 md:py-32 bg-base-100 relative overflow-hidden">
	<div class="absolute inset-0 bg-gradient-to-b from-base-100 via-primary/5 to-base-100 -z-10"></div>

	<div class="container mx-auto px-4">
		<div class="text-center mb-16 max-w-3xl mx-auto" use:scrollReveal={{ duration: 600 }}>
			<h2 class="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
				Everything you need in an <span class="text-primary">image CDN</span>
			</h2>
			<p class="text-lg md:text-xl text-base-content/70">
				Production-ready features that scale from personal projects to enterprise deployments
			</p>
		</div>

		<div class="max-w-7xl mx-auto">
			<div
				class="bento-grid"
				use:scrollReveal={{ stagger: 80, staggerSelector: '.bento-card', threshold: 0.05 }}
			>
				{#each features as { icon: Icon, title, description, size, highlight, desktopOnly }}
					<div
						class="bento-card group bento-{size}"
						class:bento-highlight={highlight}
						class:hidden={desktopOnly}
						class:lg:block={desktopOnly}
					>
						<div class="card h-full backdrop-blur-sm">
							<div
								class="card-body bg-base-200/80 flex flex-col"
								class:p-4={isMini(size)}
								class:justify-center={isMini(size)}
								class:items-center={isMini(size)}
								class:text-center={isMini(size)}
								class:p-6={!isMini(size)}
								class:md:p-8={!isMini(size)}
							>
								{#if isMini(size)}
									<div class="icon-container-mini icon-hover mb-2">
										<Icon size={ICON_SIZES[size]} />
									</div>
									<h3 class="text-sm font-bold">{title}</h3>
									<p class="text-xs text-base-content/60 mt-1">{description}</p>
								{:else}
									<div class="flex items-center gap-3 mb-3">
										<div class="icon-container icon-hover" class:icon-large={size === 'large'}>
											<Icon size={ICON_SIZES[size]} />
										</div>
										<h3 class="card-title text-xl md:text-2xl flex-1">{title}</h3>
									</div>

									<p class="text-base-content/70 text-sm md:text-base leading-relaxed flex-1">
										{description}
									</p>

									{#if highlight}
										<div class="mt-4 pt-4 border-t border-base-300/50">
											<div class="badge badge-primary badge-sm gap-1">
												<Sparkles size={12} />
												Popular
											</div>
										</div>
									{/if}
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.bento-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		grid-auto-flow: dense;
		width: 100%;
		max-width: 100%;
	}

	@media (min-width: 768px) {
		.bento-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 1.5rem;
		}
		.bento-small,
		.bento-mini {
			grid-column: span 1;
		}
		.bento-medium,
		.bento-large {
			grid-column: span 2;
		}
		.bento-large {
			grid-row: span 2;
		}
	}

	@media (min-width: 1024px) {
		.bento-grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.bento-mini {
			grid-column: span 1;
		}
		.bento-small {
			grid-column: span 2;
		}
		.bento-medium,
		.bento-large {
			grid-column: span 3;
		}
	}

	.bento-card {
		min-width: 0;
		min-height: 0;
	}

	.card {
		position: relative;
		overflow: hidden;
		min-width: 0;
		box-sizing: border-box;
		border-radius: 1rem;
		corner-shape: round;
		box-shadow:
			0 8px 20px -6px rgb(0 0 0 / 0.15),
			0 2px 6px -2px rgb(0 0 0 / 0.1),
			inset 0 2px 4px 0 rgb(255 255 255 / 0.2),
			inset 0 -3px 6px 0 rgb(0 0 0 / 0.15),
			inset 1px 0 2px 0 rgb(255 255 255 / 0.1),
			inset -1px 0 2px 0 rgb(0 0 0 / 0.05);
	}

	.card::before {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			135deg,
			rgb(255 255 255 / 0.15) 0%,
			rgb(255 255 255 / 0.05) 40%,
			rgb(255 255 255 / 0) 60%,
			rgb(0 0 0 / 0.02) 100%
		);
		opacity: 0.2;
		border-radius: inherit;
		pointer-events: none;
	}

	.icon-container,
	.icon-container-mini {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 0.75rem;
		corner-shape: round;
		background: linear-gradient(135deg, oklch(var(--p) / 0.9), oklch(var(--a) / 0.9));
		box-shadow:
			0 8px 16px -4px oklch(var(--p) / 0.3),
			inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
			inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
			0 0 0 1px oklch(var(--p) / 0.2);
		transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
		color: oklch(var(--pc));
		flex-shrink: 0;
	}

	.icon-container {
		width: 3rem;
		height: 3rem;
	}

	.icon-container.icon-large {
		width: 3.5rem;
		height: 3.5rem;
	}

	.icon-container-mini {
		width: 2.5rem;
		height: 2.5rem;
	}

	@media (min-width: 768px) {
		.icon-container {
			width: 3.5rem;
			height: 3.5rem;
		}
		.icon-container.icon-large {
			width: 4rem;
			height: 4rem;
		}
	}

	.icon-container::before,
	.icon-container-mini::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: linear-gradient(
			135deg,
			rgb(255 255 255 / 0.3) 0%,
			rgb(255 255 255 / 0.05) 50%,
			rgb(0 0 0 / 0.05) 100%
		);
		pointer-events: none;
	}

	.group:hover .icon-hover {
		transform: scale(1.04) rotate(1.5deg);
		box-shadow:
			0 12px 24px -6px oklch(var(--p) / 0.4),
			inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
			inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
			0 0 0 1px oklch(var(--p) / 0.3),
			0 0 20px oklch(var(--p) / 0.2);
		filter: brightness(1.1);
	}

	@media (prefers-reduced-motion: reduce) {
		.icon-container,
		.icon-container-mini {
			transition: none;
		}
		.group:hover .icon-hover {
			transform: none;
			filter: none;
		}
	}
</style>
