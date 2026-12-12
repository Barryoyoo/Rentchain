import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react';

/**
 * Modern Minimal StatsCard (Vertix V14 design language)
 * Clean white aesthetic, subtle border, smooth hover lift effect
 */
export const StatsCard = ({
  title,
  value,
  subtitle,
  change,
  trend = 'up',
  icon: Icon,
  badge,
  actionText,
  onAction,
  delay = 0,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
      whileHover={{ y: -4, transition: { duration: 0.2, ease: 'easeOut' } }}
      className="group relative bg-white border border-slate-100/90 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.05)] transition-shadow duration-300 flex flex-col justify-between"
    >
      <div>
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-700 group-hover:text-slate-900 group-hover:bg-slate-100/80 transition-colors">
                <Icon size={18} strokeWidth={2} />
              </div>
            )}
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {title}
            </p>
          </div>

          {/* Change Pill or Badge */}
          {change && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                trend === 'up'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100/80'
                  : trend === 'down'
                  ? 'bg-rose-50 text-rose-700 border-rose-100/80'
                  : 'bg-slate-50 text-slate-600 border-slate-100'
              }`}
            >
              {trend === 'up' && <TrendingUp size={11} strokeWidth={2.5} />}
              {trend === 'down' && <TrendingDown size={11} strokeWidth={2.5} />}
              {change}
            </span>
          )}

          {badge && !change && (
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-100">
              {badge}
            </span>
          )}
        </div>

        {/* Primary Metric Value */}
        <div className="space-y-1">
          <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-400 font-medium leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Optional Card Footer Action */}
      {actionText && (
        <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={onAction}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 group/btn transition-colors"
          >
            {actionText}
            <ArrowUpRight
              size={13}
              className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform"
            />
          </button>
        </div>
      )}
    </motion.div>
  );
};

export default StatsCard;
