<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';
	import { onMount } from 'svelte';

	let { children } = $props();

	onMount(async () => {
		// Initialize tenant on app load
		await initializeTenant();
	});

	function getOrCreateDeviceId(): string {
		// Check if deviceId exists in localStorage
		let deviceId = localStorage.getItem('deviceId');
		
		if (!deviceId) {
			// Generate unique device ID
			deviceId = `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
			localStorage.setItem('deviceId', deviceId);
		}
		
		return deviceId;
	}

	function generateTenantName(): string {
		const deviceId = getOrCreateDeviceId();
		
		// Convert to slug: lowercase, remove special chars, replace spaces with -
		const slug = deviceId
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
		
		// Add random numbers at the end
		const randomNum = Math.floor(Math.random() * 1000000);
		
		return `${slug}-${randomNum}`;
	}

	async function initializeTenant() {
		try {
			// Check if tenant exists in localStorage
			const storedTenant = localStorage.getItem('tenant');
			
			if (storedTenant) {
				// Tenant already initialized
				return;
			}

			// Generate tenant name from device ID + random number
			const tenantName = generateTenantName();

			// Create tenant via API
			const response = await fetch('http://localhost:8080/api/v1/tenants', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					name: tenantName
				})
			});

			if (!response.ok) {
				throw new Error(`Failed to create tenant: ${response.statusText}`);
			}

			const tenant = await response.json();

			// Save tenant to localStorage
			localStorage.setItem('tenant', JSON.stringify(tenant));
			console.log('Tenant initialized:', tenant);
		} catch (err) {
			console.error('Error initializing tenant:', err);
			// Continue anyway - backend might handle tenant automatically
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
