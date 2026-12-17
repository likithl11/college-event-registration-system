import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-indigo-600" />
          <span className="font-semibold text-slate-700">CampusPulse</span>
          <span>— College Event Registration System</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link to="/events" className="hover:text-indigo-600">
            Browse Events
          </Link>
          <Link to="/signup" className="hover:text-indigo-600">
            Student Sign Up
          </Link>
          <Link to="/login" className="hover:text-indigo-600">
            Portal Login
          </Link>
          <span className="text-slate-400">
            React • Node.js • MongoDB • Docker • Jenkins • AWS EC2
          </span>
        </div>
      </div>
    </footer>
  );
}
