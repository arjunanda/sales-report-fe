import { writable, get } from "svelte/store";
import { browser } from "$app/environment";
import type { ReportData, ColumnDef } from "./types";

const STORAGE_KEY = "umkm_reports_list";

// Helper to generate ID
function generateId(): string {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
}

function createReportsStore() {
  const stored = browser ? localStorage.getItem(STORAGE_KEY) : null;
  console.log("Store init: stored data length:", stored?.length || 0);
  const initial: ReportData[] = stored ? JSON.parse(stored) : [];
  console.log("Store init: parsed reports count:", initial.length);

  const { subscribe, set, update } = writable<ReportData[]>(initial);

  function save(data: ReportData[]) {
    if (browser) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    set(data);
  }

  return {
    subscribe,
    addReport: (report: Omit<ReportData, "id" | "createdAt">) => {
      let newId = "";
      update((reports) => {
        newId = generateId();
        const newReport: ReportData = {
          ...report,
          id: newId,
          createdAt: Date.now(),
        };
        const newReports = [newReport, ...reports];
        save(newReports);
        return newReports;
      });
      return newId;
    },
    updateReport: (id: string, partial: Partial<ReportData>) => {
      update((reports) => {
        const newReports = reports.map((r) =>
          r.id === id ? { ...r, ...partial } : r
        );
        save(newReports);
        return newReports;
      });
    },
    deleteReport: (id: string) => {
      update((reports) => {
        const newReports = reports.filter((r) => r.id !== id);
        save(newReports);
        return newReports;
      });
    },
    getReport: (id: string) => {
      const reports = get({ subscribe });
      return reports.find((r) => r.id === id);
    },
    // Row operations within a specific report
    addRow: (reportId: string) => {
      update((reports) => {
        const newReports = reports.map((r) => {
          if (r.id === reportId) {
            const newRow: Record<string, any> = {};
            r.headers.forEach((h) => (newRow[h.id] = ""));
            return { ...r, rows: [...r.rows, newRow] };
          }
          return r;
        });
        save(newReports);
        return newReports;
      });
    },
    addRowWithData: (reportId: string, rowData: Record<string, any>) => {
      update((reports) => {
        const newReports = reports.map((r) => {
          if (r.id === reportId) {
            return { ...r, rows: [...r.rows, rowData] };
          }
          return r;
        });
        save(newReports);
        return newReports;
      });
    },
    deleteRow: (reportId: string, rowIndex: number) => {
      update((reports) => {
        const newReports = reports.map((r) => {
          if (r.id === reportId) {
            const newRows = [...r.rows];
            newRows.splice(rowIndex, 1);
            return { ...r, rows: newRows };
          }
          return r;
        });
        save(newReports);
        return newReports;
      });
    },
    updateRow: (
      reportId: string,
      rowIndex: number,
      rowData: Record<string, any>
    ) => {
      update((reports) => {
        const newReports = reports.map((r) => {
          if (r.id === reportId) {
            const newRows = [...r.rows];
            newRows[rowIndex] = rowData;
            return { ...r, rows: newRows };
          }
          return r;
        });
        save(newReports);
        return newReports;
      });
    },
  };
}

export const reportsStore = createReportsStore();

// Temporary store for passing data from Upload to Create page
export const tempUploadStore = writable<{
  headers: string[];
  rows: any[];
} | null>(null);
