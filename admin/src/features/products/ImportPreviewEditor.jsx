import { useState, useRef, useEffect, useMemo } from 'react';
import { X, Save, Plus, Trash2, Undo2, Table2, AlertCircle, CheckCircle2, ArrowLeft, Hash, Keyboard, Zap, ArrowDown, ArrowUp, HelpCircle, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * ImportPreviewEditor — Full spreadsheet-like CSV editor with inline error highlighting.
 *
 * Props:
 *   isOpen        — boolean
 *   headers       — string[]: CSV column headers
 *   rows          — object[]: parsed row objects (each has `_raw`, `errors`)
 *   errorMap      — Map<string, { issue, fix, column }>: keyed by "rowIdx-colIdx"
 *   validators    — object: { [colIdx]: (value) => boolean } for real-time validation
 *   onSave        — (updatedRawRows: string[][]) => void
 *   onClose       — () => void
 */
export default function ImportPreviewEditor({ isOpen, headers, rows, errorMap, validators, categories = [], brands = [], onSave, onClose }) {
  // Editable grid: string[][]
  const [grid, setGrid] = useState([]);
  const [activeCell, setActiveCell] = useState(null);  // { row, col }
  const [editValue, setEditValue] = useState('');
  const [history, setHistory] = useState([]);
  const [selectedRows, setSelectedRows] = useState(new Set());

  // Tracks cells that were originally errored (from errorMap)
  const [originalErrors, setOriginalErrors] = useState(new Map());
  // Tracks cells user has fixed (turned from red → green)
  const [fixedCells, setFixedCells] = useState(new Set());
  // Tracks cells that user edited but are still invalid
  const [stillErrored, setStillErrored] = useState(new Set());

  const editInputRef = useRef(null);
  const tableRef = useRef(null);
  const firstErrorRef = useRef(null);

  // Initialize grid + error tracking
  useEffect(() => {
    if (isOpen && rows.length > 0) {
      const colCount = headers.length;
      const initial = rows.map(r => {
        const padded = [...(r._raw || [])];
        while (padded.length < colCount) padded.push('');
        return padded.slice(0, colCount);
      });
      setGrid(initial);
      setActiveCell(null);
      setEditValue('');
      setHistory([]);
      setSelectedRows(new Set());
      setFixedCells(new Set());
      setStillErrored(new Set());

      // Clone error map
      if (errorMap) {
        setOriginalErrors(new Map(errorMap));
      } else {
        setOriginalErrors(new Map());
      }
    }
  }, [isOpen]);

  // Focus input when active cell changes
  useEffect(() => {
    if (activeCell && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [activeCell]);

  // Scroll to first error on open
  useEffect(() => {
    if (isOpen && firstErrorRef.current) {
      setTimeout(() => {
        firstErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [isOpen, originalErrors]);

  if (!isOpen || headers.length === 0) return null;

  // ── Cell state helpers ──
  const getCellKey = (row, col) => `${row}-${col}`;

  const getCellState = (row, col) => {
    const key = getCellKey(row, col);
    if (fixedCells.has(key)) return 'fixed';      // was red, now green
    if (stillErrored.has(key)) return 'error';      // user edited but still invalid
    if (originalErrors.has(key)) return 'error';    // original error, not yet edited
    return 'normal';
  };

  const getErrorInfo = (row, col) => {
    const key = getCellKey(row, col);
    return originalErrors.get(key) || null;
  };

  // Count errors remaining
  const errorCellCount = useMemo(() => {
    let count = 0;
    originalErrors.forEach((_, key) => {
      if (!fixedCells.has(key)) count++;
    });
    // Add cells that are still errored after edit
    stillErrored.forEach(key => {
      if (!originalErrors.has(key)) count++;
    });
    return count;
  }, [originalErrors, fixedCells, stillErrored]);

  const fixedCellCount = fixedCells.size;
  const totalOriginalErrors = originalErrors.size;

  // ── Active cell error info for the context bar ──
  const activeCellError = activeCell ? getErrorInfo(activeCell.row, activeCell.col) : null;
  const activeCellState = activeCell ? getCellState(activeCell.row, activeCell.col) : 'normal';

  // ── Grid operations ──
  const pushHistory = () => {
    setHistory(prev => [...prev.slice(-30), grid.map(r => [...r])]);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setGrid(prev);
    setActiveCell(null);
    // Recalculate fixed/errored cells based on restored grid
    recalculateCellStates(prev);
    toast.success('Change undone', { duration: 1000 });
  };

  const recalculateCellStates = (currentGrid) => {
    const newFixed = new Set();
    const newStillErrored = new Set();

    originalErrors.forEach((errInfo, key) => {
      const [r, c] = key.split('-').map(Number);
      const val = currentGrid[r]?.[c];
      if (val !== undefined && validators?.[c]) {
        if (validators[c](val)) {
          newFixed.add(key);
        } else {
          newStillErrored.add(key);
        }
      }
    });

    setFixedCells(newFixed);
    setStillErrored(newStillErrored);
  };

  const startEdit = (row, col) => {
    setActiveCell({ row, col });
    setEditValue(grid[row][col] || '');
  };

  const commitEdit = (nextCell = null) => {
    if (!activeCell) return;
    const { row, col } = activeCell;
    const key = getCellKey(row, col);

    pushHistory();
    const newGrid = grid.map(r => [...r]);
    newGrid[row][col] = editValue;
    setGrid(newGrid);

    // Real-time validation for this cell
    if (originalErrors.has(key) || stillErrored.has(key)) {
      const isValid = validators?.[col] ? validators[col](editValue) : !!editValue?.trim();
      if (isValid) {
        setFixedCells(prev => new Set(prev).add(key));
        setStillErrored(prev => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      } else {
        setFixedCells(prev => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
        if (originalErrors.has(key)) {
          setStillErrored(prev => new Set(prev).add(key));
        }
      }
    }

    if (nextCell) {
      setActiveCell(nextCell);
      setEditValue(newGrid[nextCell.row]?.[nextCell.col] || '');
    } else {
      setActiveCell(null);
      setEditValue('');
    }
  };

  const cancelEdit = () => {
    setActiveCell(null);
    setEditValue('');
  };

  const handleKeyDown = (e) => {
    if (!activeCell) return;
    const { row, col } = activeCell;

    if (e.key === 'Enter') {
      e.preventDefault();
      const nextRow = row < grid.length - 1 ? row + 1 : null;
      commitEdit(nextRow !== null ? { row: nextRow, col } : null);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const nextCol = col + 1;
      if (nextCol < headers.length) {
        commitEdit({ row, col: nextCol });
      } else if (row < grid.length - 1) {
        commitEdit({ row: row + 1, col: 0 });
      } else {
        commitEdit();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };

  const addRow = () => {
    pushHistory();
    setGrid(prev => [...prev, headers.map(() => '')]);
    toast.success('Row added', { duration: 1000 });
  };

  const deleteSelectedRows = () => {
    if (selectedRows.size === 0) return;
    pushHistory();
    setGrid(prev => prev.filter((_, i) => !selectedRows.has(i)));
    // Clean up error tracking for deleted rows
    // (simplified: just clear and let Apply recalculate)
    setSelectedRows(new Set());
    setActiveCell(null);
    toast.success(`${selectedRows.size} row(s) deleted`, { duration: 1500 });
  };

  const toggleRowSelect = (idx) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedRows(selectedRows.size === grid.length ? new Set() : new Set(grid.map((_, i) => i)));
  };

  // Navigate to next/previous error
  const navigateError = (direction) => {
    const errorKeys = [];
    originalErrors.forEach((_, key) => {
      if (!fixedCells.has(key)) errorKeys.push(key);
    });
    if (errorKeys.length === 0) return;

    // Sort by row, then col
    errorKeys.sort((a, b) => {
      const [ar, ac] = a.split('-').map(Number);
      const [br, bc] = b.split('-').map(Number);
      return ar !== br ? ar - br : ac - bc;
    });

    if (!activeCell) {
      const [r, c] = errorKeys[0].split('-').map(Number);
      startEdit(r, c);
      return;
    }

    const currentKey = getCellKey(activeCell.row, activeCell.col);
    const currentIdx = errorKeys.indexOf(currentKey);
    let nextIdx;
    if (direction === 'next') {
      nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % errorKeys.length;
    } else {
      nextIdx = currentIdx === -1 ? errorKeys.length - 1 : (currentIdx - 1 + errorKeys.length) % errorKeys.length;
    }
    const [r, c] = errorKeys[nextIdx].split('-').map(Number);
    
    // Commit current edit first if active
    if (activeCell) commitEdit();
    startEdit(r, c);
  };

  const handleApply = () => {
    if (grid.length === 0) {
      toast.error('Cannot save an empty table.');
      return;
    }
    onSave(grid);
  };

  // ── Cell style getters ──
  const getCellStyle = (row, col) => {
    const state = getCellState(row, col);
    const isActive = activeCell?.row === row && activeCell?.col === col;

    if (isActive) {
      if (state === 'error') {
        return {
          outline: '2px solid var(--bad)',
          outlineOffset: '-1px',
          background: '#FEF2F0',
          zIndex: 5,
        };
      }
      if (state === 'fixed') {
        return {
          outline: '2px solid var(--ok)',
          outlineOffset: '-1px',
          background: '#EDFCF3',
          zIndex: 5,
        };
      }
      return {
        outline: '2px solid var(--accent)',
        outlineOffset: '-1px',
        background: 'var(--accent-wash)',
        zIndex: 5,
      };
    }

    if (state === 'error') {
      return {
        background: '#FEF2F0',
        boxShadow: 'inset 0 0 0 2px #F5C6C0',
      };
    }
    if (state === 'fixed') {
      return {
        background: '#EDFCF3',
        boxShadow: 'inset 0 0 0 2px #B6E9CE',
      };
    }
    return {};
  };

  const hasChanges = history.length > 0;
  const allFixed = errorCellCount === 0 && totalOriginalErrors > 0;

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col" style={{ background: 'var(--bg-page)' }}>
      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0 border-b border-line" style={{ background: 'var(--paper)' }}>
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink"
            title="Back to preview"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="h-6 w-px bg-line" />
          <div className="flex items-center gap-2">
            <Table2 size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="text-sm font-bold text-ink tracking-tight">CSV Editor</h2>
          </div>

          {/* Error / Fixed stats */}
          <div className="flex items-center gap-2 ml-3">
            {errorCellCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold" style={{ background: '#FDECEA', color: 'var(--bad)' }}>
                <AlertCircle size={12} />
                {errorCellCount} error{errorCellCount !== 1 ? 's' : ''}
              </span>
            )}
            {fixedCellCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                <CheckCircle2 size={12} />
                {fixedCellCount} fixed
              </span>
            )}
            {allFixed && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                <Zap size={12} />
                All errors resolved!
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Error navigation */}
          {errorCellCount > 0 && (
            <div className="flex items-center gap-1 mr-2">
              <button
                onClick={() => navigateError('prev')}
                className="w-7 h-7 grid place-items-center rounded-md border border-line hover:bg-surface-2 transition-colors text-muted"
                title="Previous error"
              >
                <ArrowUp size={13} />
              </button>
              <button
                onClick={() => navigateError('next')}
                className="w-7 h-7 grid place-items-center rounded-md border border-line hover:bg-surface-2 transition-colors text-muted"
                title="Next error"
              >
                <ArrowDown size={13} />
              </button>
              <span className="text-[10px] text-muted ml-1">errors</span>
            </div>
          )}

          {/* Keyboard hints */}
          <div className="hidden lg:flex items-center gap-3 mr-2 text-[10px] text-muted">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded text-[9px] font-bold border bg-surface-2 border-line">Enter</kbd> save
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded text-[9px] font-bold border bg-surface-2 border-line">Tab</kbd> next
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded text-[9px] font-bold border bg-surface-2 border-line">Esc</kbd> cancel
            </span>
          </div>

          <button onClick={undo} disabled={!hasChanges} className="btn btn-secondary btn-sm disabled:opacity-30">
            <Undo2 size={14} /> Undo
          </button>
          <button onClick={addRow} className="btn btn-secondary btn-sm">
            <Plus size={14} /> Row
          </button>
          {selectedRows.size > 0 && (
            <button onClick={deleteSelectedRows} className="btn btn-danger btn-sm">
              <Trash2 size={14} /> {selectedRows.size}
            </button>
          )}
          <div className="h-6 w-px bg-line mx-1" />
          <button onClick={onClose} className="btn btn-secondary btn-sm">Discard</button>
          <button onClick={handleApply} className="btn btn-primary btn-sm">
            <Save size={14} /> Apply Changes
          </button>
        </div>
      </div>

      {/* ── Context Bar — shows fix suggestion when clicking an error cell ── */}
      {activeCellError && activeCellState === 'error' ? (
        <div className="px-5 py-2.5 flex items-center gap-3 border-b shrink-0" style={{ background: '#FEF2F0', borderColor: '#F5C6C0' }}>
          <div className="w-7 h-7 rounded-md grid place-items-center shrink-0" style={{ background: '#FDECEA', color: 'var(--bad)' }}>
            <AlertCircle size={15} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold" style={{ color: '#7A1F1F' }}>
                Row {activeCell.row + 2}, Column "{activeCellError.column}"
              </span>
              <span style={{ color: '#9C3B3B' }}>—</span>
              <span style={{ color: '#9C3B3B' }}>{activeCellError.issue}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <HelpCircle size={11} style={{ color: '#167A4F' }} />
              <span className="text-xs font-medium" style={{ color: '#167A4F' }}>
                How to fix: {activeCellError.fix}
              </span>
            </div>
          </div>
        </div>
      ) : activeCellState === 'fixed' && activeCell ? (
        <div className="px-5 py-2.5 flex items-center gap-3 border-b shrink-0" style={{ background: '#EDFCF3', borderColor: '#B6E9CE' }}>
          <div className="w-7 h-7 rounded-md grid place-items-center shrink-0" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
            <CheckCircle2 size={15} />
          </div>
          <span className="text-xs font-semibold" style={{ color: '#0E5A37' }}>
            Row {activeCell.row + 2}, Column "{headers[activeCell.col]}" — Fixed! ✓
          </span>
          {errorCellCount > 0 && (
            <button
              onClick={() => navigateError('next')}
              className="ml-auto px-2.5 py-1 rounded text-[10px] font-bold border transition-colors"
              style={{ background: 'white', borderColor: '#B6E9CE', color: '#167A4F' }}
            >
              Go to next error →
            </button>
          )}
        </div>
      ) : hasChanges ? (
        <div className="px-5 py-2 flex items-center gap-2 text-xs border-b border-line shrink-0" style={{ background: 'var(--accent-wash)' }}>
          <AlertCircle size={13} style={{ color: 'var(--accent)' }} />
          <span style={{ color: 'var(--accent)' }} className="font-semibold">You have unsaved changes.</span>
          <span className="text-muted">Click "Apply Changes" to re-validate and return to the preview.</span>
        </div>
      ) : totalOriginalErrors > 0 ? (
        <div className="px-5 py-2 flex items-center gap-2 text-xs border-b border-line shrink-0" style={{ background: '#FEF2F0', borderColor: '#F5C6C0' }}>
          <Edit2 size={13} style={{ color: 'var(--bad)' }} />
          <span style={{ color: '#7A1F1F' }} className="font-semibold">
            Click any red cell to see how to fix it.
          </span>
          <span style={{ color: '#9C3B3B' }}>
            {errorCellCount} error{errorCellCount !== 1 ? 's' : ''} need your attention.
          </span>
        </div>
      ) : null}

      {/* ── All Fixed Banner ── */}
      {allFixed && (
        <div className="px-5 py-3 flex items-center justify-between border-b shrink-0" style={{ background: '#EDFCF3', borderColor: '#B6E9CE' }}>
          <div className="flex items-center gap-2">
            <Zap size={16} style={{ color: 'var(--ok)' }} />
            <span className="text-sm font-bold" style={{ color: '#0E5A37' }}>
              All {totalOriginalErrors} error{totalOriginalErrors !== 1 ? 's' : ''} fixed! 🎉
            </span>
            <span className="text-xs" style={{ color: '#167A4F' }}>
              Click "Apply Changes" to finalize.
            </span>
          </div>
          <button onClick={handleApply} className="btn btn-primary btn-sm">
            <Save size={14} /> Apply Changes
          </button>
        </div>
      )}

      {/* ── Spreadsheet Grid ── */}
      <div className="flex-1 overflow-auto" ref={tableRef}>
        <table className="w-full border-collapse text-sm" style={{ minWidth: `${headers.length * 160 + 100}px` }}>
          <thead className="sticky top-0 z-20">
            <tr style={{ background: 'var(--surface-2)' }}>
              <th className="px-2 py-2.5 text-center w-10 border-b border-r border-line" style={{ background: 'var(--surface-3)' }}>
                <input
                  type="checkbox"
                  checked={selectedRows.size === grid.length && grid.length > 0}
                  onChange={toggleSelectAll}
                  className="w-3.5 h-3.5 accent-[var(--accent)] cursor-pointer"
                />
              </th>
              <th className="px-3 py-2.5 text-center w-14 border-b border-r border-line font-bold text-xs uppercase tracking-wider"
                style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>
                #
              </th>
              {headers.map((h, i) => (
                <th key={i} className="px-3 py-2.5 text-left border-b border-r border-line font-bold text-xs uppercase tracking-wider"
                  style={{ background: 'var(--surface-2)', color: 'var(--muted)', minWidth: '140px' }}>
                  <div className="flex items-center gap-1.5">
                    <span>{h}</span>
                    <span className="text-[9px] font-normal text-muted/50">{String.fromCharCode(65 + (i % 26))}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rIdx) => {
              const isSelected = selectedRows.has(rIdx);
              // Check if this row has any errors
              const rowHasError = row.some((_, cIdx) => getCellState(rIdx, cIdx) === 'error');
              const rowAllFixed = !rowHasError && row.some((_, cIdx) => getCellState(rIdx, cIdx) === 'fixed');

              return (
                <tr key={rIdx} className="transition-colors">
                  {/* Checkbox */}
                  <td className="px-2 py-0 text-center border-b border-r border-line"
                    style={{ background: isSelected ? 'rgba(196,107,44,0.1)' : 'var(--surface-2)' }}>
                    <input type="checkbox" checked={isSelected} onChange={() => toggleRowSelect(rIdx)}
                      className="w-3.5 h-3.5 accent-[var(--accent)] cursor-pointer" />
                  </td>
                  {/* Row number */}
                  <td className="px-3 py-0 text-center border-b border-r border-line font-bold text-xs"
                    style={{
                      color: rowHasError ? 'var(--bad)' : rowAllFixed ? 'var(--ok)' : 'var(--muted)',
                      background: rowHasError ? '#FEF8F7' : rowAllFixed ? '#F5FCF8' : isSelected ? 'rgba(196,107,44,0.08)' : 'var(--surface-2)',
                    }}>
                    <div className="flex items-center justify-center gap-1">
                      {rowHasError && <AlertCircle size={10} />}
                      {rowAllFixed && <CheckCircle2 size={10} />}
                      {rIdx + 2}
                    </div>
                  </td>
                  {/* Data cells */}
                  {row.map((cell, cIdx) => {
                    const isActive = activeCell?.row === rIdx && activeCell?.col === cIdx;
                    const cellState = getCellState(rIdx, cIdx);
                    const isEmpty = !cell || cell.trim() === '';
                    const isFirstError = !firstErrorRef.current && cellState === 'error';

                    return (
                      <td
                        key={cIdx}
                        ref={isFirstError ? (el) => { firstErrorRef.current = el; } : undefined}
                        className="px-0 py-0 border-b border-r border-line relative cursor-text"
                        style={getCellStyle(rIdx, cIdx)}
                        onClick={() => { if (!isActive) startEdit(rIdx, cIdx); }}
                      >
                        {isActive ? (
                          headers[cIdx]?.toLowerCase() === 'category' ? (
                            <select
                              ref={editInputRef}
                              className="w-full h-full px-3 py-2 text-xs font-mono outline-none border-0"
                              style={{ background: 'transparent', color: 'var(--ink)', minHeight: '38px' }}
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={commitEdit}
                              onKeyDown={handleKeyDown}
                            >
                              <option value="">Select Category...</option>
                              {categories.map(c => <option key={c.id || c._id} value={c.name}>{c.name}</option>)}
                            </select>
                          ) : headers[cIdx]?.toLowerCase() === 'brand' ? (
                            <select
                              ref={editInputRef}
                              className="w-full h-full px-3 py-2 text-xs font-mono outline-none border-0"
                              style={{ background: 'transparent', color: 'var(--ink)', minHeight: '38px' }}
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={commitEdit}
                              onKeyDown={handleKeyDown}
                            >
                              <option value="">Select Brand...</option>
                              {brands.map(b => <option key={b.id || b._id} value={b.name}>{b.name}</option>)}
                            </select>
                          ) : (
                            <input
                              ref={editInputRef}
                              type="text"
                              className="w-full h-full px-3 py-2 text-xs font-mono outline-none border-0"
                              style={{
                                background: 'transparent',
                                color: 'var(--ink)',
                                minHeight: '38px',
                              }}
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={commitEdit}
                              onKeyDown={handleKeyDown}
                            />
                          )
                        ) : (
                          <div className="px-3 py-2 text-xs font-mono min-h-[38px] flex items-center gap-1.5">
                            {cellState === 'error' && (
                              <AlertCircle size={12} className="shrink-0" style={{ color: 'var(--bad)' }} />
                            )}
                            {cellState === 'fixed' && (
                              <CheckCircle2 size={12} className="shrink-0" style={{ color: 'var(--ok)' }} />
                            )}
                            {isEmpty ? (
                              <span className="italic" style={{ color: cellState === 'error' ? 'var(--bad)' : 'var(--muted)', opacity: cellState === 'error' ? 0.7 : 0.4 }}>
                                {cellState === 'error' ? 'required' : 'empty'}
                              </span>
                            ) : (
                              <span className="truncate block max-w-[300px]" style={{
                                color: cellState === 'error' ? 'var(--bad)' : cellState === 'fixed' ? 'var(--ok)' : 'var(--ink)',
                                fontWeight: cellState !== 'normal' ? 600 : 400,
                              }}>
                                {cell}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {grid.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Table2 size={40} className="text-muted/30 mb-3" />
            <p className="text-sm font-semibold text-muted">No data rows</p>
            <p className="text-xs text-muted/60 mt-1">Click "Add Row" to add data.</p>
          </div>
        )}
      </div>

      {/* ── Bottom Bar ── */}
      <div className="flex items-center justify-between px-5 h-10 shrink-0 border-t border-line text-[11px] text-muted" style={{ background: 'var(--surface-2)' }}>
        <div className="flex items-center gap-4">
          <span>{grid.length} row{grid.length !== 1 ? 's' : ''} × {headers.length} col{headers.length !== 1 ? 's' : ''}</span>
          {selectedRows.size > 0 && (
            <span style={{ color: 'var(--accent)' }} className="font-semibold">{selectedRows.size} selected</span>
          )}
          {activeCell && (
            <span className="font-mono" style={{ color: 'var(--accent)' }}>
              {String.fromCharCode(65 + (activeCell.col % 26))}{activeCell.row + 2}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Keyboard size={12} />
          <span>Click any cell to edit • Red cells have errors • Green cells are fixed</span>
        </div>
      </div>
    </div>
  );
}
