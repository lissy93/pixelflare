<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Quote, Star } from 'lucide-svelte';
  import '$lib/styles/card-base.css';

  interface Testimonial {
    name: string;
    role: string;
    company: string;
    avatar: string;
    content: string;
    rating: number;
  }

  const testimonials: Testimonial[] = [
    {
      name: 'Sarah Chen',
      role: 'Lead Developer',
      company: 'TechStartup Inc',
      avatar: 'https://i.pravatar.cc/150?img=1',
      content:
        'Pixelflare has completely transformed how we handle images. The on-the-fly resizing and CDN performance are game-changers. Our page load times improved by 60%!',
      rating: 5,
    },
    {
      name: 'Marcus Rodriguez',
      role: 'CTO',
      company: 'E-Commerce Co',
      avatar: 'https://i.pravatar.cc/150?img=12',
      content:
        "We've tried every image CDN out there. Pixelflare is the only one that's truly free, fast, and fully self-hostable. The API is incredibly well-designed.",
      rating: 5,
    },
    {
      name: 'Emily Watson',
      role: 'Product Manager',
      company: 'MediaApp',
      avatar: 'https://i.pravatar.cc/150?img=5',
      content:
        'The AI-powered search and automatic tagging saved us countless hours. Plus, the custom domain support makes it feel like our own infrastructure.',
      rating: 5,
    },
    {
      name: 'David Kim',
      role: 'DevOps Engineer',
      company: 'CloudNative Solutions',
      avatar: 'https://i.pravatar.cc/150?img=14',
      content:
        'Deployment was surprisingly simple. The Terraform integration and GitHub Actions workflow had us up and running in under 10 minutes. Impressive!',
      rating: 5,
    },
  ];
</script>

<section
  id="testimonials"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-100 to-base-200"
>
  <div class="container mx-auto px-4">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-12" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-success/10 rounded-full mb-3">
          <Quote size={14} class="text-success" />
          <span class="text-xs font-medium text-success uppercase tracking-wider"
            >Customer Stories</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Loved by <span class="text-success">developers</span> worldwide
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          Join thousands of teams who trust Pixelflare for their image hosting needs
        </p>
      </div>

      <!-- Testimonials Grid -->
      <div
        class="grid grid-cols-1 md:grid-cols-2 gap-6"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.testimonial-card', duration: 600 }}
      >
        {#each testimonials as testimonial, i}
          <div
            class="testimonial-card card-base bg-base-100 border border-base-300/50 opacity-0"
            use:scrollReveal={{ duration: 600, delay: i * 100 }}
          >
            <div class="card-body p-6">
              <!-- Quote Icon -->
              <div class="mb-4">
                <Quote size={32} class="text-success/20" />
              </div>

              <!-- Rating -->
              <div class="flex gap-1 mb-4">
                {#each Array(testimonial.rating) as _}
                  <Star size={16} class="fill-warning text-warning" />
                {/each}
              </div>

              <!-- Content -->
              <p class="text-base-content/80 mb-6 leading-relaxed italic">
                "{testimonial.content}"
              </p>

              <!-- Author -->
              <div class="flex items-center gap-4 mt-auto">
                <img
                  src={testimonial.avatar}
                  alt={testimonial.name}
                  class="w-12 h-12 rounded-full"
                  loading="lazy"
                />
                <div>
                  <div class="font-semibold text-base-content">{testimonial.name}</div>
                  <div class="text-sm text-base-content/60">
                    {testimonial.role} at {testimonial.company}
                  </div>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>

      <!-- Trust Stats -->
      <div
        class="mt-12 flex flex-wrap justify-center gap-8 text-center"
        use:scrollReveal={{ duration: 600, delay: 400 }}
      >
        <div>
          <div class="text-3xl font-bold text-success">4.9/5</div>
          <div class="text-sm text-base-content/60">Average Rating</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">10,000+</div>
          <div class="text-sm text-base-content/60">Active Users</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">99.9%</div>
          <div class="text-sm text-base-content/60">Uptime</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">24/7</div>
          <div class="text-sm text-base-content/60">Support</div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  /* Component-specific styles only */
</style>
