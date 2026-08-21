import React from 'react';
import { Reveal, RevealLine } from '../components/HomeAnimations';
import { PropertyCard } from '../../../../components/ui/PropertyCard';
import { Buildings } from '@phosphor-icons/react';

const CATS = ['All', 'Apartment', 'House', 'Studio', 'Commercial'];

export default function ListingsSection({ properties, loading, category, doCat }) {
  return (
    <section id="listings" className="py-28" style={{ background: 'hsl(var(--background))' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div>
            <Reveal><RevealLine /></Reveal>
            <Reveal delay={100}><p className="text-sm font-bold uppercase tracking-widest mt-4 mb-3" style={{ color: '#1E3A2F' }}>Live Now</p></Reveal>
            <Reveal delay={150}><h2 className="text-4xl md:text-5xl font-heading font-black" style={{ color: 'hsl(var(--text-primary))' }}>Featured Properties</h2></Reveal>
          </div>
          <Reveal delay={200}>
            <div className="flex gap-2 p-1 rounded-xl glass-panel">
              {CATS.map(c => (
                <button key={c} onClick={() => doCat(c)}
                  className="px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap"
                  style={category === c
                    ? { background: '#1E3A2F', color: 'white', boxShadow: '0 2px 12px rgba(30,58,47,0.4)' }
                    : { color: 'hsl(var(--text-secondary))' }}>
                  {c}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-3xl border border-border overflow-hidden" style={{ height: 400 }}>
                <div className="h-52 animate-pulse" style={{ background: 'hsl(var(--surface-alt))' }} />
                <div className="p-5 space-y-3">
                  <div className="rounded animate-pulse" style={{ height: 12, width: '75%', background: 'hsl(var(--surface-alt))' }} />
                  <div className="rounded animate-pulse" style={{ height: 12, width: '50%', background: 'hsl(var(--surface-alt))' }} />
                </div>
              </div>
            ))}
          </div>
        ) : properties.length === 0 ? (
          <Reveal>
            <div className="text-center py-28 rounded-3xl border-2 border-dashed" style={{ borderColor: 'hsl(var(--border))', background: 'hsl(var(--surface-alt))' }}>
              <Buildings size={64} className="mx-auto mb-5 opacity-20" style={{ color: 'hsl(var(--text-secondary))' }} />
              <h3 className="text-2xl font-heading font-black mb-2" style={{ color: 'hsl(var(--text-primary))' }}>No listings yet</h3>
              <p style={{ color: 'hsl(var(--text-secondary))' }}>Properties are being verified. Check back soon.</p>
            </div>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {properties.map((prop, i) => (
              <Reveal key={prop.property_id} delay={Math.min(i * 80, 400)}>
                <PropertyCard property={prop} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
