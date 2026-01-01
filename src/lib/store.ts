import { writable, get } from "svelte/store";
import type { ReportData, ColumnDef } from "./types";
import * as api from "./api";

/**
 * Store for managing reports with backend integration
 * Syncs to API endpoints instead of localStorage
 */
function createReportsStore() {
  const { subscribe, set, update } = writable<ReportData[]>([]);

  return {
    subscribe,

    /**
     * Initialize store by fetching reports from backend
     * Call this on app startup
     */
    fetchReports: async () => {
      try {
        const response = await api.listReports();
        // Handle both { data: [...] } and direct [...] response formats
        const reportsData = Array.isArray(response) ? response : (response.data || []);
        const reports: ReportData[] = reportsData.map((report: any) => ({
          id: report.id,
          tenantId: report.tenant_id,
          dataSourceId: report.data_source_id,
          createdAt: new Date(report.created_at || Date.now()).getTime(),
          title: report.title,
          period: report.period,
          headers: [], // Will be populated when editing
          rows: [], // Will be populated when editing
        }));
        set(reports);
        return reports;
      } catch (err) {
        console.error("Failed to fetch reports:", err);
        throw err;
      }
    },

    /**
     * Add a new report to the store after creation on backend
     */
    addReport: (report: ReportData) => {
      update((reports) => [report, ...reports]);
      return report.id;
    },

    /**
     * Update report metadata (title, period, config)
     * Syncs to backend via PUT request
     */
    updateReport: async (id: string | number, partial: Partial<ReportData>) => {
      // Update local store immediately (optimistic update)
      update((reports) => {
        return reports.map((r) =>
          r.id === id ? { ...r, ...partial } : r
        );
      });

      // Sync to backend
      try {
        await api.updateReport(Number(id), {
          title: partial.title,
          period: partial.period,
          config: partial.summary ? { summary: partial.summary } : {},
        });
      } catch (err) {
        console.error("Failed to sync report update:", err);
        // Optionally roll back local state on failure
        throw err;
      }
    },

    /**
     * Delete a report from store and backend
     */
    deleteReport: async (id: string | number) => {
      const numId = Number(id);

      // Sync to backend first
      try {
        await api.deleteReport(numId);
      } catch (err) {
        console.error("Failed to delete report on backend:", err);
        throw err;
      }

      // Remove from local store
      update((reports) => reports.filter((r) => r.id !== id));
    },

    /**
     * Get a report from the store
     */
    getReport: (id: string | number) => {
      const reports = get({ subscribe });
      return reports.find((r) => r.id === id);
    },

    /**
     * Add an empty row to a report
     * This updates local store; sync to backend is handled by syncReport
     */
    addRow: (reportId: string | number) => {
      update((reports) => {
        return reports.map((r) => {
          if (r.id === reportId) {
            const newRow: Record<string, any> = {};
            r.headers.forEach((h) => (newRow[h.id] = ""));
            return { ...r, rows: [...r.rows, newRow] };
          }
          return r;
        });
      });
    },

    /**
     * Add a row with data to a report
     */
    addRowWithData: (reportId: string | number, rowData: Record<string, any>) => {
      update((reports) => {
        return reports.map((r) => {
          if (r.id === reportId) {
            return { ...r, rows: [...r.rows, rowData] };
          }
          return r;
        });
      });
    },

    /**
     * Delete a row from a report
     */
    deleteRow: (reportId: string | number, rowIndex: number) => {
      update((reports) => {
        return reports.map((r) => {
          if (r.id === reportId) {
            const newRows = [...r.rows];
            newRows.splice(rowIndex, 1);
            return { ...r, rows: newRows };
          }
          return r;
        });
      });
    },

    /**
     * Update a specific row in a report
     */
    updateRow: (
      reportId: string | number,
      rowIndex: number,
      rowData: Record<string, any>
    ) => {
      update((reports) => {
        return reports.map((r) => {
          if (r.id === reportId) {
            const newRows = [...r.rows];
            newRows[rowIndex] = rowData;
            return { ...r, rows: newRows };
          }
          return r;
        });
      });
    },

    /**
     * Sync all changes for a report to the backend
     * Call this after making row changes or metadata updates
     */
    syncReport: async (reportId: string | number) => {
      const report = get({ subscribe })?.find((r) => r.id === reportId);
      if (!report) throw new Error("Report not found");

      try {
        await api.updateReport(Number(reportId), {
          title: report.title,
          period: report.period,
          config: {
            headers: report.headers,
            widgets: report.widgets || [],
          },
          rows: report.rows,
        });
      } catch (err) {
        console.error("Failed to sync report to backend:", err);
        throw err;
      }
    },
  };
}

export const reportsStore = createReportsStore();

/**
 * Temporary store for passing data from Upload to Create page
 * Stores the data_source_id and parsed headers/rows from upload
 */
export const tempUploadStore = writable<{
  dataSourceId: number;
  headers: ColumnDef[];
  rows: any[];
} | null>(null);
