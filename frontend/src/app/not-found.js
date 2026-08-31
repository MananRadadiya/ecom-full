import Link from 'next/link';
import { Search, ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container min-h-[70vh] flex flex-col items-center justify-center py-20 text-center">
      <div className="max-w-md w-full space-y-8">
        {/* 404 Header */}
        <div className="space-y-4">
          <h1 className="text-8xl sm:text-9xl font-black text-ink tracking-tighter">
            404
          </h1>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink">
            Page not found
          </h2>
          <p className="text-ink-2 text-base leading-relaxed">
            The page you are looking for doesn't exist, has been moved, or is temporarily unavailable.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link href="/" className="btn btn-primary w-full sm:w-auto">
            Back to Home
          </Link>
          <Link href="/shop" className="btn btn-ghost w-full sm:w-auto group">
            Continue Shopping 
            <ArrowRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}
