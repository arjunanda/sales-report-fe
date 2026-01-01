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

export interface ReportData {
  id: string;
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
