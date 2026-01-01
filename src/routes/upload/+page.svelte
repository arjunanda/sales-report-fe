<script lang="ts">
	import { tempUploadStore } from '$lib/store';
	import { goto } from '$app/navigation';
	import * as api from '$lib/api';
	import type { ColumnDef } from '$lib/types';

	let isDragging = $state(false);
	let isUploading = $state(false);
	let errorMessage = $state('');

	async function handleFiles(files: FileList | null) {
		if (!files || files.length === 0) return;

		const file = files[0];

		// Validate file size (10MB limit)
		const maxSize = 10 * 1024 * 1024; // 10MB
		if (file.size > maxSize) {
			errorMessage = 'Ukuran file terlalu besar. Maksimal 10MB.';
			return;
		}

		if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
			errorMessage = 'Format file tidak didukung. Harap upload file Excel (.xlsx, .xls) atau CSV.';
			return;
		}

		isUploading = true;
		errorMessage = '';

		try {
			// Step 1: Upload to backend API
			const uploadResponse = await api.uploadDataSource(file);
			const dataSourceId = uploadResponse.data_source_id;

			// Step 2: Still use local /api/parse to get column types (for quick feedback)
			// This keeps column detection client-side for faster UX
			const formData = new FormData();
			formData.append('file', file);

			const parseResponse = await fetch('/api/parse', {
				method: 'POST',
				body: formData
			});

			if (!parseResponse.ok) {
				const errorData = await parseResponse.json();
				throw new Error(errorData.message || 'Gagal memproses file.');
			}

			const parseResult = await parseResponse.json();

			// Step 3: Store in temp store with data_source_id
			tempUploadStore.set({
				dataSourceId,
				headers: parseResult.headers as ColumnDef[], // Contains auto-detected types
				rows: parseResult.rows
			});

			// Step 4: Redirect to Create page with data_source_id as query param
			goto(`/create?data_source_id=${dataSourceId}`);
		} catch (err: any) {
			console.error(err);
			errorMessage = err.message || 'Terjadi kesalahan saat upload.';
		} finally {
			isUploading = false;
		}
	}

	function onDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
		if (e.dataTransfer) {
			handleFiles(e.dataTransfer.files);
		}
	}
</script>

<div class="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-3xl mx-auto">
		<div class="bg-white shadow rounded-lg p-8">
			<div class="mb-8 border-b pb-4">
				<h1 class="text-3xl font-bold text-gray-900">Upload File Penjualan</h1>
				<p class="mt-2 text-gray-600">
					Upload file Excel atau CSV Anda. Sistem akan otomatis mendeteksi kolom dan tipe datanya.
				</p>
			</div>

			<!-- Drop Zone -->
			<div
				role="button"
				tabindex="0"
				class="relative border-2 border-dashed rounded-lg p-12 text-center transition-colors duration-200 ease-in-out {isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'}"
				ondragover={(e) => { e.preventDefault(); isDragging = true; }}
				ondragleave={() => isDragging = false}
				ondrop={onDrop}
			>
				{#if isUploading}
					<div class="flex flex-col items-center justify-center py-8">
						<svg class="animate-spin h-10 w-10 text-blue-600 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
							<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
							<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
						</svg>
						<p class="text-lg font-medium text-gray-900">Menganalisis file...</p>
					</div>
				{:else}
					<div class="space-y-4">
						<svg class="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
							<path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
						</svg>
						<div class="text-gray-600">
							<label for="file-upload" class="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
								<span>Upload file</span>
								<input id="file-upload" name="file-upload" type="file" class="sr-only" accept=".csv, .xlsx, .xls" onchange={(e) => handleFiles(e.currentTarget.files)}>
							</label>
							<span class="pl-1">atau drag and drop di sini</span>
						</div>
						<p class="text-xs text-gray-500">
							XLSX, XLS, atau CSV hingga 10MB
						</p>
					</div>
				{/if}
			</div>

			{#if errorMessage}
				<div class="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
					<span class="block sm:inline">{errorMessage}</span>
				</div>
			{/if}

			<div class="mt-6 flex justify-center">
				<button
					onclick={() => goto('/')}
					class="text-sm text-gray-500 hover:text-gray-900 underline"
				>
					Kembali ke Dashboard
				</button>
			</div>
		</div>
	</div>
</div>
