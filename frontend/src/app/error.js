'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // Log the error for debugging (could be replaced with an error reporting service)
    console.error('Unhandled error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-accent-wash text-accent rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle size={32} />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Something went wrong</h2>
        <p className="text-ink-2 mb-8">
          An unexpected error occurred. Please try again or go back to the homepage.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="btn btn-primary flex items-center justify-center gap-2"
          >
            <RotateCcw size={16} />
            Try Again
          </button>
          <Link href="/" className="btn border border-line hover:bg-surface-2 flex items-center justify-center gap-2">
            <Home size={16} />
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
