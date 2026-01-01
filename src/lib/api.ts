/**
 * API Service Layer
 * Centralized client for communicating with the backend API
 * Base URL: http://localhost:8080/api/v1
 */

const API_BASE_URL = "http://localhost:8080/api/v1";

// ============ Type Definitions ============

export interface UploadDataSourceResponse {
  message: string;
  data_source_id: number;
}

export interface ColumnDef {
  id: string;
  label: string;
  type: "text" | "number" | "date" | "currency";
}

export interface CreateReportPayload {
  title: string;
  period: string;
  data_source_id: number;
  config?: Record<string, any>;
}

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

export interface ReportResponse {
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

export interface ReportDataResponse {
  count: number;
  total_sales: number;
}

export interface GetReportResponse {
  report: ReportResponse;
  data: ReportDataResponse;
}

export interface ListReportsResponse {
  data: ReportResponse[];
}

export interface UpdateReportPayload {
  title?: string;
  period?: string;
  config?: Record<string, any>;
  rows?: Record<string, any>[];
}

// ============ Error Handling ============

export class APIError extends Error {
  constructor(
    public status: number,
    public body: any,
    message?: string
  ) {
    super(message || `API Error: ${status}`);
    this.name = "APIError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: response.statusText };
    }
    throw new APIError(
      response.status,
      errorData,
      errorData.error || errorData.message || `HTTP ${response.status}`
    );
  }

  // Handle blob for PDF downloads
  if (response.headers.get("content-type")?.includes("application/pdf")) {
    return (await response.blob()) as T;
  }

  return response.json();
}

// ============ API Functions ============

/**
 * Upload a data source (Excel/CSV file)
 * POST /data-sources/upload
 * Returns 202 Accepted with data_source_id
 */
export async function uploadDataSource(
  file: File
): Promise<UploadDataSourceResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/data-sources/upload`, {
    method: "POST",
    body: formData,
  });

  return handleResponse<UploadDataSourceResponse>(response);
}

/**
 * Create a new report configuration
 * POST /reports
 * Returns 201 Created with full report object
 */
export async function createReport(
  payload: CreateReportPayload
): Promise<ReportResponse> {
  const response = await fetch(`${API_BASE_URL}/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<ReportResponse>(response);
}

/**
 * Get a specific report with aggregated data
 * GET /reports/:id
 * Returns 200 OK with report and aggregated data
 */
export async function getReport(id: number): Promise<GetReportResponse> {
  const response = await fetch(`${API_BASE_URL}/reports/${id}`);
  return handleResponse<GetReportResponse>(response);
}

/**
 * List all reports (for dashboard)
 * GET /reports
 * Note: This endpoint may need to be implemented on backend
 * Fallback: Frontend can maintain list in store
 */
export async function listReports(): Promise<ListReportsResponse> {
  const response = await fetch(`${API_BASE_URL}/reports`);
  return handleResponse<ListReportsResponse>(response);
}

/**
 * Update a report (metadata, config, or rows)
 * PUT /reports/:id
 * Note: This endpoint may need to be implemented on backend
 * For now, only updates metadata (title, period, config)
 */
export async function updateReport(
  id: number,
  payload: UpdateReportPayload
): Promise<ReportResponse> {
  const response = await fetch(`${API_BASE_URL}/reports/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<ReportResponse>(response);
}

/**
 * Delete a report
 * DELETE /reports/:id
 * Note: This endpoint may need to be implemented on backend
 */
export async function deleteReport(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/reports/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: response.statusText };
    }
    throw new APIError(
      response.status,
      errorData,
      errorData.error || errorData.message || `HTTP ${response.status}`
    );
  }
}

/**
 * Download PDF report
 * GET /reports/:id/pdf
 * Returns 200 OK with PDF binary
 */
export async function downloadPDFReport(id: number): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/reports/${id}/pdf`);

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: response.statusText };
    }
    throw new APIError(
      response.status,
      errorData,
      errorData.error || errorData.message || `HTTP ${response.status}`
    );
  }

  return response.blob();
}
