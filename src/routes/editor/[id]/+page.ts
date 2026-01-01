import * as api from '$lib/api';
import type { ReportData, BackendReport } from '$lib/types';

export const ssr = false;
export const prerender = false;

export async function load({ params }) {
	const reportId = parseInt(params.id, 10);

	try {
		const response = await api.getReport(reportId);

		// Convert backend response to frontend ReportData format
		const report: ReportData = {
			id: response.report.id,
			tenantId: response.report.tenant_id,
			dataSourceId: response.report.data_source_id,
			createdAt: new Date(response.report.created_at || Date.now()).getTime(),
			title: response.report.title,
			period: response.report.period,
			headers: response.report.config?.headers || [],
			rows: response.report.config?.rows || [],
			summary: {
				totalTransactions: response.data.count,
				totalRevenue: response.data.total_sales,
				averageSales: response.data.total_sales / response.data.count,
				generatedText: ''
			}
		};

		return {
			report,
			aggregatedData: response.data
		};
	} catch (error) {
		console.error('Failed to load report:', error);
		throw error;
	}
}
