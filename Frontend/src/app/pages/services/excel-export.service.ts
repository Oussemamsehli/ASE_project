import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

export type ExcelColumn = {
  header: string;
  key: string;
  type?: 'text'|'number'|'datetime'|'duration';
};

@Injectable({ providedIn: 'root' })
export class ExcelExportService {

  private formatDate(d?: string | Date | null) {
    if (!d) return '';
    const date = d instanceof Date ? d : new Date(d);
    return isNaN(date.getTime()) ? String(d) : date.toISOString().slice(0,16).replace('T',' ');
  }
  private formatDuration(sec?: number | null) {
    if (!sec || sec < 0) return '';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}`;
  }

  /** Export générique simple (si tu en as besoin ailleurs) */
  exportSheet(params: { sheetName: string; fileBaseName: string; columns: ExcelColumn[]; rows: any[]; }) {
    const { sheetName, fileBaseName, columns, rows } = params;
    const ws = this.buildSheet(columns, rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0,31));
    this.saveWb(wb, fileBaseName);
  }

  /** Export “Visiteurs” PRO : feuille data + bloc Totaux + feuille Résumé */
  exportVisiteursReport(params: {
    fileBaseName: string;
    columns: ExcelColumn[];
    rows: any[]; // objets déjà mappés (voir composant)
  }) {
    const { fileBaseName, columns, rows } = params;

    // 1) Feuille “Visiteurs”
    const ws = this.buildSheet(columns, rows);
    // Autofilter + freeze top row
    (ws as any)['!autofilter'] = { ref: this.rangeRef(ws) };
    (ws as any)['!freeze'] = { rows: 1, columns: 0 };

    // 1.b) Bloc Totaux sous le tableau
    const dataRows = rows.length;
    const startTotalsRow = dataRows + 3; // espace de 1 ligne
    const totalsTable = this.computeVisitorTotals(rows);
    const block: any[][] = [
      ['Totaux', 'Valeur'],
      ['Total visiteurs', totalsTable.total],
      ['Actifs', totalsTable.actifs],
      ['Inactifs', totalsTable.inactifs],
      ['Avec badge', totalsTable.avecBadge],
      ['Sans badge', totalsTable.sansBadge],
      ['% Actifs', `${totalsTable.pctActifs}%`],
    ];
    XLSX.utils.sheet_add_aoa(ws, block, { origin: { r: startTotalsRow-1, c: 0 } });
    // style titres (gras) – simple
    const headCell = XLSX.utils.encode_cell({ r: startTotalsRow-1, c: 0 });
    if ((ws as any)[headCell]) (ws as any)[headCell].s = { font: { bold: true } };

    // 2) Feuille “Résumé”
    const resume = XLSX.utils.aoa_to_sheet([
      ['KPI', 'Valeur'],
      ['Total visiteurs', totalsTable.total],
      ['Actifs', totalsTable.actifs],
      ['Inactifs', totalsTable.inactifs],
      ['Avec badge', totalsTable.avecBadge],
      ['Sans badge', totalsTable.sansBadge],
      ['% Actifs', `${totalsTable.pctActifs}%`],
      ['Généré le', this.formatDate(new Date())],
    ]);
    (resume as any)['!cols'] = [{ wch: 22 }, { wch: 18 }];

    // 3) Workbook + colonnes auto
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Visiteurs');
    XLSX.utils.book_append_sheet(wb, resume, 'Résumé');
    this.saveWb(wb, fileBaseName);
  }

  // --------- helpers internes ---------
  private buildSheet(columns: ExcelColumn[], rows: any[]) {
    const header = columns.map(c => c.header);
    const data = rows.map(r =>
      columns.map(c => {
        const v = r[c.key];
        switch (c.type) {
          case 'number':   return typeof v === 'number' ? v : Number(v ?? 0);
          case 'datetime': return this.formatDate(v);
          case 'duration': return this.formatDuration(typeof v === 'number' ? v : Number(v));
          default:         return v ?? '';
        }
      })
    );
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);

    // style header (gras) + auto-fit colonnes
    header.forEach((_, i) => {
      const cell = XLSX.utils.encode_cell({ r: 0, c: i });
      if ((ws as any)[cell]) (ws as any)[cell].s = { font: { bold: true } };
    });
    (ws as any)['!cols'] = header.map((h, idx) => {
      const maxLen = Math.max(h.length, ...data.map(row => (row[idx] ? String(row[idx]).length : 0)));
      return { wch: Math.min(Math.max(maxLen + 2, 10), 60) };
    });
    return ws;
  }

  private rangeRef(ws: XLSX.WorkSheet) {
    const ref = ws['!ref'] || 'A1:A1';
    return ref;
  }

  private computeVisitorTotals(rows: any[]) {
    const total = rows.length;
    let actifs = 0, inactifs = 0, avecBadge = 0, sansBadge = 0;
  
    for (const r of rows) {
      // accepte r.dateSortie OU r.sortie
      const dateSortie = (r.dateSortie ?? r.sortie) as string | undefined;
      const actif = !dateSortie || String(dateSortie).trim() === '';
      if (actif) actifs++; else inactifs++;
  
      // accepte r.badgeUid OU r.uid
      const badge = (r.badgeUid ?? r.uid ?? '').toString().trim();
      if (badge) avecBadge++; else sansBadge++;
    }
  
    const pctActifs = total ? Math.round((actifs / total) * 100) : 0;
    return { total, actifs, inactifs, avecBadge, sansBadge, pctActifs };
  }
  

  private saveWb(wb: XLSX.WorkBook, base: string) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${base}_${stamp}.xlsx`;
    const wbout = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), fileName);
  }
}
