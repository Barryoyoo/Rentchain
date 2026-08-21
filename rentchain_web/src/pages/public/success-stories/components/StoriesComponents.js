import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Quotes, Buildings, ArrowRight } from '@phosphor-icons/react';
import { Button } from '../../../../components/ui/button';

export const STORIES = [
  { name: 'Kenneth Omandi', role: 'Property Manager', img: 'KO',
    quote: 'Managing 150 units in Kilimani was a nightmare of receipts and manually checking bank statements. RentChain automated 95% of my collection process.' },
  { name: 'Mary Wambui', role: 'Tenant', img: 'MW',
    quote: 'Finally, a way to build a credit history through rent. The instant digital receipts mean I never have to worry about missing records.' },
  { name: 'Sarah Jepkemboi', role: 'Landlord', img: 'SJ',
    quote: 'The transparency is incredible. I can see vacancies and income in real-time from London. No more guessing what my agents are doing.' },
];

export function StoriesGrid() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-32">
      {STORIES.map((story, i) => (
        <div key={i} className="relative p-10 rounded-[32px] glass-panel group hover:border-primary/50 transition-all duration-500 shadow-sm hover:shadow-xl">
          <Quotes size={64} weight="fill" className="absolute top-6 right-6 text-primary opacity-5 group-hover:opacity-10 transition-opacity" />
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white font-black text-xl">{story.img}</div>
            <div>
              <h4 className="font-heading font-bold text-text-primary">{story.name}</h4>
              <p className="text-xs text-text-secondary uppercase tracking-widest">{story.role}</p>
            </div>
          </div>
          <p className="text-lg text-text-primary leading-relaxed mb-8 italic">"{story.quote}"</p>
          <div className="flex text-warning gap-1">
            {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} weight="fill" />)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function StoriesCta() {
  return (
    <div className="rounded-[48px] bg-primary p-8 md:p-20 text-white flex flex-col items-center text-center">
      <Buildings size={64} weight="duotone" className="mb-6 opacity-20" />
      <h2 className="text-3xl md:text-5xl font-heading font-black mb-6">Ready to write your success story?</h2>
      <p className="text-xl opacity-80 mb-10 max-w-xl">Join the thousands of modern managers who choose transparency over chaos.</p>
      <Link to="/get-started">
        <Button className="bg-white text-primary hover:bg-white/90 font-black px-10 py-8 rounded-2xl text-lg shadow-2xl">
          Get Started Now <ArrowRight size={20} className="ml-2" />
        </Button>
      </Link>
    </div>
  );
}