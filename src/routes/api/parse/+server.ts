import { json } from "@sveltejs/kit";
import * as XLSX from "xlsx";

function detectType(values: any[]): "text" | "number" | "date" | "currency" {
  let numberCount = 0;
  let dateCount = 0;
  let validCount = 0;

  for (const val of values) {
    if (val === null || val === undefined || val === "") continue;
    validCount++;

    if (typeof val === "number") {
      numberCount++;
    } else if (typeof val === "string") {
      const cleanStr = val.trim();
      // Check if it's a number
      if (!isNaN(Number(cleanStr)) && cleanStr !== "") {
        numberCount++;
      }

      // Improved date check: Must match a date-like pattern AND be parsable by Date.parse
      // Matches: 2024-01-01, 01-01-2024, 2024/01/01, 01/01/2024, 1 Jan 2024, etc.
      const datePattern =
        /^(\d{1,4}[-/]\d{1,2}[-/]\d{1,4})|(\d{1,2}\s+[A-Za-z]+\s+\d{2,4})$/;
      if (datePattern.test(cleanStr) && !isNaN(Date.parse(cleanStr))) {
        dateCount++;
      }
    } else if (val instanceof Date) {
      dateCount++;
    }
  }

  if (validCount === 0) return "text";

  // Priority: Date > Number > Text
  if (dateCount / validCount > 0.8) return "date";
  if (numberCount / validCount > 0.8) return "number";

  return "text";
}

export const POST = async ({ request }) => {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return json({ message: "No file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (jsonData.length === 0) {
      return json({ message: "File is empty" }, { status: 400 });
    }

    const headerNames = jsonData[0] as string[];
    const rawRows = jsonData.slice(1) as any[][];

    // Detect types
    const headers = headerNames.map((name, index) => {
      // Get values for this column from first 5 rows
      const colValues = rawRows.slice(0, 5).map((row) => row[index]);
      let type = detectType(colValues);

      // Refine type based on column name (e.g., "Harga" or "Total" should be currency)
      const lowerName = name.toLowerCase();
      if (
        type === "number" &&
        (lowerName.includes("harga") ||
          lowerName.includes("total") ||
          lowerName.includes("jumlah") ||
          lowerName.includes("omzet") ||
          lowerName.includes("biaya") ||
          lowerName.includes("revenue") ||
          lowerName.includes("sales"))
      ) {
        type = "currency";
      }

      return {
        id: name, // Use name as ID for simplicity
        label: name,
        type,
      };
    });

    const rows = rawRows.map((row) => {
      const rowObj: Record<string, any> = {};
      headerNames.forEach((name, index) => {
        rowObj[name] = row[index] !== undefined ? row[index] : "";
      });
      return rowObj;
    });

    return json({
      headers,
      rows,
    });
  } catch (error) {
    console.error("Parsing error:", error);
    return json({ message: "Failed to parse file" }, { status: 500 });
  }
};
