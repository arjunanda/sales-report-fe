<script lang="ts">
	import { reportsStore } from '$lib/store';
	import { goto } from '$app/navigation';
	import { fade, slide } from 'svelte/transition';
	import { onMount } from 'svelte';

	let showCreateOptions = $state(false);
	let isLoading = $state(true);
	let errorMessage = $state('');

	onMount(async () => {
		try {
			// Fetch reports from backend on app startup
			await reportsStore.fetchReports();
		} catch (err: any) {
			console.error('Failed to load reports:', err);
			errorMessage = err.message || 'Gagal mengambil data laporan. Silakan refresh halaman.';
		} finally {
			isLoading = false;
		}
	});

	async function deleteReport(id: string | number, e: Event) {
		e.stopPropagation();
		if (confirm('Apakah Anda yakin ingin menghapus laporan ini?')) {
			try {
				await reportsStore.deleteReport(id);
			} catch (err: any) {
				console.error('Failed to delete report:', err);
				errorMessage = err.message || 'Gagal menghapus laporan. Silakan coba lagi.';
			}
		}
	}

	function openReport(id: string | number) {
		goto(`/editor/${id}`);
	}
</script>

<div class="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-5xl mx-auto">
		{#if isLoading}
			<div class="flex flex-col items-center justify-center py-16">
				<div class="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mb-6"></div>
				<h2 class="text-xl font-semibold text-gray-700">Memuat Laporan...</h2>
			</div>
		{:else}
			<!-- Header -->
			<div class="flex justify-between items-center mb-8">
				<div>
					<h1 class="text-3xl font-bold text-gray-900">Dashboard Laporan</h1>
					<p class="mt-1 text-gray-600">Kelola semua laporan penjualan Anda di satu tempat.</p>
				</div>
				<div class="relative">
					<button
						onclick={() => showCreateOptions = !showCreateOptions}
						class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
					>
						<svg class="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
						</svg>
						Buat Laporan Baru
					</button>

					{#if showCreateOptions}
						<div
							transition:fade={{ duration: 100 }}
							class="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-10"
						>
							<div class="py-1" role="menu" aria-orientation="vertical">
								<button
									onclick={() => goto('/upload')}
									class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
									role="menuitem"
								>
									<svg class="mr-3 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
									</svg>
									Upload File (Excel/CSV)
								</button>
								<button
									onclick={() => goto('/create')}
									class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
									role="menuitem"
								>
									<svg class="mr-3 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
									</svg>
									Buat Laporan Manual
								</button>
							</div>
						</div>
					{/if}
				</div>
			</div>

			{#if errorMessage}
				<div class="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
					<span class="block sm:inline">{errorMessage}</span>
				</div>
			{/if}

			<!-- Dashboard Summary -->
			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
				<div class="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
					<p class="text-sm text-gray-500 font-medium">Total Laporan</p>
					<p class="text-2xl font-bold text-gray-900">{$reportsStore.length}</p>
				</div>
				<div class="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
					<p class="text-sm text-gray-500 font-medium">Total Baris Data</p>
					<p class="text-2xl font-bold text-gray-900">{$reportsStore.reduce((acc, r) => acc + r.rows.length, 0)}</p>
				</div>
				<div class="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
					<p class="text-sm text-gray-500 font-medium">Terakhir Diperbarui</p>
					<p class="text-lg font-bold text-gray-900">
						{$reportsStore.length > 0 ? new Date(Math.max(...$reportsStore.map(r => r.createdAt))).toLocaleDateString('id-ID') : '-'}
					</p>
				</div>
			</div>

			<!-- Report List -->
			<div class="bg-white shadow overflow-hidden sm:rounded-md">
				{#if $reportsStore.length === 0}
					<div class="text-center py-12">
						<svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
						</svg>
						<h3 class="mt-2 text-sm font-medium text-gray-900">Belum ada laporan</h3>
						<p class="mt-1 text-sm text-gray-500">Mulai dengan membuat laporan baru atau upload file.</p>
					</div>
				{:else}
					<ul class="divide-y divide-gray-200">
						{#each $reportsStore as report (report.id)}
							<li transition:slide>
								<div
									role="button"
									tabindex="0"
									onclick={() => openReport(report.id)}
									onkeydown={(e) => e.key === 'Enter' && openReport(report.id)}
									class="block hover:bg-gray-50 transition duration-150 ease-in-out cursor-pointer"
								>
									<div class="px-4 py-4 sm:px-6 flex items-center justify-between">
										<div class="flex items-center truncate">
											<div class="shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
												<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
												</svg>
											</div>
											<div class="ml-4 truncate">
												<p class="text-sm font-medium text-blue-600 truncate">{report.title || 'Tanpa Judul'}</p>
												<p class="text-sm text-gray-500">{report.rows.length} Baris • {report.period || 'Periode tidak diset'}</p>
											</div>
										</div>
										<div class="flex items-center">
											<p class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
												{new Date(report.createdAt).toLocaleDateString('id-ID')}
											</p>
											<button
												onclick={(e) => deleteReport(report.id, e)}
												class="ml-4 p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-colors"
												title="Hapus Laporan"
											>
												<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
												</svg>
											</button>
											<svg class="ml-4 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
											</svg>
										</div>
									</div>
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</div>
</div>
