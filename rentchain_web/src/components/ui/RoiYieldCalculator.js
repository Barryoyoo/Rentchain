import React, { useState, useMemo } from 'react';
import { useCurrency } from '../../contexts/CurrencyContext';
import { Calculator, TrendUp, Coin, PiggyBank, Percent, Sparkle } from '@phosphor-icons/react';

export const RoiYieldCalculator = () => {
  const { formatPrice } = useCurrency();

  const [purchasePrice, setPurchasePrice] = useState(8500000);
  const [monthlyRent, setMonthlyRent] = useState(65000);
  const [occupancyRate, setOccupancyRate] = useState(92);
  const [annualMaintenance, setAnnualMaintenance] = useState(50000);
  const [managementFeePct, setManagementFeePct] = useState(7);

  const metrics = useMemo(() => {
    const pPrice = Number(purchasePrice) || 1;
    const mRent = Number(monthlyRent) || 0;
    const occ = (Number(occupancyRate) || 0) / 100;
    const maint = Number(annualMaintenance) || 0;
    const mgmt = (Number(managementFeePct) || 0) / 100;

    // Gross annual rent if 100% occupied
    const potentialGrossRent = mRent * 12;
    // Effective gross rent based on occupancy
    const effectiveGrossRent = potentialGrossRent * occ;

    // Gross Yield
    const grossYield = (potentialGrossRent / pPrice) * 100;

    // Operating expenses
    const managementExpense = effectiveGrossRent * mgmt;
    const totalExpenses = maint + managementExpense;

    // Net Operating Income (NOI)
    const netIncome = effectiveGrossRent - totalExpenses;
    const netYield = (netIncome / pPrice) * 100;
    const paybackYears = netIncome > 0 ? (pPrice / netIncome).toFixed(1) : '—';

    return {
      potentialGrossRent,
      effectiveGrossRent,
      grossYield: grossYield.toFixed(2),
      netIncome,
      netYield: netYield.toFixed(2),
      paybackYears
    };
  }, [purchasePrice, monthlyRent, occupancyRate, annualMaintenance, managementFeePct]);

  return (
    <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-xl glass-card font-sans">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
        <div className="w-11 h-11 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center text-[#A3C9B6]">
          <Calculator size={24} weight="duotone" />
        </div>
        <div>
          <h3 className="font-heading font-black text-lg text-text-primary">Rental Yield & ROI Calculator</h3>
          <p className="text-xs text-text-secondary">Project your annual returns and cash flow on Kenyan real estate</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sliders and inputs */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1.5 text-xs font-bold">
              <span className="text-text-secondary">Property Purchase Price</span>
              <span className="text-primary font-mono">{formatPrice(purchasePrice)}</span>
            </div>
            <input
              type="range"
              min={1000000}
              max={50000000}
              step={250000}
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(Number(e.target.value))}
              className="w-full h-2 bg-surface-alt rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5 text-xs font-bold">
              <span className="text-text-secondary">Expected Monthly Rent</span>
              <span className="text-primary font-mono">{formatPrice(monthlyRent)} / mo</span>
            </div>
            <input
              type="range"
              min={10000}
              max={500000}
              step={5000}
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(Number(e.target.value))}
              className="w-full h-2 bg-surface-alt rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-text-secondary mb-1 block">Occupancy Rate</label>
              <div className="relative">
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={occupancyRate}
                  onChange={(e) => setOccupancyRate(Number(e.target.value))}
                  className="w-full h-10 px-3 pr-7 rounded-xl text-xs font-bold border border-border bg-surface-alt text-text-primary"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">%</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-text-secondary mb-1 block">Annual Maint. (KES)</label>
              <input
                type="number"
                value={annualMaintenance}
                onChange={(e) => setAnnualMaintenance(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl text-xs font-bold border border-border bg-surface-alt text-text-primary"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-text-secondary mb-1 block">Mgmt Fee %</label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={managementFeePct}
                  onChange={(e) => setManagementFeePct(Number(e.target.value))}
                  className="w-full h-10 px-3 pr-7 rounded-xl text-xs font-bold border border-border bg-surface-alt text-text-primary"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Results Card */}
        <div className="p-6 rounded-2xl bg-[#141A17] text-white border border-[#2D5A47] flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3C9B6] flex items-center gap-1">
                <Sparkle size={14} weight="fill" /> Yield Projection
              </span>
              <span className="text-[10px] text-[#8C9B93]">Annual Pro-Rata</span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <p className="text-[10px] uppercase font-bold text-[#8C9B93]">Gross Rental Yield</p>
                <p className="text-2xl font-black text-white mt-1">{metrics.grossYield}%</p>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <p className="text-[10px] uppercase font-bold text-[#A3C9B6]">Net Annual Yield</p>
                <p className="text-2xl font-black text-[#A3C9B6] mt-1">{metrics.netYield}%</p>
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-white/10 pt-3 text-[#D0DDD5]">
              <div className="flex justify-between">
                <span>Effective Annual Revenue:</span>
                <span className="font-bold text-white">{formatPrice(metrics.effectiveGrossRent)}</span>
              </div>
              <div className="flex justify-between">
                <span>Net Annual Cash Flow (NOI):</span>
                <span className="font-bold text-[#A3C9B6]">{formatPrice(metrics.netIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Payback Horizon:</span>
                <span className="font-bold text-white">{metrics.paybackYears} Years</span>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-[#8C9B93] mt-4 italic">
            Automate tenant collections and lease generation on RentChain to maximize occupancy rates.
          </p>
        </div>
      </div>
    </div>
  );
};
