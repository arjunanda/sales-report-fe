# Frontend API Integration Contract

This document specifies the exact API contract expected by the frontend.

## Base URL
```
http://localhost:8080/api/v1
```

## Endpoints

### 1. Upload Data Source
```http
POST /data-sources/upload
Content-Type: multipart/form-data

Body:
  file: <Binary Excel/CSV File>

Response (202 Accepted):
{
  "message": "File uploaded and processing started",
  "data_source_id": 1
}

Error (400/500):
{
  "error": "No file uploaded",
  "message": "Optional detailed error message"
}
```

**Frontend Usage**: [src/lib/api.ts:121](src/lib/api.ts#L121)
```typescript
const response = await api.uploadDataSource(file);
// Returns: { data_source_id, message }
```

---

### 2. Create Report
```http
POST /reports
Content-Type: application/json

Body:
{
  "title": "Laporan Penjualan Januari",
  "period": "Januari 2026",
  "data_source_id": 1,
  "config": {
    "headers": [
      {
        "id": "name",
        "label": "Nama Produk",
        "type": "text"
      }
    ]
  }
}

Response (201 Created):
{
  "id": 1,
  "tenant_id": 1,
  "data_source_id": 1,
  "title": "Laporan Penjualan Januari",
  "period": "Januari 2026",
  "config": { ... },
  "created_at": "2026-01-01T10:00:00Z",
  "updated_at": "2026-01-01T10:00:00Z"
}

Error (400/500):
{
  "error": "Title is required"
}
```

**Frontend Usage**: [src/routes/create/+page.svelte:56](src/routes/create/+page.svelte#L56)
```typescript
const report = await api.createReport({
  title, period, data_source_id, config
});
// Returns report with ID from backend
```

---

### 3. List Reports
```http
GET /reports

Response (200 OK):
{
  "data": [
    {
      "id": 1,
      "tenant_id": 1,
      "data_source_id": 1,
      "title": "Laporan Penjualan Januari",
      "period": "Januari 2026",
      "config": {},
      "created_at": "2026-01-01T10:00:00Z",
      "updated_at": "2026-01-01T10:00:00Z"
    }
  ]
}

Error (500):
{
  "error": "Internal server error"
}
```

**Frontend Usage**: [src/lib/store.ts:25](src/lib/store.ts#L25)
```typescript
await reportsStore.fetchReports();
// Populates store with reports from backend
```

⚠️ **This endpoint is REQUIRED** but may need implementation

---

### 4. Get Report (with Aggregations)
```http
GET /reports/1

Response (200 OK):
{
  "report": {
    "id": 1,
    "tenant_id": 1,
    "data_source_id": 1,
    "title": "Laporan Penjualan Januari",
    "period": "Januari 2026",
    "config": {
      "headers": [
        {
          "id": "product",
          "label": "Produk",
          "type": "text"
        },
        {
          "id": "price",
          "label": "Harga",
          "type": "currency"
        }
      ]
    },
    "data_source": {
      "id": 1,
      "file_name": "data.xlsx",
      "file_path": "./uploads/...",
      "created_at": "2026-01-01T..."
    },
    "created_at": "2026-01-01T10:00:00Z",
    "updated_at": "2026-01-01T10:00:00Z"
  },
  "data": {
    "count": 150,
    "total_sales": 5000000
  }
}

Error (404):
{
  "error": "Report not found"
}

Error (500):
{
  "error": "Internal server error"
}
```

**Frontend Usage**: [src/routes/editor/[id]/+page.ts:9](src/routes/editor/[id]/+page.ts#L9)
```typescript
const response = await api.getReport(id);
// Returns: { report, data }
// data contains: { count, total_sales }
```

---

### 5. Update Report
```http
PUT /reports/1
Content-Type: application/json

Body (partial):
{
  "title": "Updated Title",
  "period": "Updated Period",
  "config": {
    "headers": [...],
    "widgets": [...]
  },
  "rows": [
    { "product": "Item 1", "price": 100000 },
    { "product": "Item 2", "price": 200000 }
  ]
}

Response (200 OK):
{
  "id": 1,
  "tenant_id": 1,
  "data_source_id": 1,
  "title": "Updated Title",
  "period": "Updated Period",
  "config": { ... },
  "created_at": "2026-01-01T10:00:00Z",
  "updated_at": "2026-01-01T10:30:00Z"
}

Error (404):
{
  "error": "Report not found"
}

Error (400):
{
  "error": "Invalid request body"
}
```

**Frontend Usage**: [src/lib/store.ts:64](src/lib/store.ts#L64)
```typescript
await reportsStore.syncReport(reportId);
// Sends full report state including rows
```

⚠️ **This endpoint is REQUIRED** but may need implementation

---

### 6. Delete Report
```http
DELETE /reports/1

Response (200/204):
{}

Error (404):
{
  "error": "Report not found"
}

Error (500):
{
  "error": "Internal server error"
}
```

**Frontend Usage**: [src/routes/+page.svelte:33](src/routes/%2Bpage.svelte#L33)
```typescript
await reportsStore.deleteReport(id);
// Deletes from both backend and frontend store
```

⚠️ **This endpoint is REQUIRED** but may need implementation

---

### 7. Download PDF Report
```http
GET /reports/1/pdf

Response (200 OK):
Content-Type: application/pdf
Content-Disposition: attachment; filename="report.pdf"

Body: <Binary PDF File>

Error (404):
{
  "error": "Report not found"
}

Error (500):
{
  "error": "Failed to generate PDF"
}
```

**Frontend Usage**: [src/routes/editor/[id]/+page.svelte:162](src/routes/editor/[id]/+page.svelte#L162)
```typescript
const blob = await api.downloadPDFReport(id);
// Returns Blob, triggers browser download
```

---

## Response Format Standards

### Success Response
```json
{
  "id": 1,
  "tenant_id": 1,
  "data_source_id": 1,
  "title": "...",
  "period": "...",
  "config": {},
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

### List Response
```json
{
  "data": [
    { /* report 1 */ },
    { /* report 2 */ }
  ]
}
```

### Error Response
```json
{
  "error": "Human readable error message",
  "message": "Optional additional details"
}
```

### Aggregation Response
```json
{
  "count": 150,
  "total_sales": 5000000
}
```

---

## HTTP Status Codes

| Code | Meaning | Frontend Handling |
|------|---------|-------------------|
| 200 | OK | Use response data |
| 201 | Created | Use response data with new ID |
| 202 | Accepted | Processing async, use data_source_id |
| 204 | No Content | Success, no data |
| 400 | Bad Request | Show error message to user |
| 404 | Not Found | Show "Report not found" |
| 500 | Server Error | Show "Server error, try again" |

---

## Data Types

### ColumnDef
```typescript
{
  "id": "column_name",
  "label": "Column Display Name",
  "type": "text" | "number" | "date" | "currency"
}
```

### ReportWidget
```typescript
{
  "id": "widget_1",
  "type": "total" | "average" | "count" | "status",
  "label": "Display Name",
  "columnId": "column_id",  // For numeric widgets
  "value": "Status Value"   // For status widgets
}
```

### ReportConfig
```typescript
{
  "headers": [ColumnDef, ...],
  "widgets": [ReportWidget, ...],
  "rows": [Record<string, any>, ...]  // Optional during create
}
```

---

## Error Handling

The frontend [src/lib/api.ts](src/lib/api.ts) includes automatic error handling:

```typescript
try {
  const result = await api.getReport(id);
} catch (error) {
  if (error instanceof APIError) {
    console.error(`HTTP ${error.status}: ${error.message}`);
    // error.body contains response JSON
  }
}
```

All API errors are thrown as `APIError` with:
- `status`: HTTP status code
- `message`: Error message
- `body`: Full response body

---

## CORS Configuration

If frontend and backend are on different domains, enable CORS:

```http
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization
```

---

## Testing with cURL

```bash
# Upload file
curl -X POST http://localhost:8080/api/v1/data-sources/upload \
  -F "file=@/path/to/file.xlsx"

# Create report
curl -X POST http://localhost:8080/api/v1/reports \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","period":"2026","data_source_id":1,"config":{}}'

# Get report
curl http://localhost:8080/api/v1/reports/1

# List reports
curl http://localhost:8080/api/v1/reports

# Update report
curl -X PUT http://localhost:8080/api/v1/reports/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated"}'

# Delete report
curl -X DELETE http://localhost:8080/api/v1/reports/1

# Download PDF
curl -o report.pdf http://localhost:8080/api/v1/reports/1/pdf
```
