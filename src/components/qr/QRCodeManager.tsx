import React, { useState, useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { TableInfo } from '../../types';
import QRCode from 'qrcode';
import { ModalDialog } from '../common/ModalDialog';
import { BrandLogo } from '../common/BrandLogo';
import { QrCode, Download, Printer, Copy, ExternalLink, Check, XCircle } from 'lucide-react';

export const QRCodeManager: React.FC = () => {
  const { tables, toggleTableActive, setCurrentTable, setActiveWorkspace, websiteConfig, showToast } =
    useDemo();

  const [qrDataUrls, setQrDataUrls] = useState<{ [tableId: string]: string }>({});
  const [printingTable, setPrintingTable] = useState<TableInfo | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://menvy.app';

    tables.forEach(async (table) => {
      const url = `${origin}/?table=${table.id}`;
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 360,
          margin: 2,
          color: {
            dark: '#171715',
            light: '#FFFFFF'
          }
        });
        setQrDataUrls((prev) => ({ ...prev, [table.id]: dataUrl }));
      } catch (err) {
        console.error('Error generating QR for table', table.id, err);
      }
    });
  }, [tables]);

  const getTableUrl = (tableId: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://menvy.app';
    return `${origin}/?table=${tableId}`;
  };

  const copyLink = (tableId: string) => {
    const url = getTableUrl(tableId);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopiedId(tableId);
    showToast(`Copied QR Menu URL for Table ${tableId}`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const downloadPNG = (table: TableInfo) => {
    const dataUrl = qrDataUrls[table.id];
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QR_Table_${table.id}_ADUKKALA.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloaded QR PNG for Table ${table.id}`);
  };

  const testLaunchMenu = (tableId: string) => {
    setCurrentTable(tableId);
    setActiveWorkspace('landing');
  };

  const activeCount = tables.filter((t) => t.isActive).length;

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#20201E] py-12 sm:py-16">
      <div className="editorial-container space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#E2DBD0] pb-7">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#596B45]" />
              <span className="type-eyebrow text-[#596B45]">Table Standee Directory</span>
            </div>
            <h1 className="type-section text-[#20201E]">Table QR Standees</h1>
            <p className="text-[16px] text-[#77736D]">
              High-resolution QR deep-links for {websiteConfig.restaurantName} tables.
            </p>
          </div>

          <button
            type="button"
            onClick={() => testLaunchMenu('08')}
            className="btn-editorial-primary self-start md:self-auto"
          >
            <span>Test Table 08 Menu</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E2DBD0] text-[15px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#77736D]">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#596B45] shrink-0" />
            <span>
              Scanning any standee assigns orders directly to that table inside{' '}
              <strong className="text-[#20201E]">{websiteConfig.restaurantName}</strong>.
            </span>
          </div>
          <div className="text-[14px] font-mono text-[#20201E] bg-[#EDE7DC] px-4 py-2 rounded-xl shrink-0">
            {activeCount} of {tables.length} Tables Active
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {tables.map((table) => {
            const qrImage = qrDataUrls[table.id];

            return (
              <article
                key={table.id}
                className="editorial-card bg-white flex flex-col justify-between transition-colors hover:border-[#B69A63]"
              >
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-[#E2DBD0] mb-5">
                    <div>
                      <h2 className="type-card text-[#20201E]">{table.label}</h2>
                      <div className="text-[14px] text-[#77736D] mt-0.5">
                        {table.section} · {table.capacity} Seats
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleTableActive(table.id)}
                      className={`text-[13px] font-semibold px-3 py-1 rounded-full uppercase transition-colors ${table.isActive
                        ? 'bg-[#596B45]/15 text-[#596B45]'
                        : 'bg-[#EDE7DC] text-[#77736D]'
                        }`}
                    >
                      {table.isActive ? 'Active' : 'Offline'}
                    </button>
                  </div>

                  <div className="bg-[#F7F4EE] p-6 rounded-2xl border border-[#E2DBD0] flex flex-col items-center justify-center mb-5">
                    {qrImage ? (
                      <img
                        src={qrImage}
                        alt={`QR Code for ${table.label}`}
                        className="w-44 h-44 object-contain rounded-xl bg-white p-2.5 border border-[#E2DBD0]"
                      />
                    ) : (
                      <div className="w-44 h-44 bg-[#EDE7DC] rounded-xl flex items-center justify-center text-[15px] text-[#77736D]">
                        Generating...
                      </div>
                    )}
                    <div className="text-[13px] font-mono text-[#77736D] mt-3">
                      ?view=menu&amp;table={table.id}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E2DBD0]">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => copyLink(table.id)}
                      className="py-3 px-4 rounded-xl border border-[#E2DBD0] hover:border-[#596B45] text-[14px] font-medium text-[#20201E] flex items-center justify-center gap-2 transition-colors"
                    >
                      {copiedId === table.id ? (
                        <>
                          <Check className="w-4 h-4 text-[#596B45]" />
                          <span className="text-[#596B45]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[#77736D]" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadPNG(table)}
                      className="py-3 px-4 rounded-xl border border-[#E2DBD0] hover:border-[#596B45] text-[14px] font-medium text-[#20201E] flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4 text-[#77736D]" />
                      <span>PNG</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPrintingTable(table)}
                      className="py-3 px-4 rounded-xl bg-[#171715] hover:bg-[#2C2C28] text-[#F7F4EE] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors"
                    >
                      <Printer className="w-4 h-4 text-[#B69A63]" />
                      <span>Standee</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => testLaunchMenu(table.id)}
                      className="py-3 px-4 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Test Scan</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {printingTable && (
        <ModalDialog
          open={Boolean(printingTable)}
          onClose={() => setPrintingTable(null)}
          labelledBy="qr-print-title"
          maxWidthClass="max-w-md"
        >
          <div className="bg-white rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="qr-print-title" className="font-display text-2xl font-medium">
                  Table Standee Preview
                </h1>
                <p className="text-[14px] text-[#A9A39A]">4×6 inch acrylic tent card</p>
              </div>
              <button
                type="button"
                onClick={() => setPrintingTable(null)}
                aria-label="Close print preview"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 text-center bg-[#F7F4EE] m-6 rounded-2xl border border-[#B69A63]/50 flex flex-col items-center">
              <div className="text-[12px] uppercase font-semibold tracking-[0.18em] text-[#596B45] mb-2">
                {websiteConfig.tagline}
              </div>

              <div className="mb-3">
                <BrandLogo size="sm" tone="dark" align="center" />
              </div>

              <div className="inline-block px-4 py-1.5 rounded-full bg-[#171715] text-[#B69A63] text-[13px] font-mono font-semibold my-2">
                {printingTable.label} · {printingTable.section}
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#E2DBD0] my-3">
                <img
                  src={qrDataUrls[printingTable.id]}
                  alt={`QR code for ${printingTable.label}`}
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="mt-2 text-[15px] font-semibold text-[#20201E]">
                Scan to view menu &amp; order
              </div>
              <div className="text-[14px] text-[#77736D] mt-1 max-w-[260px] leading-relaxed">
                Instant table ordering with our 2-minute editing grace window.
              </div>
            </div>

            <div className="p-6 bg-white border-t border-[#E2DBD0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPrintingTable(null)}
                className="btn-editorial-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-editorial-primary"
              >
                <Printer className="w-4 h-4" />
                <span>Print Standee</span>
              </button>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
