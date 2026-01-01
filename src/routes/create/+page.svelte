<script lang="ts">
	import { reportsStore, tempUploadStore } from '$lib/store';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import type { ColumnDef } from '$lib/types';

	let headers = $state<ColumnDef[]>([]);
	let newHeaderName = $state('');
	let newHeaderType = $state<'text' | 'number' | 'date' | 'currency'>('text');
	let parsedRows: any[] = [];

	onMount(() => {
		// Check for temp data from upload
		tempUploadStore.subscribe(data => {
			if (data) {
				// Map simple headers to ColumnDef if coming from upload (though API now returns ColumnDef, let's be safe)
				headers = data.headers.map((h: any) => {
					return h;
				});

				parsedRows = data.rows;
				// Clear temp store
				tempUploadStore.set(null);
			}
		});
	});

	function addHeader() {
		if (newHeaderName.trim()) {
			headers = [...headers, {
				id: newHeaderName.trim(), // simple ID generation
				label: newHeaderName.trim(),
				type: newHeaderType
			}];
			newHeaderName = '';
			newHeaderType = 'text';
		}
	}

	function removeHeader(index: number) {
		headers = headers.filter((_, i) => i !== index);
	}

	function createReport() {
		if (headers.length === 0) return;

		// Create new report and get ID
		const newId = reportsStore.addReport({
			title: 'Laporan Baru',
			period: '',
			headers: headers,
			rows: parsedRows.length > 0 ? parsedRows : [],
			widgets: [
				{ id: 'w1', type: 'count', label: 'Total Transaksi' },
				{ id: 'w2', type: 'status', label: 'Status Laporan', value: 'Draft' }
			]
		});

		goto(`/editor/${newId}`);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			addHeader();
		}
	}
</script>

<div class="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-3xl mx-auto">
		<div class="bg-white shadow rounded-lg p-8">
			<div class="mb-8 border-b pb-4">
				<h1 class="text-3xl font-bold text-gray-900">Konfigurasi Kolom</h1>
				<p class="mt-2 text-gray-600">
					Sesuaikan nama dan tipe kolom untuk laporan Anda.
				</p>
			</div>

			<div class="space-y-6">
				<!-- Input Area -->
				<div class="flex gap-4 items-end bg-gray-50 p-4 rounded-lg border border-gray-200">
					<div class="flex-1">
						<label for="header-input" class="block text-sm font-medium text-gray-700 mb-1">Nama Kolom</label>
						<input
							type="text"
							id="header-input"
							bind:value={newHeaderName}
							onkeydown={handleKeydown}
							placeholder="Contoh: Harga Barang"
							class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
						/>
					</div>
					<div class="w-40">
						<label for="type-select" class="block text-sm font-medium text-gray-700 mb-1">Tipe Data</label>
						<select
							id="type-select"
							bind:value={newHeaderType}
							class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
						>
							<option value="text">Teks</option>
							<option value="number">Angka</option>
							<option value="currency">Mata Uang (Rp)</option>
							<option value="date">Tanggal</option>
						</select>
					</div>
					<button
						onclick={addHeader}
						class="mb-[1px] inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
					>
						Tambah
					</button>
				</div>

				<!-- Header List -->
				<div class="bg-white border border-gray-200 rounded-md overflow-hidden">
					{#if headers.length === 0}
						<div class="p-8 text-center text-gray-400 italic">
							Belum ada kolom. Tambahkan di atas.
						</div>
					{:else}
						<table class="min-w-full divide-y divide-gray-200">
							<thead class="bg-gray-50">
								<tr>
									<th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Kolom</th>
									<th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipe</th>
									<th scope="col" class="relative px-6 py-3">
										<span class="sr-only">Hapus</span>
									</th>
								</tr>
							</thead>
							<tbody class="bg-white divide-y divide-gray-200">
								{#each headers as header, i}
									<tr>
										<td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{header.label}</td>
										<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
											{#if header.type === 'text'}
												<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">Teks</span>
											{:else if header.type === 'number'}
												<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">Angka</span>
											{:else if header.type === 'currency'}
												<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Rupiah</span>
											{:else if header.type === 'date'}
												<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Tanggal</span>
											{/if}
										</td>
										<td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
											<button
												onclick={() => removeHeader(i)}
												class="text-red-600 hover:text-red-900"
											>
												Hapus
											</button>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					{/if}
				</div>

				<!-- Actions -->
				<div class="flex justify-end pt-6 border-t">
					<button
						onclick={() => goto('/')}
						class="mr-4 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
					>
						Batal
					</button>
					<button
						onclick={createReport}
						disabled={headers.length === 0}
						class="px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						Simpan & Lanjutkan &rarr;
					</button>
				</div>
			</div>
		</div>
	</div>
</div>
