export interface SpreadsheetSummary {
  id: string
  title: string
  updatedAt: string
}

export const spreadsheetApi = {
  async fetchSheetList(): Promise<SpreadsheetSummary[]> {
    // TODO: replace with real backend request.
    return Promise.resolve([])
  },
}
