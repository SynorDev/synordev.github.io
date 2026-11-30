function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInline(text) {
  return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function isTableDividerCell(cell) {
  const s = String(cell || '').trim();
  return s.length > 0 && [...s].every((ch) => ch === '-' || ch === ':');
}

function isTableDividerLine(line) {
  const s = String(line || '').trim();
  return s.startsWith('|') && s.endsWith('|') && [...s].every((ch) => ch === '|' || ch === '-' || ch === ':' || ch === ' ');
}

/**
 * Convierte el Markdown generado por la IA a texto plano limpio para descarga .TXT.
 */
export function markdownToPlainText(md) {
  return String(md || '')
    .split(/\r?\n/)
    .filter((line) => !isTableDividerLine(line))
    .join('\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^\|\s*(.+?)\s*\|$/gm, (_, row) => row.split('|').map((c) => c.trim()).join('  |  '))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Convierte el Markdown generado por la IA a HTML estilizado para vista previa e impresión PDF.
 */
export function markdownToCleanHtml(md, { darkTheme = true } = {}) {
  const lines = String(md || '').split(/\r?\n/);
  const out = [];
  let inList = false;
  let tableRows = [];

  const hClass = darkTheme
    ? 'font-display font-bold text-emerald-300 text-sm sm:text-base mt-5 mb-2'
    : 'doc-h2';
  const pClass = darkTheme ? 'text-slate-200 text-xs sm:text-sm leading-relaxed mb-2.5' : 'doc-p';
  const ulClass = darkTheme ? 'list-disc pl-5 space-y-1.5 text-slate-200 text-xs sm:text-sm mb-3' : 'doc-ul';
  const tableClass = darkTheme
    ? 'w-full text-left border-collapse text-xs sm:text-sm my-3 rounded-lg overflow-hidden border border-white/10'
    : 'doc-table';
  const thClass = darkTheme ? 'bg-emerald-500/15 text-emerald-300 font-semibold px-3 py-2 border-b border-white/10' : '';
  const tdClass = darkTheme ? 'px-3 py-2 border-b border-white/5 text-slate-200' : '';

  const flushList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const filtered = tableRows.filter((r) => !r.every((cell) => isTableDividerCell(cell)));
    if (filtered.length > 0) {
      out.push(`<table class="${tableClass}">`);
      filtered.forEach((cells, idx) => {
        if (idx === 0) {
          out.push('<thead><tr>' + cells.map((c) => `<th class="${thClass}">${formatInline(c)}</th>`).join('') + '</tr></thead><tbody>');
        } else {
          out.push('<tr>' + cells.map((c) => `<td class="${tdClass}">${formatInline(c)}</td>`).join('') + '</tr>');
        }
      });
      out.push('</tbody></table>');
    }
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      flushTable();
      continue;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      const cells = line.slice(1, -1).split('|').map((c) => c.trim());
      tableRows.push(cells);
      continue;
    }
    flushTable();

    // Títulos: "# Título", "## Título" o "**1. SECCIÓN**"
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/) || line.match(/^\*\*(\d+\..+?)\*\*$/);
    if (headingMatch) {
      flushList();
      out.push(`<h3 class="${hClass}">${escapeHtml(headingMatch[1].replace(/\*\*/g, ''))}</h3>`);
      continue;
    }

    // Viñetas
    const listMatch = line.match(/^[-*•]\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        out.push(`<ul class="${ulClass}">`);
        inList = true;
      }
      out.push(`<li>${formatInline(listMatch[1])}</li>`);
      continue;
    }

    flushList();
    out.push(`<p class="${pClass}">${formatInline(line)}</p>`);
  }

  flushList();
  flushTable();
  return out.join('\n');
}

/**
 * Abre el diálogo de impresión / Guardar como PDF con un diseño corporativo limpio.
 */
