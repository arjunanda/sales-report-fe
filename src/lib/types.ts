export interface ColumnDef {
  id: string;
  label: string;
  type: "text" | "number" | "date" | "currency";
}

export type WidgetType = "status" | "total" | "average" | "count";

export interface ReportWidget {
  id: string;
  type: WidgetType;
  label: string;
  columnId?: string; // For total, average, count
  value?: string; // For status type
  color?: string; // Optional color for the widget
}

/**
 * Frontend representation of a report
 * Used for local state management and UI
 */
export interface ReportData {
  id: string | number;
  tenantId?: number;
  dataSourceId?: number;
  createdAt: number;
  title: string;
  period: string;
  headers: ColumnDef[];
  rows: Record<string, any>[];
  widgets?: ReportWidget[];
  summary?: {
    totalTransactions: number;
    totalRevenue: number;
    averageSales: number;
    generatedText: string;
  };
}

/**
 * Backend response types
 */
export interface Tenant {
  id: number;
  name: string;
  created_at: string;
}

export interface DataSource {
  id: number;
  tenant_id: number;
  file_name: string;
  file_path: string;
  created_at: string;
}

export interface BackendReport {
  id: number;
  tenant_id: number;
  data_source_id: number;
  title: string;
  period: string;
  config: Record<string, any> | null;
  data_source?: DataSource;
  tenant?: Tenant;
  created_at?: string;
  updated_at?: string;
}

export interface BackendReportData {
  count: number;
  total_sales: number;
}
