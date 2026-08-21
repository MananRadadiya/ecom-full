// admin/src/components/common/DataTable.jsx
import { useState } from 'react';
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

/**
 * Reusable data table: sorting, search, pagination, bulk selection.
 * API unchanged from the previous version, only the presentation is reskinned.
 * `emptyIcon` now accepts an optional Lucide component; defaults to Inbox.
 */
export default function DataTable({
  columns,
  data,
  loading = false,
  pagination = null,
  onPageChange,
  onSort,
  searchable = false,
  searchPlaceholder = 'Search...',
  onSearch,
  emptyMessage = 'No data found',
  emptyIcon: EmptyIcon = Inbox,
  actions,
  bulkActions,
  selectedRows = [],
  onSelectRow,
  onSelectAll,
}) {
  const [sortField, setSortField] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [searchTerm, setSearchTerm] = useState('');

  const handleSort = (field) => {
    const direction = sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortDirection(direction);
    onSort && onSort(field, direction);
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    onSearch && onSearch(e.target.value);
  };

  const allSelected = data.length > 0 && selectedRows.length === data.length;
  const colSpan = columns.length + (onSelectRow ? 1 : 0);

  return (
    <div className="bg-paper border border-line rounded-md overflow-hidden">
      {/* Toolbar */}
      {(searchable || actions || bulkActions) && (
        <div className="flex items-center justify-between gap-3 p-4 border-b border-line flex-wrap">
          <div className="flex items-center gap-3">
            {searchable && (
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={searchTerm}
                  onChange={handleSearch}
                  placeholder={searchPlaceholder}
                  className="h-10 w-full sm:w-64 pl-9 pr-3 rounded-sm border border-line bg-surface-2 text-sm
                             placeholder:text-muted outline-none focus:border-ink focus:bg-paper transition-colors"
                />
              </div>
            )}
            {selectedRows.length > 0 && bulkActions && (
              <div className="flex items-center gap-2">
                <span className="text-meta text-muted tnum">{selectedRows.length} selected</span>
                {bulkActions}
              </div>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {onSelectRow && (
                <th className="w-10">
                  <input type="checkbox" checked={allSelected}
                    onChange={(e) => onSelectAll && onSelectAll(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4 align-middle" />
                </th>
              )}
              {columns.map((col) => (
                <th key={col.key}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  style={col.width ? { width: col.width } : undefined}
                  className={col.sortable ? 'cursor-pointer select-none' : ''}>
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortField === col.key && (
                      sortDirection === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-16">
                  <span className="spinner spinner-lg" />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={colSpan}>
                  <div className="empty-state">
                    <EmptyIcon size={28} className="empty-state-icon" />
                    <div className="empty-state-title">{emptyMessage}</div>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr key={(row.id || row._id) || row.id || rowIndex}>
                  {onSelectRow && (
                    <td>
                      <input type="checkbox"
                        checked={selectedRows.includes((row.id || row._id) || row.id)}
                        onChange={() => onSelectRow((row.id || row._id) || row.id)}
                        className="accent-[var(--accent)] w-4 h-4 align-middle" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row[col.key], row, rowIndex) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 p-4 border-t border-line flex-wrap">
          <span className="text-meta text-muted tnum">
            {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1}
            –{Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems}
          </span>
          <div className="flex items-center gap-1">
            <button disabled={pagination.currentPage <= 1}
              onClick={() => onPageChange && onPageChange(pagination.currentPage - 1)}
              className="w-9 h-9 grid place-items-center rounded-sm border border-line text-ink-2 hover:border-ink disabled:opacity-40 disabled:hover:border-line">
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
              let page;
              if (pagination.totalPages <= 5) page = i + 1;
              else if (pagination.currentPage <= 3) page = i + 1;
              else if (pagination.currentPage >= pagination.totalPages - 2) page = pagination.totalPages - 4 + i;
              else page = pagination.currentPage - 2 + i;
              const active = page === pagination.currentPage;
              return (
                <button key={page} onClick={() => onPageChange && onPageChange(page)}
                  className={`w-9 h-9 grid place-items-center rounded-sm text-sm font-semibold tnum ${
                    active ? 'bg-ink text-paper' : 'border border-line text-ink-2 hover:border-ink'
                  }`}>
                  {page}
                </button>
              );
            })}
            <button disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() => onPageChange && onPageChange(pagination.currentPage + 1)}
              className="w-9 h-9 grid place-items-center rounded-sm border border-line text-ink-2 hover:border-ink disabled:opacity-40 disabled:hover:border-line">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}