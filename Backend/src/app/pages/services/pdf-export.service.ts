import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable, { RowInput, UserOptions } from 'jspdf-autotable';

@Injectable({ providedIn: 'root' })
export class PdfExportService {

  /** Nouveau document A4 en points (pt) */
  createDoc() {
    return new jsPDF({ unit: 'pt', format: 'a4' });
  }

  /** Ajoute un tableau avec en-tête/pied sur chaque page (titre + date + pagination) */
  addTableWithHeader(
    doc: jsPDF,
    title: string,
    head: string[],
    body: RowInput[],
    opts: Partial<UserOptions> = {}
  ) {
    const now = new Date().toLocaleString();

    autoTable(doc, {
      head: [head],
      body,
      startY: 80,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [248, 250, 252], textColor: 33 },
      alternateRowStyles: { fillColor: [250, 250, 250] },
      didDrawPage: (data) => {
        // Header
        doc.setFontSize(14);
        doc.text(title, 40, 40);
        doc.setFontSize(10);
        doc.text(`Généré le ${now}`, 40, 58);

        // Footer (numéro de page)
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.setFontSize(9);
        doc.text(`Page ${doc.getNumberOfPages()}`, pageWidth - 60, pageHeight - 20);
      },
      ...opts,
    });
    return doc;
  }

  /** Sauvegarde avec timestamp */
  save(doc: jsPDF, baseName: string) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    doc.save(`${baseName}_${stamp}.pdf`);
  }

  /** Format date utile pour tes colonnes */
  formatDate(d?: string | Date | null) {
    if (!d) return '';
    const date = d instanceof Date ? d : new Date(d);
    if (isNaN(date.getTime())) return String(d);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}
