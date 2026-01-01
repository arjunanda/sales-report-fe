import { type RequestHandler } from "@sveltejs/kit";
import puppeteer from "puppeteer";

export const POST: RequestHandler = async ({ request }) => {
  try {
    const data = await request.json();
    const { title, period, headers, rows, widgets } = data;

    // Generate HTML Template
    const htmlContent = `
			<!DOCTYPE html>
			<html lang="id">
			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<title>${title}</title>
				<script src="https://cdn.tailwindcss.com"></script>
				<style>
					@page { margin: 15mm; }
					body { font-family: 'Inter', sans-serif; -webkit-print-color-adjust: exact; }
					.widget-card { break-inside: avoid; }
				</style>
			</head>
			<body class="p-4 bg-white">
				<div class="mb-8 border-b-4 border-blue-600 pb-6 flex justify-between items-end">
					<div>
						<h1 class="text-3xl font-black text-gray-900 mb-1">${
              title || "Laporan Penjualan"
            }</h1>
						<p class="text-gray-500 text-lg font-medium">${
              period || new Date().toLocaleDateString("id-ID")
            }</p>
					</div>
					<div class="text-right">
						<p class="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Dokumen Resmi</p>
						<p class="text-sm font-bold text-gray-900">${new Date().toLocaleDateString(
              "id-ID",
              { day: "numeric", month: "long", year: "numeric" }
            )}</p>
					</div>
				</div>

				<!-- Widgets Section -->
				<div class="grid grid-cols-3 gap-4 mb-8">
					${(widgets || [])
            .map(
              (w: any) => `
						<div class="bg-gray-50 p-5 rounded-xl border border-gray-200 widget-card">
							<p class="text-[10px] text-gray-500 mb-1 uppercase font-black tracking-wider">${w.label}</p>
							<p class="text-xl font-black text-gray-900">${w.value}</p>
							<p class="text-[8px] text-blue-600 font-bold uppercase mt-1">${w.type}</p>
						</div>
					`
            )
            .join("")}
				</div>

				<div class="mb-4">
					<h2 class="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Detail Data Laporan</h2>
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="bg-gray-900 text-white">
								<th class="py-3 px-4 font-bold text-[10px] uppercase w-10">#</th>
								${headers
                  .map(
                    (h: string) =>
                      `<th class="py-3 px-4 font-bold text-[10px] uppercase">${h}</th>`
                  )
                  .join("")}
							</tr>
						</thead>
						<tbody>
							${rows
                .map(
                  (row: any, i: number) => `
								<tr class="border-b border-gray-200 ${i % 2 === 0 ? "bg-white" : "bg-gray-50"}">
									<td class="py-3 px-4 text-[10px] text-gray-500 font-medium">${i + 1}</td>
									${headers
                    .map(
                      (h: string) =>
                        `<td class="py-3 px-4 text-[10px] text-gray-900 font-medium">${
                          row[h] || "-"
                        }</td>`
                    )
                    .join("")}
								</tr>
							`
                )
                .join("")}
						</tbody>
					</table>
				</div>

				<div class="mt-12 pt-6 border-t border-gray-100 flex justify-between items-center">
					<div class="text-[10px] text-gray-400 font-medium">UMKM Sales Report Generator • Digital Document</div>
					<div class="text-[10px] text-gray-400 font-medium">Halaman 1 dari 1</div>
				</div>
			</body>
			</html>
		`;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();

    await page.setContent(htmlContent, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "10mm",
        bottom: "10mm",
        left: "10mm",
        right: "10mm",
      },
    });

    await browser.close();

    return new Response(pdfBuffer as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${
          title || "report"
        }.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF Generation Error:", error);
    return new Response(JSON.stringify({ message: "Failed to generate PDF" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
