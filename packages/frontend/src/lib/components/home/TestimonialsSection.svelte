<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Quote, Star } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import '$lib/styles/card-base.css';

  interface Testimonial {
    nameKey: string;
    roleKey: string;
    companyKey: string;
    avatar: string;
    quoteKey: string;
    rating: number;
  }

  const testimonials: Testimonial[] = [
    {
      nameKey: 'home_testimonials_customer1_name',
      roleKey: 'home_testimonials_customer1_role',
      companyKey: 'home_testimonials_customer1_company',
      avatar: 'https://i.pravatar.cc/150?img=1',
      quoteKey: 'home_testimonials_customer1_quote',
      rating: 5,
    },
    {
      nameKey: 'home_testimonials_customer2_name',
      roleKey: 'home_testimonials_customer2_role',
      companyKey: 'home_testimonials_customer2_company',
      avatar: 'https://i.pravatar.cc/150?img=12',
      quoteKey: 'home_testimonials_customer2_quote',
      rating: 5,
    },
    {
      nameKey: 'home_testimonials_customer3_name',
      roleKey: 'home_testimonials_customer3_role',
      companyKey: 'home_testimonials_customer3_company',
      avatar: 'https://i.pravatar.cc/150?img=5',
      quoteKey: 'home_testimonials_customer3_quote',
      rating: 5,
    },
    {
      nameKey: 'home_testimonials_customer4_name',
      roleKey: 'home_testimonials_customer4_role',
      companyKey: 'home_testimonials_customer4_company',
      avatar: 'https://i.pravatar.cc/150?img=14',
      quoteKey: 'home_testimonials_customer4_quote',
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
          <span class="text-xs font-medium text-success uppercase tracking-wider">
            {t(m.home_testimonials_badge)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          {t(m.home_testimonials_title, {
            developers: `<span class="text-success">${t(m.home_testimonials_title_developers)}</span>`,
          })}
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          {t(m.home_testimonials_subtitle)}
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
                "{t(
                  m[testimonial.quoteKey as keyof typeof m] as (
                    inputs?: never,
                    options?: never
                  ) => string
                )}"
              </p>

              <!-- Author -->
              <div class="flex items-center gap-4 mt-auto">
                <img
                  src={testimonial.avatar}
                  alt={t(
                    m[testimonial.nameKey as keyof typeof m] as (
                      inputs?: never,
                      options?: never
                    ) => string
                  )}
                  class="w-12 h-12 rounded-full"
                  loading="lazy"
                />
                <div>
                  <div class="font-semibold text-base-content">
                    {t(
                      m[testimonial.nameKey as keyof typeof m] as (
                        inputs?: never,
                        options?: never
                      ) => string
                    )}
                  </div>
                  <div class="text-sm text-base-content/60">
                    {t(
                      m[testimonial.roleKey as keyof typeof m] as (
                        inputs?: never,
                        options?: never
                      ) => string
                    )}
                    at {t(
                      m[testimonial.companyKey as keyof typeof m] as (
                        inputs?: never,
                        options?: never
                      ) => string
                    )}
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
          <div class="text-3xl font-bold text-success">{t(m.home_testimonials_stat_rating)}</div>
          <div class="text-sm text-base-content/60">{t(m.home_testimonials_stat_rating_label)}</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">{t(m.home_testimonials_stat_users)}</div>
          <div class="text-sm text-base-content/60">{t(m.home_testimonials_stat_users_label)}</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">{t(m.home_testimonials_stat_uptime)}</div>
          <div class="text-sm text-base-content/60">{t(m.home_testimonials_stat_uptime_label)}</div>
        </div>
        <div>
          <div class="text-3xl font-bold text-success">{t(m.home_testimonials_stat_support)}</div>
          <div class="text-sm text-base-content/60">
            {t(m.home_testimonials_stat_support_label)}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  /* Component-specific styles only */
</style>
