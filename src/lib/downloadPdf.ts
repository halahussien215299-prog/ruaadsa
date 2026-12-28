import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load rendered image"));
    img.src = src;
  });
}

/**
 * Capture an HTML document and download it as an A4 (210x297mm) PDF file.
 * Renders each [data-pdf-block] individually so clauses, tables, and signatures
 * never get sliced in half across page boundaries.
 */
export async function downloadElementAsA4Pdf(
  elementId: string,
  filename: string
): Promise<void> {
  const el = document.getElementById(elementId);
  if (!el) {
    throw new Error("Document element not found");
  }

  const blocks = Array.from(el.querySelectorAll<HTMLElement>("[data-pdf-block]"));
  const targets = blocks.length > 0 ? blocks : [el];

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 10; // 10mm margin on all sides
  const contentWidth = pageWidth - margin * 2;
  const maxPageY = pageHeight - margin;
  const blockGap = 3.5;

  let currentY = margin;

  for (const block of targets) {
    const dataUrl = await toPng(block, {
      quality: 0.98,
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: true,
    });

    const img = await loadImage(dataUrl);
    const blockHeightMm = (img.height * contentWidth) / img.width;

    // Move to next page before drawing if block doesn't fit on remaining space
    if (currentY > margin && currentY + blockHeightMm > maxPageY) {
      pdf.addPage();
      currentY = margin;
    }

    pdf.addImage(dataUrl, "PNG", margin, currentY, contentWidth, blockHeightMm);
    currentY += blockHeightMm + blockGap;
  }

  pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}
