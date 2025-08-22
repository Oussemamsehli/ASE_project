// src/app/pages/services/pdf-export.service.ts
import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable, { RowInput, UserOptions } from 'jspdf-autotable';

/** Logo intégré par défaut (remplace par ton base64 si besoin) */
const COMPANY_LOGO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO1Nsu8AAAAASUVORK5CYII=';

export type PdfColumn = {
  header: string;
  dataKey: string;
  width?: number;
  align?: 'left' | 'right' | 'center';
  type?: 'text' | 'number' | 'datetime' | 'duration';
};

export interface PdfBuildOptions {
  title: string;
  subtitle?: string;
  orientation?: 'p' | 'l';
  fileBaseName?: string;
  watermark?: string;
  logo?: string;
  columns: PdfColumn[];
  rows: any[];
  tableOptions?: Partial<UserOptions>;
}

@Injectable({ providedIn: 'root' })
export class PdfExportService {
  /** ▶️ PUBLIC maintenant (compat) */
  createDoc(orientation: 'p' | 'l' = 'p') {
    return new jsPDF({ unit: 'pt', format: 'a4', orientation });
  }

  /** ▶️ PUBLIC maintenant (compat) */
  formatDate(d?: string | Date | null) {
    if (!d) return '';
    const date = d instanceof Date ? d : new Date(d);
    if (isNaN(date.getTime())) return String(d);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  /** Interne */
  private formatDuration(sec?: number | null) {
    if (!sec || sec < 0) return '';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}`;
  }

  private resolveAlign(c: PdfColumn) {
    if (c.align) return c.align;
    if (c.type === 'number' || c.type === 'duration' || c.type === 'datetime') return 'right';
    return 'left';
  }

  /** Builder “pro” principal */
  buildPdf(opts: PdfBuildOptions) {
    const {
      title,
      subtitle,
      orientation = 'p',
      columns,
      rows,
      tableOptions,
      watermark,
      logo,
    } = opts;

    const doc = this.createDoc(orientation);
    const marginX = 40;
    const startY = 80;
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    const drawHeader = () => {
      const logoW = 110;
      const logoH = 30;
      try {
        doc.addImage(logo || COMPANY_LOGO, 'PNG', marginX, 24, logoW, logoH);
      } catch {}
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(title, marginX + logoW + 16, 40);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(this.formatDate(new Date()), pageW - marginX, 40, { align: 'right' });

      if (subtitle) {
        doc.setTextColor(90);
        doc.text(subtitle, marginX + logoW + 16, 58);
        doc.setTextColor(0);
      }
      doc.setDrawColor(230); doc.setLineWidth(0.6);
      doc.line(marginX, 66, pageW - marginX, 66);
    };

    const drawFooter = () => {
      const total = (doc as any).internal.getNumberOfPages();
      const current = (doc as any).internal.getCurrentPageInfo().pageNumber;
      const str = `Page ${current} / ${total}`;
      doc.setFontSize(9);
      doc.setTextColor(110);
      doc.text(str, pageW - marginX, pageH - 20, { align: 'right' });
      doc.setTextColor(0);
    };

    const drawWatermark = () => {
      if (!watermark) return;
      doc.saveGraphicsState();
      doc.setGState(new (doc as any).GState({ opacity: 0.06 }));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(80);
      doc.text(watermark, pageW / 2, pageH / 2, { align: 'center', angle: 30 });
      doc.restoreGraphicsState();
    };

    const head = columns.map(c => c.header);
    const colStyles: Record<number, any> = {};
    columns.forEach((c, i) => {
      colStyles[i] = {
        halign: this.resolveAlign(c),
        cellWidth: c.width ?? 'auto',
      };
    });

    const body: RowInput[] = rows.map(r =>
      columns.map(c => {
        const v = r[c.dataKey];
        if (v == null) return '';
        switch (c.type) {
          case 'datetime': return this.formatDate(v);
          case 'duration': return this.formatDuration(typeof v === 'number' ? v : Number(v));
          case 'number':   return typeof v === 'number' ? v.toLocaleString() : String(v);
          default:         return String(v);
        }
      }) as RowInput
    );

    autoTable(doc, {
      head: [head],
      body,
      startY,
      margin: { left: marginX, right: marginX },
      styles: {
        fontSize: 9,
        cellPadding: 6,
        overflow: 'linebreak',
        lineColor: [230, 230, 230],
        lineWidth: 0.3,
      },
      headStyles: {
        fillColor: [246, 248, 252],
        textColor: 30,
        lineColor: [220, 225, 230],
        lineWidth: 0.6,
        fontStyle: 'bold',
      },
      alternateRowStyles: { fillColor: [252, 252, 252] },
      columnStyles: colStyles,
      didDrawPage: () => {
        drawWatermark();
        drawHeader();
        drawFooter();
      },
      ...tableOptions,
    });

    return doc;
  }

  /** Sauvegarde */
  save(doc: jsPDF, baseName: string) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    doc.save(`${baseName}_${stamp}.pdf`);
  }

  /** One‑shot pratique */
  export(opts: PdfBuildOptions) {
    const fileBase = opts.fileBaseName ?? 'report';
    const doc = this.buildPdf(opts);
    this.save(doc, fileBase);
  }

  /**
   * ✅ Compatibilité avec TON ancien code :
   * addTableWithHeader(doc, title, head, body, opts?)
   * — garde la même signature et un rendu pro (header/footer/pagination).
   */
  addTableWithHeader(
    doc: jsPDF,
    title: string,
    head: string[],
    body: RowInput[],
    opts: Partial<UserOptions> = {}
  ) {
    const marginX = 40;
    const startY = 80;
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    const drawHeader = () => {
      const logoW = 110, logoH = 30;
      try { doc.addImage(COMPANY_LOGO, 'PNG', marginX, 24, logoW, logoH); } catch {}
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
      doc.text(title, marginX + logoW + 16, 40);

      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      doc.text(this.formatDate(new Date()), pageW - marginX, 40, { align: 'right' });

      doc.setDrawColor(230); doc.setLineWidth(0.6);
      doc.line(marginX, 66, pageW - marginX, 66);
    };

    const drawFooter = () => {
      const total = (doc as any).internal.getNumberOfPages();
      const current = (doc as any).internal.getCurrentPageInfo().pageNumber;
      const str = `Page ${current} / ${total}`;
      doc.setFontSize(9); doc.setTextColor(110);
      doc.text(str, pageW - marginX, pageH - 20, { align: 'right' });
      doc.setTextColor(0);
    };

    autoTable(doc, {
      head: [head],
      body,
      startY,
      margin: { left: marginX, right: marginX },
      styles: {
        fontSize: 9,
        cellPadding: 6,
        overflow: 'linebreak',
        lineColor: [230, 230, 230],
        lineWidth: 0.3,
      },
      headStyles: {
        fillColor: [246, 248, 252],
        textColor: 30,
        lineColor: [220, 225, 230],
        lineWidth: 0.6,
        fontStyle: 'bold',
      },
      alternateRowStyles: { fillColor: [252, 252, 252] },
      didDrawPage: () => {
        drawHeader();
        drawFooter();
      },
      ...opts,
    });

    return doc;
  }
}
