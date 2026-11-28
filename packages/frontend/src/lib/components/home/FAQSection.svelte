<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { HelpCircle, ChevronDown } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface FAQ {
    question: string;
    answer: string;
  }

  const faqs: FAQ[] = [
    {
      question: t(m.home_faq_q1),
      answer: t(m.home_faq_a1),
    },
    {
      question: t(m.home_faq_q2),
      answer: t(m.home_faq_a2),
    },
    {
      question: t(m.home_faq_q3),
      answer: t(m.home_faq_a3),
    },
    {
      question: t(m.home_faq_q4),
      answer: t(m.home_faq_a4),
    },
    {
      question: t(m.home_faq_q5),
      answer: t(m.home_faq_a5),
    },
    {
      question: t(m.home_faq_q6),
      answer: t(m.home_faq_a6),
    },
    {
      question: t(m.home_faq_q7),
      answer: t(m.home_faq_a7),
    },
    {
      question: t(m.home_faq_q8),
      answer: t(m.home_faq_a8),
    },
  ];

  let openIndex = $state<number | null>(null);

  function toggleFAQ(index: number) {
    openIndex = openIndex === index ? null : index;
  }
</script>

<section
  id="faq"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-4xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-12" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-info/10 rounded-full mb-3">
          <HelpCircle size={14} class="text-info" />
          <span class="text-xs font-medium text-info uppercase tracking-wider">
            {t(m.home_faq_badge)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html t(m.home_faq_title, {
            questions: `<span class="text-info">${t(m.home_faq_title_questions)}</span>`,
          })}
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          {t(m.home_faq_subtitle)}
        </p>
      </div>

      <!-- FAQ Accordion -->
      <div
        class="space-y-3"
        use:scrollReveal={{ stagger: 80, staggerSelector: '.faq-item', duration: 600 }}
      >
        {#each faqs as faq, i}
          <div class="faq-item opacity-0" use:scrollReveal={{ duration: 600, delay: i * 80 }}>
            <button
              onclick={() => toggleFAQ(i)}
              class="w-full text-left bg-base-100 border border-base-300/50 rounded-lg p-5 hover:border-info/30 transition-all duration-200"
              aria-expanded={openIndex === i}
            >
              <div class="flex items-center justify-between gap-4">
                <h3 class="font-semibold text-base md:text-lg pr-8">{faq.question}</h3>
                <ChevronDown
                  size={20}
                  class="flex-shrink-0 transition-transform duration-200 {openIndex === i
                    ? 'rotate-180'
                    : ''}"
                />
              </div>

              {#if openIndex === i}
                <div class="mt-4 text-base-content/70 leading-relaxed animate-fade-in">
                  {faq.answer}
                </div>
              {/if}
            </button>
          </div>
        {/each}
      </div>

      <!-- CTA -->
      <div class="text-center mt-12" use:scrollReveal={{ duration: 600, delay: 600 }}>
        <p class="text-base-content/70 mb-4">{t(m.home_faq_still_have_questions)}</p>
        <a href="/docs/overview/faq" class="btn btn-outline btn-info">
          {t(m.home_faq_view_full_docs)}
        </a>
      </div>
    </div>
  </div>
</section>

<style>
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-fade-in {
    animation: fadeIn 0.3s ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    .animate-fade-in {
      animation: none;
    }
  }
</style>
