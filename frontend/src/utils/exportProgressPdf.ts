import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RegistroProgressoDia, JogadorState } from '../types';

interface ExportPdfOptions {
  jogador: Pick<
    JogadorState,
    'nome' | 'nivel' | 'xp' | 'forca' | 'resistencia' | 'velocidade' | 'disciplina' | 'vitalidade' | 'hacking'
  > & {
    rank?: string;
    tituloRank?: string;
  };
  historico30Dias: RegistroProgressoDia[];
  statsGains: {
    forcaDelta: number;
    agilidadeDelta: number;
    resistenciaDelta: number;
    diasComTreino: number;
    taxaConsistencia: number;
    xpTotal: number;
  };
}

/**
 * Generates and downloads a clean, professional PDF report of the hunter's
 * progress statistics for the last 30 days.
 */
export function exportarRelatorioProgressoPDF({
  jogador,
  historico30Dias,
  statsGains,
}: ExportPdfOptions): void {
  // Take strictly the last 30 days of data
  const dados30 = historico30Dias.slice(-30);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // 1. Header Dark Banner (Solo Legends cyber hunter theme)
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Accent line
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(0, 41, pageWidth, 1.5, 'F');

  // Brand title
  doc.setTextColor(245, 158, 11); // Amber
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('SOLO LEGENDS', margin, 16);

  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('SISTEMA BIOMÉTRICO DO CAÇADOR • RELATÓRIO DE PROGRESSO 30 DIAS', margin, 23);

  // Hunter Identity summary on header right
  const rankStr = jogador.rank || 'F';
  const rankTitulo = jogador.tituloRank || 'Iniciante';
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${jogador.nome || 'Caçador'} (Nível ${jogador.nivel})`, pageWidth - margin, 16, { align: 'right' });

  doc.setTextColor(245, 158, 11);
  doc.setFontSize(10);
  doc.text(`RANK ${rankStr} • ${rankTitulo.toUpperCase()}`, pageWidth - margin, 23, { align: 'right' });

  const dataEmissao = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${dataEmissao}`, pageWidth - margin, 31, { align: 'right' });

  // 2. Summary KPI Cards Section
  let currentY = 50;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('RESUMO EXECUTIVO (ÚLTIMOS 30 DIAS)', margin, currentY);
  currentY += 5;

  const cardWidth = (pageWidth - margin * 2 - 9) / 4; // 4 cards with 3mm gap
  const cardHeight = 22;

  const kpis = [
    {
      titulo: 'EVOLUÇÃO FORÇA',
      valor: `+${statsGains.forcaDelta} pts`,
      detalhe: `Atual: ${jogador.forca} STR`,
      corBarra: [244, 63, 94] as [number, number, number], // Rose
    },
    {
      titulo: 'EVOLUÇÃO AGILIDADE',
      valor: `+${statsGains.agilidadeDelta} pts`,
      detalhe: `Atual: ${jogador.velocidade} AGI`,
      corBarra: [251, 191, 36] as [number, number, number], // Amber
    },
    {
      titulo: 'EVOLUÇÃO RESISTÊNCIA',
      valor: `+${statsGains.resistenciaDelta} pts`,
      detalhe: `Atual: ${jogador.resistencia} END`,
      corBarra: [56, 189, 248] as [number, number, number], // Cyan
    },
    {
      titulo: 'CONSISTÊNCIA',
      valor: `${statsGains.taxaConsistencia}%`,
      detalhe: `${statsGains.diasComTreino}/30 dias • +${statsGains.xpTotal} XP`,
      corBarra: [16, 185, 129] as [number, number, number], // Emerald
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + 3);

    // Card background
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.roundedRect(x, currentY, cardWidth, cardHeight, 2, 2, 'FD');

    // Colored accent left border
    doc.setFillColor(...kpi.corBarra);
    doc.rect(x, currentY, 2.5, cardHeight, 'F');

    // Text
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(kpi.titulo, x + 5, currentY + 6);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(kpi.valor, x + 5, currentY + 13);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(kpi.detalhe, x + 5, currentY + 18.5);
  });

  currentY += cardHeight + 8;

  // 3. Atributos Atuais do Caçador
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, currentY, pageWidth - margin * 2, 16, 2, 2, 'F');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('STATUS ATUAL DO CAÇADOR:', margin + 4, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const statusLine = `Força: ${jogador.forca}  |  Agilidade: ${jogador.velocidade}  |  Resistência: ${jogador.resistencia}  |  Disciplina: ${jogador.disciplina}  |  Vitalidade: ${jogador.vitalidade}  |  Hacking: ${jogador.hacking}  |  XP Total: ${jogador.xp}`;
  doc.text(statusLine, margin + 4, currentY + 11.5);

  currentY += 22;

  // 4. Detalhamento Dia a Dia - Tabela
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REGISTRO DIÁRIO DE PROGRESSÃO (30 DIAS)', margin, currentY);
  currentY += 4;

  const tableData = [...dados30].reverse().map(d => [
    d.data,
    d.diaRotulo,
    `${d.forca} ${d.ganhoForca > 0 ? `(+${d.ganhoForca})` : ''}`,
    `${d.agilidade} ${d.ganhoAgilidade > 0 ? `(+${d.ganhoAgilidade})` : ''}`,
    `${d.resistencia} ${d.ganhoResistencia > 0 ? `(+${d.ganhoResistencia})` : ''}`,
    d.xpGanho > 0 ? `+${d.xpGanho} XP` : '-',
    d.destaque || (d.treinosRealizados > 0 ? 'Treino Concluído' : 'Recuperação'),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [
      [
        'Data',
        'Dia',
        'Força (STR)',
        'Agilidade (AGI)',
        'Resistência (END)',
        'XP Ganho',
        'Sessão / Destaque',
      ],
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42], // slate-900
      textColor: [245, 158, 11], // amber-400
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      textColor: [51, 65, 85],
      fontSize: 7.5,
      halign: 'center',
      cellPadding: 1.8,
    },
    columnStyles: {
      0: { cellWidth: 22, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 24, fontStyle: 'bold', textColor: [225, 29, 72] }, // Rose
      3: { cellWidth: 24, fontStyle: 'bold', textColor: [217, 119, 6] }, // Amber
      4: { cellWidth: 24, fontStyle: 'bold', textColor: [2, 132, 199] }, // Sky
      5: { cellWidth: 20, halign: 'center', fontStyle: 'bold', textColor: [16, 185, 129] }, // Emerald
      6: { halign: 'left' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: margin, right: margin, bottom: 18 },
    didDrawPage: data => {
      // Footer
      doc.setFillColor(15, 23, 42);
      doc.rect(0, pageHeight - 12, pageWidth, 12, 'F');

      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(
        'Solo Legends • Relatório de Evolução Pessoal • Seu treino sempre atualizado com a academia',
        margin,
        pageHeight - 5
      );

      const totalPages = doc.getNumberOfPages();
      doc.text(
        `Página ${data.pageNumber} de ${totalPages}`,
        pageWidth - margin,
        pageHeight - 5,
        { align: 'right' }
      );
    },
  });

  // Trigger browser download
  const safeName = (jogador.nome || 'cacador').toLowerCase().replace(/\s+/g, '_');
  const filename = `solo_legends_progresso_30_dias_${safeName}.pdf`;
  doc.save(filename);
}
