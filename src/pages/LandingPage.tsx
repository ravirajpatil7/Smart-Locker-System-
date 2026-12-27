import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAppStore } from '../store/AppContext';

interface LandingPageProps {
  onNavigateAuth: (view: 'login' | 'register') => void;
}

export function LandingPage({ onNavigateAuth }: LandingPageProps) {
  const { db, pushToast } = useAppStore();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [campusImgFailed, setCampusImgFailed] = useState(false);
  const [officeImgFailed, setOfficeImgFailed] = useState(false);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    organization: '',
    message: '',
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactError, setContactError] = useState('');

  const totalLockers = db.lockers.length;
  const availableLockers = db.lockers.filter(
    (l) => l.status === 'Available'
  ).length;
  const uniqueLocations = new Set(db.lockers.map((l) => l.location)).size;
  const registeredUsersCount = db.users.filter((u) => u.role === 'user').length;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setContactError('Please complete your name, email, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email)) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactError('');
    setContactSubmitted(true);
    pushToast('success', 'Inquiry sent to the SmartLocker deployment team.');
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 transition-colors duration-200">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#home"
            className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white">
              <Lock className="w-4 h-4" />
            </span>
            <span>SmartLocker</span>
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#home"
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#about"
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#features"
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#contact"
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: Login & Register actions */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('register')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Register
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-4 mb-3">
              <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
                Smart-City Storage &amp; Campus Facility Management
              </p>
              <ThemeToggle showLabel />
            </div>
            <h1
              className="font-display font-bold tracking-tight text-[#0F172A] dark:text-white leading-[1.08]"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                textWrap: 'balance',
              }}
            >
              Intelligent Locker Allocation for Modern Campuses &amp; Workplaces
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Reserve, approve, and monitor physical storage bays across libraries,
              hostels, offices, and transit hubs with zero double bookings and
              complete audit visibility.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Book Your Locker</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateAuth('register')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F172A] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Create User Account
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Role-based Admin &amp; User portals</span>
              <span aria-hidden="true">·</span>
              <span>Real-time overlap prevention</span>
              <span aria-hidden="true">·</span>
              <span>Automated release &amp; maintenance logs</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_smart_locker_1796738568655.jpg"
                  alt="Modern architectural smart locker bank inside a contemporary university atrium"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-blue-50 dark:from-slate-900 dark:to-slate-800 text-slate-600 dark:text-slate-300">
                  <Lock className="w-12 h-12 text-[#2563EB] mb-3" />
                  <p className="font-display font-semibold text-slate-900 dark:text-white">
                    SmartLocker Architectural Bank
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-width 4-Column KPI Strip below hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Lockers Managed
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-[#0F172A] dark:text-white tabular-nums">
              {totalLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across modular bays
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ready for Booking
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {availableLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Available right now
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Connected Facilities
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-[#0F172A] dark:text-white tabular-nums">
              {uniqueLocations}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Campus, hostel &amp; mall hubs
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Registered Members
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
              {registeredUsersCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Verified active accounts
            </p>
          </div>
        </div>
      </section>

      {/* About / Facility Showcase */}
      <section id="about" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-16 lg:py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
              About the Platform
            </p>
            <h2
              className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Built for high-traffic university halls, corporate offices, and civic centers
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              Manual spreadsheet tracking and physical key handoffs create lost inventory,
              overlapping reservations, and delayed maintenance. SmartLocker unifies member
              booking requests, administrator approvals, payment tracking, and repair logs
              in one synchronized system.
            </p>
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-8">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-950">
              <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                {!campusImgFailed ? (
                  <img
                    src="/src/assets/images/facility_campus_library_1796738570002.jpg"
                    alt="Modular digital storage lockers along a sunlit university library corridor"
                    referrerPolicy="no-referrer"
                    onError={() => setCampusImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Building2 className="w-10 h-10 text-slate-400" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
                  Colleges, Libraries &amp; Hostels
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Students browse live locker availability by building and size, book for
                  exam weeks or full semesters, and receive automated expiry reminders.
                </p>
              </div>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-950">
              <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                {!officeImgFailed ? (
                  <img
                    src="/src/assets/images/facility_office_hub_1796738569105.jpg"
                    alt="Corporate lobby with brushed aluminum smart parcel and personal lockers"
                    referrerPolicy="no-referrer"
                    onError={() => setOfficeImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Building2 className="w-10 h-10 text-slate-400" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
                  Corporate Workplaces &amp; Retail Malls
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Facility managers track occupancy analytics, flag overdue rentals, isolate
                  units for maintenance, and export CSV or PDF operational reports.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Bento */}
      <section id="features" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
            Core Capabilities
          </p>
          <h2 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-white">
            End-to-end allocation controls without manual spreadsheets
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-4">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-xl text-[#0F172A] dark:text-white">
              01. Conflict-Free Booking &amp; Approval Pipeline
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Every booking request validates locker availability and date-range overlaps
              against active and approved rentals before entering the administrator queue.
              Approvals allocate the locker immediately; rejections record reasons and keep
              units open.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
              02. Multi-Criteria Discovery
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Filter 100+ lockers in real time by building location, compartment size,
              daily rate range in ₹, and color-coded availability status.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <Wrench className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
              03. Maintenance Lifecycle
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Log hardware faults with start dates, lock affected units out of user
              selection, and restore availability automatically once repairs finish.
            </p>
          </div>

          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-xl text-[#0F172A] dark:text-white">
              04. Live Analytics, Payments &amp; Audit Exports
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Track occupancy rate, monthly booking volume, simulated payment ledgers in
              Rupees, and overdue rentals computed directly from live database tables. Export
              any operational report to CSV or printable PDF.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works + Why Choose Us */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-16 lg:py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
              How It Works
            </p>
            <h2 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-white">
              Four steps from search to allocated locker
            </h2>
            <div className="mt-8 space-y-6">
              {[
                {
                  num: '01',
                  title: 'Browse Live Availability',
                  desc: 'Filter lockers by campus wing, compartment size, and daily rental fee. Only Available lockers can be selected.',
                },
                {
                  num: '02',
                  title: 'Select Rental Window & Submit',
                  desc: 'Choose start and end dates. The system checks for date overlaps and calculates the exact rental total automatically.',
                },
                {
                  num: '03',
                  title: 'Administrator Verification',
                  desc: 'Facility admins review pending requests, approve valid bookings, and trigger instant allocation and user notifications.',
                },
                {
                  num: '04',
                  title: 'Manage, Renew, or Release',
                  desc: 'Track remaining rental days from your Active Locker screen, extend your term online, or release the locker early.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-5 pb-6 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                >
                  <span className="font-mono text-sm font-semibold text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-md shrink-0">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F172A] dark:bg-slate-950 border border-slate-800 text-white rounded-xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-sm font-medium text-blue-400">Why Choose Us</p>
              <h2 className="mt-2 font-display font-bold text-2xl text-white">
                Engineered for operational reliability
              </h2>
              <ul className="mt-6 space-y-4 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span>
                    Zero double-booking guarantee across overlapping active and approved date ranges.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span>
                    Strict role isolation between end-user booking portals and admin controls.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span>
                    Unified relational database powering real-time KPIs, charts, and CSV/PDF exports.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span>
                    Clear color-plus-label indicators for Available, Occupied, Reserved, and Maintenance bays.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="w-full py-3 px-5 bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <span>Open Live System Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
              Contact Operations
            </p>
            <h2 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-white">
              Deploy SmartLocker at your facility
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Questions regarding campus rollout, hardware bay sizing, or administrator
              onboarding? Send a message to our operations desk.
            </p>
            <div className="mt-8 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>Innovation Hub, Building 4, Suite 210</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>operations@smartlocker.io</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>+1 (555) 204-8800</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
            {contactSubmitted ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
                <h3 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
                  Message Received
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Thank you, {contactForm.name}. Our deployment team will respond to{' '}
                  {contactForm.email}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setContactSubmitted(false);
                    setContactForm({ name: '', email: '', organization: '', message: '' });
                  }}
                  className="mt-6 px-4 py-2 text-sm font-medium text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                {contactError && (
                  <div className="p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg">
                    {contactError}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, name: e.target.value })
                      }
                      placeholder="Jane Doe"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Work or Campus Email
                    </label>
                    <input
                      type="email"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, email: e.target.value })
                      }
                      placeholder="jane@university.edu"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Organization / Campus Name
                  </label>
                  <input
                    type="text"
                    value={contactForm.organization}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, organization: e.target.value })
                    }
                    placeholder="Central Institute of Technology"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, message: e.target.value })
                    }
                    placeholder="Tell us about your locker volume and building locations..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Send Inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 font-display font-semibold text-[#0F172A] dark:text-white">
            <Lock className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
            <span>Smart Locker Allocation System</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#about" className="hover:text-[#0F172A] dark:hover:text-white">
              About
            </a>
            <a href="#features" className="hover:text-[#0F172A] dark:hover:text-white">
              Features
            </a>
            <a href="#contact" className="hover:text-[#0F172A] dark:hover:text-white">
              Contact
            </a>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-[#0F172A] dark:hover:text-white"
            >
              Portal Login
            </button>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            © {new Date().getFullYear()} SmartLocker Operations. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
