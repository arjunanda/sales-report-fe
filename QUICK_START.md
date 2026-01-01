# API Integration Quick Start

## What Changed?

The sales-report-fe now communicates with your REST API backend instead of storing everything in the browser.

## 🚦 Setup Checklist

### 1. Verify Backend is Running
```bash
# Test the API is accessible
curl http://localhost:8080/api/v1/reports
```

### 2. Install Frontend Dependencies
```bash
cd /Users/rbz-03-mac/developments/frontend/sales-report-fe
npm install
```

### 3. Start Frontend Dev Server
```bash
npm run dev
# Opens http://localhost:5173
```

### 4. Test Basic Flow
1. **Upload**: Dashboard → "Buat Laporan Baru" → "Upload File"
2. **Create**: Configure columns → "Simpan & Lanjutkan"
3. **Edit**: Add/edit data rows → Auto-saves
4. **Download**: Click PDF to download generated report
5. **Delete**: Delete report from dashboard

## 🔧 Important Files

| File | Purpose |
|------|---------|
| [src/lib/api.ts](src/lib/api.ts) | All API calls to backend |
| [src/lib/store.ts](src/lib/store.ts) | State management + sync |
| [src/routes/+page.svelte](src/routes/+page.svelte) | Dashboard |
| [src/routes/upload/+page.svelte](src/routes/upload/+page.svelte) | Upload page |
| [src/routes/create/+page.svelte](src/routes/create/+page.svelte) | Create report page |
| [src/routes/editor/[id]/+page.svelte](src/routes/editor/[id]/+page.svelte) | Editor page |

## 🌐 API Endpoints Used

```
POST   /data-sources/upload    ← Upload Excel/CSV file
POST   /reports                ← Create new report
GET    /reports                ← List all reports (may need implementation)
GET    /reports/:id            ← Get report details + aggregations
PUT    /reports/:id            ← Update report (may need implementation)
DELETE /reports/:id            ← Delete report (may need implementation)
GET    /reports/:id/pdf        ← Download PDF
```

## ⚠️ Required Backend Endpoints

These 3 endpoints **MUST** be implemented for full functionality:
- [ ] `GET /reports` - List all reports
- [ ] `PUT /reports/:id` - Update report metadata/config
- [ ] `DELETE /reports/:id` - Delete report

Without these, the frontend can still upload and create reports, but cannot list, update, or delete them reliably.

## 🔄 Data Sync

### Automatic Sync Points
- ✅ Create report → Immediately sent to backend
- ✅ Edit title/period → Auto-synced when field loses focus
- ✅ Add/edit/delete rows → Synced immediately
- ✅ PDF download → Fetched from backend

### Manual Operations
- Upload file → 202 Accepted, processing happens async on backend
- Delete report → Requires confirmation, then deleted from both backend and frontend

## 🆘 Troubleshooting

### "Cannot connect to API"
**Solution**: Ensure backend is running on `http://localhost:8080/api/v1`

To change the API URL, edit [src/lib/api.ts](src/lib/api.ts):
```typescript
const API_BASE_URL = "http://your-api-url/api/v1";
```

### "Report not found after creation"
**Solution**: Backend `POST /reports` response must include:
```json
{
  "id": 1,
  "tenant_id": 1,
  "data_source_id": 1,
  "title": "...",
  "period": "...",
  "config": {},
  "created_at": "2026-01-01T..."
}
```

### "PDF download fails"
**Solution**: Ensure `GET /reports/:id/pdf` returns:
- Status: 200
- Header: `Content-Type: application/pdf`
- Body: Binary PDF file

### Row updates not persisting
**Solution**: Ensure `PUT /reports/:id` endpoint:
- Accepts request body with `rows` array
- Updates report in database
- Returns 200 with updated report object

## 📚 Full Documentation

See [INTEGRATION_SUMMARY.md](INTEGRATION_SUMMARY.md) for detailed information about:
- All changes made
- Data flow diagrams
- How to test each feature
- Known limitations and TODOs
- Next steps for production

## ✨ Key Features

- ✅ File upload with async processing
- ✅ Report creation with data sources
- ✅ Real-time data editing with auto-sync
- ✅ PDF generation on backend
- ✅ Multi-sheet support (Excel)
- ✅ Type detection (text, number, currency, date)
- ✅ Responsive UI
- ✅ Error handling with user feedback
