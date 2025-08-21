import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';

export type CellType = 'string' | 'number' | 'date';

export interface XlsxColumn {
  header: string;
  /** soit la clé du champ, soit une fonction de mapping */
  key: string | ((row: any, idx: number) => any);
  type?: CellType;         // défaut: string
  width?: number;          // largeur (wch). Si omis => auto-fit
  fmt?: string;            // format Excel, ex: 'yyyy-mm-dd hh:mm', '#,##0'
}
export interface XlsxTotals {
  /** Libellé de la ligne totaux (colonne A) */
  label?: string;         // défaut: 'Totaux'
  /** calcul par colonne: 'sum' | 'avg' | 'count' | 'max' */
  calc: Record<string /*header*/, 'sum'|'avg'|'count'|'max'>;
}

export interface XlsxReportOptions {
  filename: string;           // ex: 'presences.xlsx'
  sheetName?: string;         // défaut: 'Données'
  columns: XlsxColumn[];
  rows: any[];
  totals?: XlsxTotals;
  /** Résumé KPI (affiché dans la 2e feuille "Résumé") */
  summary?: Record<string, string | number>;
  /** Date format par défaut pour toutes les colonnes type 'date' */
  defaultDateFmt?: string;    // défaut: 'yyyy-mm-dd hh:mm'
}

export interface PdfTableOptions {
  title: string;
  subtitle?: string;
  columns: { header: string; key: string | ((r:any)=>any) }[];
  rows: any[];
  summary?: Record<string, string | number>;
  landscape?: boolean;
  filename?: string;
}

@Injectable({ providedIn: 'root' })
export class ExportService {

