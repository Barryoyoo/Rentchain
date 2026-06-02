import React from 'react';
import { Star, Quotes, UserCircle, Buildings, ArrowRight } from '@phosphor-icons/react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/button';
import { Link } from 'react-router-dom';

const SuccessStories = () => {
  const stories = [
    {
      name: "Kenneth Omandi",
      role: "Property Manager",
      quote: "Managing 150 units in Kilimani was a nightmare of receipts and manually checking bank statements. RentChain automated 95% of my collection process.",
      img: "KO"
    },
    {
      name: "Mary Wambui",
      role: "Tenant",
      quote: "Finally, a way to build a credit score through rent. The instant digital receipts mean I never have to worry about missing records.",
      img: "MW"
    },
    {
      name: "Sarah Jepkemboi",
      role: "Landlord",
      quote: "The transparency is incredible. I can see vacancies and income in real-time from London. No more guessing what my agents are doing.",
      img: "SJ"
    }
  ];

  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo />
        </div>
      </nav>

      <main className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-6">
              Empowering Over <span className="text-primary tracking-tighter">10,000+</span> Kenyan Homes.
            </h1>
            <p className="text-xl text-text-secondary max-w-2xl mx-auto">
              Real stories from real landlords and tenants who transformed their rental experience with RentChain.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-32">
            {stories.map((story, i) => (
              <div key={i} className="relative p-10 rounded-[32px] bg-surface border border-border group hover:border-primary/50 transition-all duration-500 shadow-sm hover:shadow-xl">
                <Quotes size={64} weight="fill" className="absolute top-6 right-6 text-primary opacity-5 group-hover:opacity-10 transition-opacity" />
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white font-black text-xl">
                    {story.img}
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-text-primary">{story.name}</h4>
                    <p className="text-xs text-text-secondary uppercase tracking-widest">{story.role}</p>
                  </div>
                </div>
                <p className="text-lg text-text-primary leading-relaxed mb-8 italic">
                  "{story.quote}"
                </p>
                <div className="flex text-warning gap-1">
                  {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} weight="fill" />)}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[48px] bg-primary p-8 md:p-20 text-white flex flex-col items-center text-center">
            <Buildings size={64} weight="duotone" className="mb-6 opacity-20" />
            <h2 className="text-3xl md:text-5xl font-heading font-black mb-6">Ready to write your success story?</h2>
            <p className="text-xl opacity-80 mb-10 max-w-xl">Join the thousands of modern managers who choose transparency over chaos.</p>
            <Link to="/register">
              <Button className="bg-white text-primary hover:bg-white/90 font-black px-10 py-8 rounded-2xl text-lg shadow-2xl">
                Get Started Now
                <ArrowRight size={20} className="ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SuccessStories;
