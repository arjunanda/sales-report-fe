<script lang="ts">
	import { page } from '$app/stores';
	import { reportsStore } from '$lib/store';
	import { goto } from '$app/navigation';
	import * as XLSX from 'xlsx';
	import * as api from '$lib/api';
	import type { ReportData, ReportWidget, WidgetType } from '$lib/types';

	interface PageData {
		report: ReportData;
		aggregatedData: { count: number; total_sales: number };
	}

	let data = $page.data as PageData;
	let report = $state<ReportData>(data.report);
	let isGeneratingPdf = $state(false);
	let isDeleting = $state(false);
	let errorMessage = $state('');

	// Modal State (Row Editor)
	let showModal = $state(false);
	let editingRowIndex = $state<number | null>(null);
	let editingRowData = $state<Record<string, any>>({});

	// Modal State (Widget Editor)
	let showWidgetModal = $state(false);
	let editingWidgets = $state<ReportWidget[]>([]);

	function saveMetadata() {
		if (!report) return;
		try {
			reportsStore.updateReport(report.id, {
				title: report.title,
				period: report.period,
				widgets: report.widgets
			});
		} catch (err) {
			console.error('Failed to save metadata:', err);
			errorMessage = 'Gagal menyimpan perubahan. Silakan coba lagi.';
		}
	}

	// Row Modal Actions
	function openAddModal() {
		if (!report) return;
		editingRowIndex = null;
		editingRowData = {};
		report.headers.forEach(h => editingRowData[h.id] = '');
		showModal = true;
	}

	function openEditModal(index: number) {
		if (!report) return;
		editingRowIndex = index;
		editingRowData = { ...report.rows[index] };
		showModal = true;
	}

	function saveRow() {
		if (!report) return;

		if (editingRowIndex !== null) {
			reportsStore.updateRow(report.id, editingRowIndex, editingRowData);
		} else {
			reportsStore.addRowWithData(report.id, editingRowData);
		}

		// Sync to backend
		try {
			reportsStore.syncReport(report.id);
		} catch (err) {
			console.error('Failed to sync row changes:', err);
			errorMessage = 'Perubahan baris disimpan lokal, tetapi gagal sinkronisasi ke server.';
		}

		showModal = false;
	}

	function deleteRow(index: number) {
		if (!report || !confirm('Hapus baris ini?')) return;

		reportsStore.deleteRow(report.id, index);

		// Sync to backend
		try {
			reportsStore.syncReport(report.id);
		} catch (err) {
			console.error('Failed to sync row deletion:', err);
			errorMessage = 'Penghapusan baris disimpan lokal, tetapi gagal sinkronisasi ke server.';
		}
	}

	// Widget Modal Actions
	function openWidgetModal() {
		if (!report) return;
		editingWidgets = JSON.parse(JSON.stringify(report.widgets || []));
		showWidgetModal = true;
	}

	function addWidget() {
		const newWidget: ReportWidget = {
			id: Math.random().toString(36).substring(7),
			type: 'total',
			label: 'Ringkasan Baru',
			columnId: report?.headers[0]?.id || ''
		};
		editingWidgets = [...editingWidgets, newWidget];
	}

	function removeWidget(id: string) {
		editingWidgets = editingWidgets.filter(w => w.id !== id);
	}

	function saveWidgets() {
		if (!report) return;
		report.widgets = [...editingWidgets];
		saveMetadata();
		showWidgetModal = false;
	}

	// Widget Calculation
	function calculateWidgetValue(widget: ReportWidget) {
		if (!report) return '-';
		if (widget.type === 'status') return widget.value || '-';

		const column = report.headers.find(h => h.id === widget.columnId);
		if (!column) return '-';

		const values = report.rows.map(r => Number(r[column.id])).filter(v => !isNaN(v));

		if (widget.type === 'total') {
			const sum = values.reduce((a, b) => a + b, 0);
			return formatValue(sum, column.type);
		}

		if (widget.type === 'average') {
			if (values.length === 0) return '0';
			const avg = values.reduce((a, b) => a + b, 0) / values.length;
			return formatValue(avg, column.type);
		}

		if (widget.type === 'count') {
			return values.length.toString();
		}

		return '-';
	}

	// Exports
	async function exportPDF() {
		if (!report) return;
		isGeneratingPdf = true;
		errorMessage = '';

		try {
			// Use backend PDF endpoint
			const blob = await api.downloadPDFReport(Number(report.id));
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `${report.title || 'Laporan'}.pdf`;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			window.URL.revokeObjectURL(url);
		} catch (err: any) {
			console.error('Failed to generate PDF:', err);
			errorMessage = err.message || 'Gagal membuat PDF. Silakan coba lagi.';
		} finally {
			isGeneratingPdf = false;
		}
	}

	function exportXLS() {
		if (!report) return;
		const exportRows = report.rows.map(row => {
			const newRow: Record<string, any> = {};
			report!.headers.forEach(h => {
				newRow[h.label] = row[h.id];
			});
			return newRow;
		});

		const ws = XLSX.utils.json_to_sheet(exportRows);
		const wb = XLSX.utils.book_new();
		XLSX.utils.book_append_sheet(wb, ws, "Laporan");
		XLSX.writeFile(wb, `${report.title || 'Laporan'}.xlsx`);
	}

	function exportCSV() {
		if (!report) return;
		const exportRows = report.rows.map(row => {
			const newRow: Record<string, any> = {};
			report!.headers.forEach(h => {
				newRow[h.label] = row[h.id];
			});
			return newRow;
		});

		const ws = XLSX.utils.json_to_sheet(exportRows);
		const csv = XLSX.utils.sheet_to_csv(ws);
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${report.title || 'Laporan'}.csv`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}

	// Formatters
	function formatValue(value: any, type: string) {
		if (value === '' || value === null || value === undefined) return '-';
		if (type === 'currency') {
			return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value));
		}
		if (type === 'date') {
			const date = new Date(value);
			if (!isNaN(date.getTime())) {
				return date.toLocaleDateString('id-ID');
			}
			return value;
		}
		return value;
	}
</script>

<div class="min-h-screen bg-gray-100 flex flex-col">
	<!-- Error Message -->
	{#if errorMessage}
		<div class="bg-red-50 border-b border-red-200 text-red-700 px-4 py-3" role="alert">
			<span class="block sm:inline">{errorMessage}</span>
		</div>
	{/if}

	<!-- Top Bar -->
	<header class="bg-white shadow-sm z-10 sticky top-0">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
			<div class="flex items-center gap-4 w-full sm:w-auto">
				<button onclick={() => goto('/')} class="text-gray-500 hover:text-gray-700" aria-label="Kembali">
					<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
					</svg>
				</button>
				<h1 class="text-xl font-bold text-gray-900">Editor Laporan</h1>
			</div>
			
			<div class="flex gap-2 w-full sm:w-auto justify-end">
				<button onclick={exportCSV} class="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
					CSV
				</button>
				<button onclick={exportXLS} class="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
					Excel
				</button>
				<button 
					onclick={exportPDF} 
					disabled={isGeneratingPdf}
					class="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
				>
					{#if isGeneratingPdf}
						<svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
							<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
							<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
						</svg>
						Generating...
					{:else}
						PDF
					{/if}
				</button>
			</div>
		</div>
	</header>

	{#if report}
		<!-- Main Content -->
		<main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
			
			<!-- Metadata Section -->
			<div class="bg-white rounded-lg shadow p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-6 border border-gray-100">
				<div>
					<label for="report-title" class="block text-sm font-semibold text-gray-700 mb-1">Judul Laporan</label>
					<input
						type="text"
						id="report-title"
						bind:value={report.title}
						oninput={saveMetadata}
						class="block w-full rounded-lg border-gray-300 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm p-2.5 border transition-all"
						placeholder="Contoh: Laporan Penjualan Januari"
					/>
				</div>
				<div>
					<label for="report-period" class="block text-sm font-semibold text-gray-700 mb-1">Periode</label>
					<input
						type="text"
						id="report-period"
						bind:value={report.period}
						oninput={saveMetadata}
						class="block w-full rounded-lg border-gray-300 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm p-2.5 border transition-all"
						placeholder="Contoh: 1 - 31 Januari 2024"
					/>
				</div>
			</div>

			<!-- Widgets / Summary Cards -->
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
				{#each report.widgets || [] as widget}
					<div class="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between relative group">
						<div>
							<p class="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">{widget.label}</p>
							<p class="text-2xl font-black text-gray-900 truncate">
								{calculateWidgetValue(widget)}
							</p>
						</div>
						<div class="mt-2 flex items-center gap-2">
							<span class="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold uppercase">
								{widget.type}
							</span>
						</div>
					</div>
				{/each}
				
				<!-- Empty Widgets State -->
				{#if !report.widgets || report.widgets.length === 0}
					<div class="sm:col-span-2 lg:col-span-4 bg-blue-50 border-2 border-dashed border-blue-200 rounded-xl p-8 text-center">
						<p class="text-blue-600 font-medium">Belum ada ringkasan laporan. Klik "Edit Ringkasan" untuk menambahkan.</p>
					</div>
				{/if}
			</div>

			<!-- Data Table Section -->
			<div class="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
				<div class="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center bg-gray-50 gap-4">
					<h2 class="text-lg font-bold text-gray-900">Data Laporan</h2>
					<div class="flex gap-3 w-full sm:w-auto">
						<button
							onclick={openWidgetModal}
							class="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-2 border border-blue-600 rounded-lg text-sm font-bold text-blue-600 bg-white hover:bg-blue-50 transition-all"
						>
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
							</svg>
							Edit Ringkasan
						</button>
						<button
							onclick={openAddModal}
							class="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-green-600 hover:bg-green-700 transition-all"
						>
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
							</svg>
							Tambah Data
						</button>
					</div>
				</div>
				
				<div class="overflow-x-auto">
					<table class="min-w-full divide-y divide-gray-200">
						<thead class="bg-gray-50">
							<tr>
								<th scope="col" class="px-6 py-3 text-left text-[10px] font-bold text-gray-500 uppercase tracking-widest w-12">
									#
								</th>
								{#each report.headers as header}
									<th scope="col" class="px-6 py-3 text-left text-[10px] font-bold text-gray-500 uppercase tracking-widest min-w-[150px]">
										{header.label}
									</th>
								{/each}
								<th scope="col" class="relative px-6 py-3 w-40">
									<span class="sr-only">Actions</span>
								</th>
							</tr>
						</thead>
						<tbody class="bg-white divide-y divide-gray-200">
							{#each report.rows as row, rowIndex}
								<tr class="hover:bg-blue-50/30 transition-colors group">
									<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-400 font-medium">
										{rowIndex + 1}
									</td>
									{#each report.headers as header}
										<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
											{formatValue(row[header.id], header.type)}
										</td>
									{/each}
									<td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
										<div class="flex justify-end gap-3">
											<button
												onclick={() => openEditModal(rowIndex)}
												class="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-bold rounded-md text-blue-600 bg-white hover:bg-blue-600 hover:text-white transition-all"
											>
												Update
											</button>
											<button
												onclick={() => deleteRow(rowIndex)}
												class="text-red-400 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 transition-all"
												title="Hapus"
											>
												<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
												</svg>
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				
				{#if report.rows.length === 0}
					<div class="text-center py-16 bg-white">
						<div class="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
							<svg class="h-8 w-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
							</svg>
						</div>
						<p class="text-gray-500 font-medium">Belum ada data laporan.</p>
						<button onclick={openAddModal} class="mt-4 text-blue-600 font-bold hover:underline">Tambah Data Pertama</button>
					</div>
				{/if}
			</div>
		</main>
	{:else}
		<div class="flex-1 flex flex-col items-center justify-center p-8 bg-gray-50">
			<div class="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mb-6"></div>
			<h2 class="text-xl font-semibold text-gray-700">Memuat Laporan...</h2>
			<p class="text-gray-500 mt-2">Mohon tunggu sebentar, sedang mengambil data dari penyimpanan.</p>
			<button 
				onclick={() => goto('/')}
				class="mt-8 px-6 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
			>
				Kembali ke Dashboard
			</button>
		</div>
	{/if}

	<!-- Row Editor Modal -->
	{#if showModal && report}
		<div class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
			<div class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" aria-hidden="true" onclick={() => showModal = false}></div>
			<div class="relative bg-white rounded-2xl text-left shadow-2xl transform transition-all w-full max-w-2xl z-10 border border-gray-100 overflow-hidden">
				<div class="px-6 pt-6 pb-4 sm:p-8 sm:pb-6">
					<div class="flex justify-between items-center mb-6 border-b pb-4">
						<h3 class="text-xl font-bold text-gray-900">
							{editingRowIndex !== null ? 'Update Data Laporan' : 'Tambah Data Baru'}
						</h3>
						<button onclick={() => showModal = false} class="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full" aria-label="Tutup">
							<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</button>
					</div>
					
					<div class="space-y-5 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
						{#each report.headers as header}
							<div class="group">
								<label for={header.id} class="block text-sm font-semibold text-gray-700 mb-1.5 group-focus-within:text-blue-600 transition-colors">
									{header.label}
								</label>
								<div class="relative">
									{#if header.type === 'number' || header.type === 'currency'}
										<div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
											<span class="text-gray-500 sm:text-sm">{header.type === 'currency' ? 'Rp' : '#'}</span>
										</div>
										<input
											type="number"
											id={header.id}
											bind:value={editingRowData[header.id]}
											class="block w-full pl-10 pr-4 py-3 rounded-lg border-gray-300 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-all border"
											placeholder="0"
										/>
									{:else if header.type === 'date'}
										<input
											type="date"
											id={header.id}
											bind:value={editingRowData[header.id]}
											class="block w-full px-4 py-3 rounded-lg border-gray-300 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-all border"
										/>
									{:else}
										<input
											type="text"
											id={header.id}
											bind:value={editingRowData[header.id]}
											class="block w-full px-4 py-3 rounded-lg border-gray-300 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-all border"
											placeholder="Masukkan {header.label.toLowerCase()}..."
										/>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</div>
				
				<div class="bg-gray-50 px-6 py-4 sm:px-8 flex flex-col sm:flex-row-reverse gap-3">
					<button onclick={saveRow} class="inline-flex justify-center rounded-lg shadow-md px-6 py-2.5 bg-blue-600 text-base font-bold text-white hover:bg-blue-700 sm:text-sm transition-all">
						Simpan Data
					</button>
					<button onclick={() => showModal = false} class="inline-flex justify-center rounded-lg border border-gray-300 px-6 py-2.5 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 sm:text-sm transition-all">
						Batal
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Widget Editor Modal -->
	{#if showWidgetModal && report}
		<div class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
			<div class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" aria-hidden="true" onclick={() => showWidgetModal = false}></div>
			<div class="relative bg-white rounded-2xl text-left shadow-2xl transform transition-all w-full max-w-3xl z-10 border border-gray-100 overflow-hidden">
				<div class="px-6 pt-6 pb-4 sm:p-8 sm:pb-6">
					<div class="flex justify-between items-center mb-6 border-b pb-4">
						<div>
							<h3 class="text-xl font-bold text-gray-900">Edit Ringkasan Laporan</h3>
							<p class="text-sm text-gray-500">Sesuaikan kartu ringkasan yang muncul di bagian atas laporan.</p>
						</div>
						<button onclick={() => showWidgetModal = false} class="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full">
							<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</button>
					</div>
					
					<div class="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
						{#each editingWidgets as widget, idx}
							<div class="p-4 bg-gray-50 rounded-xl border border-gray-200 relative group">
								<button 
									aria-label="Hapus Widget"
									onclick={() => removeWidget(widget.id)}
									class="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
								>
									<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
									</svg>
								</button>
								
								<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
									<div>
										<label  class="block text-xs font-bold text-gray-500 uppercase mb-1">Tipe</label>
										<select 
											bind:value={widget.type}
											class="w-full rounded-lg border-gray-300 text-sm p-2 border focus:ring-blue-500"
											aria-label="Tipe Widget"
										>
											<option value="status">Status (Teks Bebas)</option>
											<option value="total">Total (Penjumlahan)</option>
											<option value="average">Rata-rata</option>
											<option value="count">Jumlah Baris</option>
										</select>
									</div>
									<div>
										<label class="block text-xs font-bold text-gray-500 uppercase mb-1">Label</label>
										<input 
											type="text" 
											bind:value={widget.label}
											class="w-full rounded-lg border-gray-300 text-sm p-2 border focus:ring-blue-500"
											placeholder="Contoh: Total Omzet"
										/>
									</div>
									<div>
										{#if widget.type === 'status'}
											<label class="block text-xs font-bold text-gray-500 uppercase mb-1">Isi Status</label>
											<input 
												type="text" 
												bind:value={widget.value}
												class="w-full rounded-lg border-gray-300 text-sm p-2 border focus:ring-blue-500"
												placeholder="Contoh: Selesai"
											/>
										{:else}
											<label class="block text-xs font-bold text-gray-500 uppercase mb-1">Pilih Kolom Data</label>
											<select 
												bind:value={widget.columnId}
												class="w-full rounded-lg border-gray-300 text-sm p-2 border focus:ring-blue-500"
												aria-label="Kolom Data"
											>
												{#each report.headers as header}
													<option value={header.id}>{header.label}</option>
												{/each}
											</select>
										{/if}
									</div>
								</div>
							</div>
						{/each}
						
						<button 
							onclick={addWidget}
							class="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 font-bold hover:border-blue-500 hover:text-blue-500 transition-all flex items-center justify-center gap-2"
						>
							<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
							</svg>
							Tambah Kartu Ringkasan
						</button>
					</div>
				</div>
				
				<div class="bg-gray-50 px-6 py-4 sm:px-8 flex flex-col sm:flex-row-reverse gap-3">
					<button onclick={saveWidgets} class="inline-flex justify-center rounded-lg shadow-md px-6 py-2.5 bg-blue-600 text-base font-bold text-white hover:bg-blue-700 sm:text-sm transition-all">
						Simpan Ringkasan
					</button>
					<button onclick={() => showWidgetModal = false} class="inline-flex justify-center rounded-lg border border-gray-300 px-6 py-2.5 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 sm:text-sm transition-all">
						Batal
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.custom-scrollbar::-webkit-scrollbar {
		width: 6px;
	}
	.custom-scrollbar::-webkit-scrollbar-track {
		background: #f1f1f1;
		border-radius: 10px;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb {
		background: #cbd5e1;
		border-radius: 10px;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb:hover {
		background: #94a3b8;
	}
</style>