  /* =============== EXCEL avancé (mise en forme + totaux + résumé) =============== */
  toXLSXReport(opts: XlsxReportOptions) {
    const wb = XLSX.utils.book_new();
    const sheetName = opts.sheetName || 'Données';
    const dateFmt = opts.defaultDateFmt || 'yyyy-mm-dd hh:mm';

    // 1) Construire l'AOA (Array of Arrays) pour un contrôle total
    const headers = opts.columns.map(c => c.header);
    const aoa: any[][] = [ headers ];

    const resolve = (row:any, key:any, idx:number) =>
      typeof key === 'function' ? key(row, idx) : row?.[key];

    opts.rows.forEach((r, i) => {
      const line = opts.columns.map(col => resolve(r, col.key, i));
      aoa.push(line);
    });

    // 2) Ajouter la ligne "Totaux" si demandée
    let totalsRowIndex = -1; // 0-based dans le sheet
    if (opts.totals?.calc && Object.keys(opts.totals.calc).length) {
      totalsRowIndex = aoa.length; // avant push
      const label = opts.totals.label ?? 'Totaux';
      const formulaRow: any[] = [];

      // première cellule = label
      formulaRow[0] = label;

      // pour chaque colonne, s'il y a un calcul → mettre une formule
      opts.columns.forEach((col, colIdx) => {
        const hdr = col.header;
        const op = opts.totals!.calc[hdr];
        if (!op) { formulaRow[colIdx] = ''; return; }

        // plages (Excel) : de 2 à n (car 1 = header). Colonnes sont en lettres:
        const colLetter = XLSX.utils.encode_col(colIdx);
        const start = 2;                       // première ligne de données
        const end = aoa.length;                // dernière ligne actuelle (avant ajout des totaux)
        const range = `${colLetter}${start}:${colLetter}${end}`;

        switch (op) {
          case 'sum':   formulaRow[colIdx] = { f: `SUM(${range})`   }; break;
          case 'avg':   formulaRow[colIdx] = { f: `AVERAGE(${range})` }; break;
          case 'count': formulaRow[colIdx] = { f: `COUNTA(${range})`  }; break;
          case 'max':   formulaRow[colIdx] = { f: `MAX(${range})`     }; break;
        }
      });

      aoa.push(formulaRow);
    }

    // 3) Générer la feuille à partir de l'AOA
    const ws = XLSX.utils.aoa_to_sheet(aoa);

    // 3.a) Types et formats cellule par cellule (lignes de données uniquement)
    const firstDataRow = 2; // 1 = header
    const lastDataRow  = opts.rows.length + 1;
    for (let r = firstDataRow; r <= lastDataRow; r++) {
      opts.columns.forEach((col, cIdx) => {
        const addr = XLSX.utils.encode_cell({ r: r-1, c: cIdx }); // 0-based
        const cell = ws[addr];
        if (!cell) return;

        const type = col.type || 'string';
        if (type === 'number') {
          // tenter conversion
          const asNum = typeof cell.v === 'number' ? cell.v : Number(cell.v);
          if (!Number.isNaN(asNum)) {
            cell.t = 'n';
            cell.v = asNum;
            if (col.fmt) cell.z = col.fmt;
          }
        } else if (type === 'date') {
          const dt = new Date(cell.v);
          if (!isNaN(dt.getTime())) {
            cell.t = 'n';
            cell.v = this.dateToExcelSerial(dt);       // nombre Excel
            cell.z = col.fmt || dateFmt;
          }
        } else {
          cell.t = 's';
        }
      });
    }

    // 3.b) Formats de la ligne "Totaux"
    if (totalsRowIndex >= 0) {
      const r = totalsRowIndex; // déjà 0-based dans aoa_to_sheet
      opts.columns.forEach((col, cIdx) => {
        const addr = XLSX.utils.encode_cell({ r, c: cIdx });
        const cell = ws[addr];
        if (!cell) return;
        // si nombre → format numérique lisible
        if (col.type === 'number') {
          cell.z = col.fmt || '#,##0';
        }
        // mettre en gras le label
        if (cIdx === 0) { (cell as any).s = { font: { bold: true } } as any; }
      });
    }

    // 4) Auto-filter + freeze header
    const range = XLSX.utils.decode_range(ws['!ref']!);
    ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
    (ws as any)['!freeze'] = { xSplit: 0, ySplit: 1 }; // fige la ligne d'entête

    // 5) Largeurs de colonnes (auto-fit si width non fourni)
    const colWidths = opts.columns.map((c, idx) => {
      if (c.width) return { wch: c.width };
      // auto: max(header, toutes les valeurs)
      const maxLen = this.autoFitColumn(aoa.map(row => row[idx]));
      return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
    });
    (ws as any)['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    // 6) Feuille Résumé (KPI)
    if (opts.summary && Object.keys(opts.summary).length) {
      const sAoa = [['Indicateur', 'Valeur']];
      for (const [k,v] of Object.entries(opts.summary)) sAoa.push([k, v as any]);
      const ws2 = XLSX.utils.aoa_to_sheet(sAoa);
      (ws2 as any)['!cols'] = [{ wch: 28 }, { wch: 18 }];
      XLSX.utils.book_append_sheet(wb, ws2, 'Résumé');
    }

    // 7) Enregistrer
    const filename = opts.filename.endsWith('.xlsx') ? opts.filename : (opts.filename + '.xlsx');
    XLSX.writeFile(wb, filename);
  }

  /* =============== PDF tableau + résumé (identique à avant) =============== */
  toPDFTable(opts: PdfTableOptions) {
    const doc = new jsPDF({ orientation: opts.landscape ? 'l' : 'p', unit: 'mm', format: 'a4' });
    doc.setFontSize(16); doc.text(opts.title, 14, 16);
    if (opts.subtitle) { doc.setFontSize(11); doc.text(opts.subtitle, 14, 23); }
    doc.setFontSize(10); doc.text(`Généré le ${new Date().toLocaleString()}`, 14, opts.subtitle ? 29 : 23);

    const head = [opts.columns.map(c => c.header)];
    const body: RowInput[] = opts.rows.map(r =>
      opts.columns.map(c => {
        const v = typeof c.key === 'function' ? c.key(r) : r[c.key];
        return v == null ? '' : String(v);
      })
    );

    autoTable(doc, {
      startY: opts.subtitle ? 36 : 30,
      head, body, styles: { fontSize: 10, cellPadding: 2 },
      headStyles: { fillColor: [14,99,156] }, margin: { left: 14, right: 14 },
      tableLineColor: [180,180,180], tableLineWidth: .1, theme: 'striped'
    });

    if (opts.summary && Object.keys(opts.summary).length) {
      const startY = (doc as any).lastAutoTable.finalY + 8;
      autoTable(doc, {
        startY, head: [['Indicateur','Valeur']],
        body: Object.entries(opts.summary).map(([k,v]) => [k, String(v)]) as RowInput[],
        styles: { fontSize: 10 }, headStyles: { fillColor: [28,160,122] },
        margin: { left: 14, right: 14 }, theme: 'grid'
      });
    }

    const name = opts.filename?.endsWith('.pdf') ? opts.filename : (opts.filename ? `${opts.filename}.pdf` : `rapport_${this.ts()}.pdf`);
    doc.save(name);
  }

  /* =============== Utils internes =============== */
  private ts() { const d=new Date(),p=(n:number)=>String(n).padStart(2,'0'); return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; }
  private dateToExcelSerial(d: Date) { return (d.getTime() / 86400000) + 25569; } // Excel epoch
  private autoFitColumn(values: any[]): number {
    let max = 0;
    for (const v of values) {
      const s = v?.f ? 8 : String(v ?? '').length; // formules ~8
      if (s > max) max = s;
    }
    return max;
  }
}
