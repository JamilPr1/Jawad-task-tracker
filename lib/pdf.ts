import type { InvoiceSettings, InvoiceSummary } from "./types";

/**
 * Opens print dialog — choose "Save as PDF" or "Microsoft Print to PDF"
 * to download the invoice for your client.
 */
export async function downloadInvoicePdf(
  _settings: InvoiceSettings,
  summary: InvoiceSummary
) {
  if (summary.lines.length === 0) return;
  window.print();
}
