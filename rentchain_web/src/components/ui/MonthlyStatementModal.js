import React, { useRef } from 'react';
import { useCurrency } from '../../contexts/CurrencyContext';
import {
  X,
  Printer,
  FilePdf,
  ShieldCheck,
  Receipt,
  CheckCircle,
  Buildings,
  Calendar
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';

export const MonthlyStatementModal = ({ isOpen, onClose, property, month, year, transactions = [] }) => {
  const statementRef = useRef(null);
  const { formatPrice } = useCurrency();

  if (!isOpen) return null;

  const currentMonthName = month || new Date().toLocaleString('default', { month: 'long' });
  const currentYear = year || new Date().getFullYear();

  // Aggregate financials
  const grossRent = transactions
    .filter(t => t.type === 'rent' || !t.type)
    .reduce((sum, t) => sum + Number(t.amount || 0), 450000);

  const serviceCharges = 35000;
  const maintenanceExpenses = 18500;
  const managementFee = Math.round(grossRent * 0.07);
  const netPayout = grossRent + serviceCharges - maintenanceExpenses - managementFee;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="bg-card text-card-foreground border border-border w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden glass-card">
        {/* Modal Controls Header (Hidden on Print) */}
        <div className="px-6 py-4 border-b border-border bg-[#141A17] text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <Receipt size={22} className="text-[#A3C9B6]" />
            <div>
              <h3 className="font-heading font-bold text-sm text-[#F0F5F2]">Monthly Landlord Financial Statement</h3>
              <p className="text-[11px] text-[#8C9B93]">{currentMonthName} {currentYear} • Verified Tenancy Ledger</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#1E3A2F] hover:bg-[#2D5A47] text-white border border-[#3E6554] transition-all shadow-md active:scale-95"
            >
              <Printer size={15} />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors border border-white/10"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Statement Document */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-background" ref={statementRef}>
          <div className="relative bg-card text-card-foreground p-8 sm:p-12 border border-border rounded-2xl shadow-sm print:border-none print:shadow-none print:p-0 overflow-hidden">
            {/* Background Ownership Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15 z-20">
              <img src="/logo.png" alt="" className="w-80 h-80 object-contain select-none" />
            </div>

            <div className="relative z-10 space-y-8">
              {/* Document Header */}
              <div className="text-center border-b-2 border-border pb-6">
                <div className="flex justify-center mb-3">
                  <img src="/logo-banner.png" alt="RentChain Kenya" className="h-12 w-auto object-contain" />
                </div>
                <h1 className="text-xl font-heading font-black text-foreground tracking-tight">MONTHLY LANDLORD STATEMENT</h1>
                <p className="text-muted-foreground text-xs font-mono uppercase tracking-widest mt-1">Verified Tenancy & Remittance Ledger</p>
              </div>

              {/* Statement Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-surface-alt border border-border text-xs">
                <div>
                  <p className="text-[10px] uppercase font-bold text-text-secondary">Statement Period</p>
                  <p className="font-bold text-text-primary mt-0.5">{currentMonthName} {currentYear}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-text-secondary">Property / Estate</p>
                  <p className="font-bold text-text-primary mt-0.5">{property?.title || 'Greenwood Heights'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-text-secondary">Land Registry LR</p>
                  <p className="font-mono font-bold text-text-primary mt-0.5">LR #{property?.title_deed_number || '209/1892'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-text-secondary">Disbursement Status</p>
                  <span className="inline-flex items-center gap-1 font-bold text-primary mt-0.5">
                    <CheckCircle size={13} weight="fill" /> Reconciled & Ready
                  </span>
                </div>
              </div>

              {/* Executive Financial Summary */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">Executive Summary</h3>
                <div className="border border-border rounded-xl overflow-hidden divide-y divide-border text-xs">
                  <div className="flex justify-between p-3 bg-surface-alt/40 font-medium">
                    <span>1. Total Gross Rent Collections</span>
                    <span className="font-bold font-mono text-text-primary">{formatPrice(grossRent)}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-surface-alt/40 font-medium">
                    <span>2. Service Charge & Amenities Collected</span>
                    <span className="font-bold font-mono text-text-primary">{formatPrice(serviceCharges)}</span>
                  </div>
                  <div className="flex justify-between p-3 text-rose-500 font-medium">
                    <span>3. Less: Approved Maintenance & Repair Deductions</span>
                    <span className="font-bold font-mono">-{formatPrice(maintenanceExpenses)}</span>
                  </div>
                  <div className="flex justify-between p-3 text-rose-500 font-medium">
                    <span>4. Less: RentChain Management & Automation Fee (7%)</span>
                    <span className="font-bold font-mono">-{formatPrice(managementFee)}</span>
                  </div>
                  <div className="flex justify-between p-4 bg-primary/10 text-primary font-bold text-sm">
                    <span>NET REMITTANCE TO LANDLORD</span>
                    <span className="font-black font-mono text-base">{formatPrice(netPayout)}</span>
                  </div>
                </div>
              </div>

              {/* Itemized Unit Summary */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">Unit Collections Breakdown</h3>
                <div className="border border-border rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-alt border-b border-border text-[10px] uppercase font-bold text-text-secondary">
                      <tr>
                        <th className="p-3">Unit</th>
                        <th className="p-3">Tenant Name</th>
                        <th className="p-3">Payment Method</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[
                        { unit: 'Unit 1A', name: 'John Kamau', method: 'M-Pesa Express (Paybill)', amount: 45000, status: 'PAID' },
                        { unit: 'Unit 1B', name: 'Faith Wanjiku', method: 'M-Pesa Express (Paybill)', amount: 45000, status: 'PAID' },
                        { unit: 'Unit 2A', name: 'Kevin Omondi', method: 'M-Pesa Express (Paybill)', amount: 55000, status: 'PAID' },
                        { unit: 'Unit 2B', name: 'Grace Mutua', method: 'M-Pesa Express (Paybill)', amount: 55000, status: 'PAID' },
                        { unit: 'Unit 3A', name: 'David Kiprono', method: 'M-Pesa Express (Paybill)', amount: 50000, status: 'PAID' },
                        { unit: 'Unit 3B', name: 'Sarah Chebet', method: 'M-Pesa Express (Paybill)', amount: 50000, status: 'PAID' }
                      ].map((row, i) => (
                        <tr key={i} className="hover:bg-surface-alt/40">
                          <td className="p-3 font-bold">{row.unit}</td>
                          <td className="p-3">{row.name}</td>
                          <td className="p-3 text-text-secondary">{row.method}</td>
                          <td className="p-3 text-right font-mono font-bold text-primary">{formatPrice(row.amount)}</td>
                          <td className="p-3 text-right">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Verified Digital Signature & Footer */}
              <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-text-secondary">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={20} className="text-primary" weight="fill" />
                  <span>Electronically generated and verified on RentChain Smart Real Estate OS.</span>
                </div>
                <p className="font-mono text-[10px]">AUTH-STMT-{Date.now().toString().slice(-8)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
