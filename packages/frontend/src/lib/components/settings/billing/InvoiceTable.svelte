<script lang="ts">
  import type { InvoiceInfo } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';
  import { formatBillingDate } from '$lib/utils/format';

  interface Props {
    invoices: InvoiceInfo[];
    limit?: number;
  }

  const { invoices, limit = 5 }: Props = $props();

  const displayInvoices = $derived(invoices.slice(0, limit));

  function getStatusClass(status: string): string {
    if (status === 'paid') return 'badge-success';
    if (status === 'open') return 'badge-warning';
    return 'badge-ghost';
  }
</script>

{#if invoices.length > 0}
  <div class="space-y-2">
    <h4 class="font-semibold text-sm">{t(m.billing_recent_invoices)}</h4>
    <div class="overflow-x-auto">
      <table class="table table-sm">
        <thead>
          <tr>
            <th>{t(m.billing_invoice_date)}</th>
            <th>{t(m.billing_invoice_amount)}</th>
            <th>{t(m.billing_invoice_status)}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each displayInvoices as invoice}
            <tr>
              <td>{formatBillingDate(invoice.created)}</td>
              <td>${invoice.amount_paid}</td>
              <td>
                <span class="badge badge-sm {getStatusClass(invoice.status)}">
                  {invoice.status}
                </span>
              </td>
              <td>
                {#if invoice.invoice_pdf}
                  <a
                    href={invoice.invoice_pdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary text-xs"
                  >
                    {t(m.billing_download_pdf)}
                  </a>
                {:else if invoice.hosted_invoice_url}
                  <a
                    href={invoice.hosted_invoice_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary text-xs"
                  >
                    {t(m.billing_view_invoice)}
                  </a>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{/if}
