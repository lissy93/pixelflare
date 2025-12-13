<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { HelpCircle, ChevronDown } from 'lucide-svelte';

  interface FAQ {
    question: string;
    answer: string;
  }

  const faqs: FAQ[] = [
    {
      question: 'Is Pixelflare really free?',
      answer:
        'Yes! Pixelflare has a generous free tier that includes unlimited image uploads, 100GB bandwidth per month, and all core features. For higher usage, we offer affordable paid plans.',
    },
    {
      question: 'How does the on-the-fly image resizing work?',
      answer:
        'Simply add URL parameters like /w300 or /h200 to any image URL. Pixelflare automatically generates and caches the resized version at the edge for lightning-fast delivery.',
    },
    {
      question: 'Can I use my own domain?',
      answer:
        'Absolutely! Custom domains are fully supported. You can serve images from cdn.yourdomain.com with just a few DNS records. SSL certificates are automatically provisioned.',
    },
    {
      question: 'What happens to my images if I stop using Pixelflare?',
      answer:
        'Your images are yours forever. Download them all via our API or bulk export tool. We also support automated S3 sync, so you always have a backup of your entire library.',
    },
    {
      question: 'Is Pixelflare self-hostable?',
      answer:
        'Yes! Pixelflare is fully open source and can be self-hosted on Cloudflare Workers. Deploy your own instance in minutes using our automated GitHub Actions workflow.',
    },
    {
      question: 'How does AI-powered search work?',
      answer:
        'We use Cloudflare Workers AI to automatically tag and caption your images. Search works across image content, EXIF data, custom tags, and AI-generated descriptions.',
    },
    {
      question: 'What are the API rate limits?',
      answer:
        'Free tier: 100 requests/second. Paid plans offer higher limits. Rate limits are per-account and reset every second. Generous enough for most applications.',
    },
    {
      question: 'Do you offer enterprise support?',
      answer:
        'Yes! Enterprise customers get dedicated support, SLA guarantees, custom deployment assistance, and priority feature requests. Contact us for a custom plan.',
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
          <span class="text-xs font-medium text-info uppercase tracking-wider"
            >Frequently Asked Questions</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Got <span class="text-info">questions</span>?
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          Find answers to common questions about Pixelflare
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
        <p class="text-base-content/70 mb-4">Still have questions?</p>
        <a href="/docs/overview/faq" class="btn btn-outline btn-info">
          View Full FAQ Documentation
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