export function exportExecutivePdf(md) {
  const bodyHtml = markdownToCleanHtml(md, { darkTheme: false });
  const dateStr = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const docHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Acta Ejecutiva · SynorCloud</title>
  <style>
    @page { margin: 18mm 16mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1E293B; margin: 0; padding: 0; line-height: 1.55; }
    .header { border-bottom: 3px solid #10B981; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 22px; font-weight: 800; color: #0F172A; }
    .brand span { color: #10B981; }
    .meta { text-align: right; font-size: 11px; color: #64748B; }
    .doc-title { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #059669; margin-bottom: 4px; }
    .doc-h2 { font-size: 14px; font-weight: 700; color: #0F172A; border-left: 3px solid #10B981; padding-left: 10px; margin: 18px 0 8px 0; }
    .doc-p { font-size: 12.5px; color: #334155; margin: 0 0 8px 0; }
    .doc-ul { margin: 4px 0 12px 0; padding-left: 20px; font-size: 12.5px; color: #334155; }
    .doc-ul li { margin-bottom: 4px; }
    .doc-table { width: 100%; border-collapse: collapse; margin: 10px 0 16px 0; font-size: 12px; }
    .doc-table th { background: #ECFDF5; color: #065F46; text-align: left; padding: 8px 10px; border: 1px solid #A7F3D0; font-weight: 700; }
    .doc-table td { padding: 7px 10px; border: 1px solid #CBD5E1; color: #1E293B; vertical-align: top; }
    .footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #E2E8F0; font-size: 10px; color: #64748B; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="doc-title">Acta Ejecutiva Empresarial</div>
      <div class="brand">Synor<span>Cloud</span></div>
    </div>
    <div class="meta">
      <div>Fecha de emisión: ${escapeHtml(dateStr)}</div>
      <div>synorcloud.online</div>
    </div>
  </div>
  ${bodyHtml}
  <div class="footer">
    <span>Documento generado con IA · SynorCloud</span>
    <span>info@synorcloud.online</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(docHtml);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 2000);
  }, 250);
}

function downloadWordHtml(title, bodyHtml, filename) {
  const dateStr = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; color: #1E293B; line-height: 1.6; font-size: 11.5pt; }
    h1 { font-size: 18pt; color: #0F172A; margin: 0 0 4pt 0; }
    .meta { font-size: 9.5pt; color: #64748B; border-bottom: 2px solid #10B981; padding-bottom: 8pt; margin-bottom: 14pt; }
    h3, .doc-h2 { font-size: 13pt; color: #065F46; margin: 14pt 0 6pt 0; }
    p, .doc-p { margin: 0 0 9pt 0; text-align: left; }
    ul, .doc-ul { margin: 4pt 0 10pt 18pt; }
    li { margin-bottom: 4pt; }
    table, .doc-table { width: 100%; border-collapse: collapse; margin: 8pt 0 12pt 0; font-size: 10.5pt; }
    th { background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; padding: 6pt 8pt; text-align: left; }
    td { border: 1px solid #CBD5E1; padding: 5pt 8pt; vertical-align: top; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta">SynorCloud · ${escapeHtml(dateStr)} · synorcloud.online</div>
  ${bodyHtml}
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Descarga solo la transcripción limpia en formato editable (.DOC compatible con Word y Google Docs).
 */
export function exportCleanTranscriptDoc(rawText) {
  const normalized = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return;

  // Agrupa oraciones en párrafos legibles de ~3 frases sin alterar ninguna palabra
  const sentences = normalized.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [normalized];
  const paragraphs = [];
  for (let i = 0; i < sentences.length; i += 3) {
    const chunk = sentences.slice(i, i + 3).join(' ').trim();
    if (chunk) paragraphs.push(`<p>${escapeHtml(chunk)}</p>`);
  }

  const filename = `transcripcion-limpia-synorcloud-${new Date().toISOString().slice(0, 10)}.doc`;
  downloadWordHtml('Transcripción Limpia de Reunión', paragraphs.join('\n'), filename);
}

/**
 * Descarga el Acta Ejecutiva en formato editable (.DOC compatible con Word y Google Docs).
 */
export function exportExecutiveDoc(md) {
  const bodyHtml = markdownToCleanHtml(md, { darkTheme: false });
  const filename = `acta-ejecutiva-synorcloud-${new Date().toISOString().slice(0, 10)}.doc`;
  downloadWordHtml('Acta Ejecutiva Empresarial · SynorCloud', bodyHtml, filename);
}
