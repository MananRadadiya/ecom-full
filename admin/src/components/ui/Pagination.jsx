import { ChevronLeft, ChevronRight } from 'lucide-react';
import Select from './Select';

export default function Pagination({ page, setPage, limit, setLimit, totalPages, totalItems }) {
  if (totalPages <= 1 && (!setLimit)) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-line/50">
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted font-medium">Rows per page:</span>
        <div className="w-20">
          <Select
            value={limit}
            onChange={(e) => { 
              if (setLimit) {
                setLimit(Number(e.target.value));
                setPage(1);
              }
            }}
            options={[
              { label: '10', value: 10 },
              { label: '15', value: 15 },
              { label: '20', value: 20 },
              { label: '30', value: 30 },
              { label: '50', value: 50 },
              { label: '100', value: 100 },
            ]}
            size="sm"
          />
        </div>
        {totalItems !== undefined && (
          <span className="text-sm text-muted border-l border-line pl-3 ml-1 tnum">Total: {totalItems}</span>
        )}
      </div>

      {totalPages > 0 && (
        <div className="flex items-center gap-2">
          <button 
            disabled={page <= 1} 
            onClick={() => setPage(p => p - 1)} 
            className="btn btn-secondary btn-sm h-8 px-2.5"
          >
            <ChevronLeft size={16} className="-ml-1" /> Prev
          </button>
          <span className="text-sm text-ink font-medium px-2 tnum">
            Page {page} of {totalPages}
          </span>
          <button 
            disabled={page >= totalPages} 
            onClick={() => setPage(p => p + 1)} 
            className="btn btn-secondary btn-sm h-8 px-2.5"
          >
            Next <ChevronRight size={16} className="-mr-1" />
          </button>
        </div>
      )}
    </div>
  );
}
