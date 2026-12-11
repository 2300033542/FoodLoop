import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Leaf, ShieldAlert, Truck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-12">
      <section className="card-surface overflow-hidden bg-gradient-to-br from-white via-white to-emerald-50/70 p-8 sm:p-12">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-[#15803D]">
              <Leaf className="h-3.5 w-3.5" />
              Reduce Food Waste. Share Food. Help Communities.
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Connect surplus food with communities that need it most.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              FoodLoop coordinates restaurants, caterers, and households with verified NGOs and volunteer riders through transparent food safety declarations, atomic reservations, and tracked handoffs.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={user ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-base">
                {user ? 'Open Dashboard' : 'Join FoodLoop'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/donations" className="btn-secondary px-6 py-3 text-base">
                Browse Available Food
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Users,
                title: 'For Food Donors',
                desc: 'Publish surplus meals or produce with collection deadlines, storage conditions, and allergen notes.',
              },
              {
                icon: CheckCircle2,
                title: 'For NGOs',
                desc: 'Search live local listings, request needed quantities, and confirm delivery completion.',
              },
              {
                icon: Truck,
                title: 'For Volunteers',
                desc: 'Accept open pickup assignments, access authorized pickup details, and log collection milestones.',
              },
              {
                icon: Clock,
                title: 'Deadline Safeguards',
                desc: 'Expired listings are automatically blocked from new claims to support timely coordination.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#15803D]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {[
          {
            step: '01',
            title: 'List & Declare',
            desc: 'Donors enter food category, quantity, preparation time, collection deadline, storage type, and allergen status.',
          },
          {
            step: '02',
            title: 'Request & Reserve Atomically',
            desc: 'NGOs submit requests; donor approval atomically reserves the donation for one NGO to avoid double-booking.',
          },
          {
            step: '03',
            title: 'Collect & Confirm',
            desc: 'Volunteers update status from Assigned to Collected and Delivered; NGOs confirm receipt to complete the loop.',
          },
        ].map((item) => (
          <div key={item.step} className="card-surface p-6">
            <span className="text-xs font-extrabold tracking-widest text-[#15803D]">STEP {item.step}</span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Important Food Safety Disclaimer</p>
            <p className="mt-1 text-amber-900">
              All listing details, preparation timestamps, storage notes, and allergen declarations are provided by the food donor. FoodLoop does not inspect or certify food as safe for consumption; receiving organizations must perform appropriate visual, temperature, and hygiene checks before distribution.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
