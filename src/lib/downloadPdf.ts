import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

/**
 * Capture an HTML element and download it as an A4 (210x297mm) PDF file.
 * Uses html-to-image (SVG foreignObject) so Tailwind v4 colors & Arabic RTL fonts render accurately.
 */
export async function downloadElementAsA4Pdf(
  elementId: string,
  filename: string
): Promise<void> {
  const el = document.getElementById(elementId);
  if (!el) {
    throw new Error("Document element not found");
  }

  const dataUrl = await toPng(el, {
    quality: 0.98,
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    cacheBust: true,
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 6; // 6mm margin on each side
  const contentWidth = pageWidth - margin * 2;

  const img = new window.Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load rendered image"));
    img.src = dataUrl;
  });

  const imgHeightMm = (img.height * contentWidth) / img.width;
  const usablePageHeight = pageHeight - margin * 2;

  let heightLeft = imgHeightMm;
  let position = margin;

  pdf.addImage(dataUrl, "PNG", margin, position, contentWidth, imgHeightMm);
  heightLeft -= usablePageHeight;

  while (heightLeft > 2) {
    position = heightLeft - imgHeightMm + margin;
    pdf.addPage();
    pdf.addImage(dataUrl, "PNG", margin, position, contentWidth, imgHeightMm);
    heightLeft -= usablePageHeight;
  }

  pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}
