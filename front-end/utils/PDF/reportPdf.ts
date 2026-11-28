import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface ReportPdfOptions {
  title: string;
  filename: string;
  headers: string[];
  rows: string[][];
  summary?: string;
  orientation?: "portrait" | "landscape";
}

export function generateReportPDF({
  title,
  filename,
  headers,
  rows,
  summary,
  orientation = "portrait",
}: ReportPdfOptions) {
  const doc = new jsPDF({ orientation });

  doc.setFontSize(18);
  doc.text(`Senzalas - ${title}`, 14, 20);

  if (summary) {
    doc.setFontSize(10);
    doc.text(summary, 14, 29);
  }

  autoTable(doc, {
    startY: summary ? 36 : 29,
    head: [headers],
    body:
      rows.length > 0
        ? rows
        : [["Nenhum dado encontrado", ...headers.slice(1).map(() => "")]],
    theme: "grid",
    headStyles: { fillColor: [41, 128, 185] },
    styles: { fontSize: 9 },
  });

  doc.save(filename);
}
