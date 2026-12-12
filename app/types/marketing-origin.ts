/** Browser-only proof never belongs in links, analytics or provider metadata. */
export interface BrowserMarketingContext {
  journeyId: string
  proof: string
}
