import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Upload, X, AlertCircle, CheckCircle2, Download, FileText, ArrowRight, HelpCircle, Edit2, Save, FileSpreadsheet, RotateCcw, ChevronUp, ChevronDown, Hash, Zap, Table2 } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import ImportPreviewEditor from './ImportPreviewEditor';

// ── Column display-name → CSV-header-name mapping ──
// The CSV headers are lowercase ('sku', 'name', 'price', 'stock' …)
// but the validation errors use human-readable names ('SKU', 'Name', …).
// This map lets us translate back to the real CSV column name.
const DISPLAY_TO_HEADER = {
  // Map from human-readable error column names → actual CSV header names
  'SKU': 'sku',
  'Name': 'name',
  'Price': 'price',
  'Stock': 'stock',
  'MRP': 'mrp',
  'Category': 'category',
  'Brand': 'brand',
  'GST': 'gst',
  'Barcode': 'barcode',
};

const STEPS = [
  { key: 'upload', label: 'Upload', icon: Upload },
  { key: 'review', label: 'Review', icon: FileSpreadsheet },
  { key: 'confirm', label: 'Confirm', icon: CheckCircle2 },
];

// ── Required CSV headers (dynamic based on type) ──

export default function ImportPreviewModal({ isOpen, onClose, type, onConfirm, categories = [], brands = [] }) {
  const requiredHeaders = type === 'stock' 
    ? ['sku', 'stock'] 
    : ['sku', 'name', 'price', 'mrp', 'stock', 'category', 'brand', 'gst', 'barcode'];

  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [errors, setErrors] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Inline editing state
  const [editingCell, setEditingCell] = useState(null); // { rIdx, colName, value }
  const [isModified, setIsModified] = useState(false);

  // Fixed rows — rows that had errors but were corrected via inline editing
  const [fixedRows, setFixedRows] = useState([]); // [{ rowNum, data (raw cols), headers }]

  // Global editor overlay
  const [showEditor, setShowEditor] = useState(false);

  // Header validation error — shown when CSV is missing required columns
  const [headerError, setHeaderError] = useState(null); // { missing: ['price', 'category', ...] }

  // Row length error - shown when rows don't have exactly 9 values
  const [rowLengthError, setRowLengthError] = useState(null); // { badRows: [{ row, found, expected }] }

  const fileInputRef = useRef(null);
  const editInputRef = useRef(null);
  const prevEditingKeyRef = useRef(null);
  const errorTableRef = useRef(null);

  // Auto-focus the edit input ONLY when entering a new cell (not on every keystroke)
  useEffect(() => {
    if (!editingCell) {
      prevEditingKeyRef.current = null;
      return;
    }
    const key = `${editingCell.rIdx}-${editingCell.colName}`;
    if (key !== prevEditingKeyRef.current) {
      prevEditingKeyRef.current = key;
      // Small delay to ensure DOM is ready
      requestAnimationFrame(() => {
        if (editInputRef.current) {
          editInputRef.current.focus();
          editInputRef.current.select();
        }
      });
    }
  }, [editingCell]);

  if (!isOpen) return null;

  // ── Step logic ──
  const currentStep = !file ? 'upload' : errors > 0 ? 'review' : 'confirm';

  const reset = () => {
    setFile(null);
    setParsedRows([]);
    setHeaders([]);
    setErrors(0);
    setIsLoading(false);
    setEditingCell(null);
    setIsModified(false);
    setFixedRows([]);
    setShowEditor(false);
    setHeaderError(null);
    setRowLengthError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDownloadSample = () => {
    let content = '';
    let filename = '';
    if (type === 'import') {
      content = 'sku,name,price,mrp,stock,category,brand,gst,barcode\nSKU-001,Premium Quality Quinoa 1kg,450,500,50,Groceries,OrganicLife,5,8901234567890';
      filename = 'sample_products_import.csv';
    } else {
      content = 'sku,name,price,mrp,stock,category,brand,gst,barcode\nSKU-001,,,,,100,,,,';
      filename = 'sample_stock_update.csv';
    }
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadFixed = () => {
    const headerRow = headers.map(h => `"${h}"`).join(',');
    const dataRows = parsedRows.map(r => r._raw.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','));
    const csvString = [headerRow, ...dataRows].join('\n');

    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixed_${file?.name || 'import.csv'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fetchExistingProducts = async () => {
    try {
      const res = await apiClient.get('/products/admin/all', { limit: 10000 });
      return res.data || [];
    } catch (e) {
      return [];
    }
  };

  // ── Core parsing logic ──
  // STRICT approach: ALL 9 required headers must be present.
  // If any are missing → return { error: 'missing_headers', missing: [...] }
  // If all present → use header-name-based mapping (column order doesn't matter).
  // Each data row MUST have same number of values as headers (9). Rows with
  // fewer values are padded with empty; rows with more are truncated.
  const doParse = async (selectedFile) => {
    const text = await selectedFile.text();
    const rows = text.split('\n').map(r => r.trim()).filter(Boolean);
    if (rows.length < 2) return null;

    // Parse the CSV header row
    const csvHeaders = rows[0].split(',').map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));

    // ── STEP 1: Validate ALL required headers are present ──
    const missing = requiredHeaders.filter(rh => !csvHeaders.includes(rh));
    if (missing.length > 0) {
      return { error: 'missing_headers', missing };
    }

    // ── STEP 2: Build header-name-based column map ──
    // Maps each REQUIRED column to its position in the CSV header.
    // This means column ORDER in the CSV doesn't matter — we read by name.
    const colMap = {};
    requiredHeaders.forEach(h => {
      colMap[h] = csvHeaders.indexOf(h);
    });

    const CANON_COUNT = requiredHeaders.length;

    // ── STEP 2.5: Validate EVERY data row has exactly 9 values ──
    // If any row has wrong count, block entirely — user must fix structure locally.
    const badRows = [];
    for (let i = 1; i < rows.length; i++) {
      const valCount = rows[i].split(',').length;
      if (valCount !== CANON_COUNT) {
        badRows.push({ row: i + 1, found: valCount, expected: CANON_COUNT });
      }
    }
    if (badRows.length > 0) {
      return { error: 'row_column_mismatch', badRows };
    }

    let errorCount = 0;
    const parsedData = [];

    let existingProductsMap = new Map();
    if (type === 'stock') {
      const products = await fetchExistingProducts();
      products.forEach(p => {
        if (p.sku) existingProductsMap.set(p.sku, p);
      });
    }

    for (let i = 1; i < rows.length; i++) {
      const rawCols = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      const rowErrors = [];

      // Map data to canonical order using header names
      const cols = requiredHeaders.map(h => {
        const idx = colMap[h];
        return idx !== -1 && idx < rawCols.length ? (rawCols[idx] || '') : '';
      });

      // Canonical indices
      const sku = cols[0];

      let rowData = {
        _raw: cols,
        sku: sku,
        errors: rowErrors,
      };

      if (!sku) rowErrors.push({ column: 'SKU', issue: 'Missing SKU', value: '(empty)', fix: 'Add a unique product identifier (e.g., SKU-123)' });

      if (type === 'import') {
        const name = cols[1];
        const price = cols[2];
        const stock = cols[4];
        const category = cols[5];
        const brand = cols[6];

        if (!name) rowErrors.push({ column: 'Name', issue: 'Missing Product Name', value: '(empty)', fix: 'Provide a name for the product' });
        if (price === '' || isNaN(Number(price))) rowErrors.push({ column: 'Price', issue: 'Price is not a valid number', value: price || '(empty)', fix: 'Use a numeric value without currency symbols (e.g., 150)' });
        if (stock === '' || isNaN(Number(stock))) rowErrors.push({ column: 'Stock', issue: 'Stock is not a valid number', value: stock || '(empty)', fix: 'Use a numeric value (e.g., 50 or 0)' });
        
        if (!category) {
          rowErrors.push({ column: 'Category', issue: 'Missing Category', value: '(empty)', fix: 'Provide a valid category' });
        } else if (!categories.some(c => c.name.toLowerCase() === category.trim().toLowerCase())) {
          rowErrors.push({ column: 'Category', issue: 'Category not found', value: category, fix: 'Select a valid category from the dropdown' });
        }

        if (brand && !brands.some(b => b.name.toLowerCase() === brand.trim().toLowerCase())) {
          rowErrors.push({ column: 'Brand', issue: 'Brand not found', value: brand, fix: 'Select a valid brand from the dropdown' });
        }

      } else if (type === 'stock') {
        const stock = cols[1];
        if (stock === '' || isNaN(Number(stock))) {
          rowErrors.push({ column: 'Stock', issue: 'Stock is not a valid number', value: stock || '(empty)', fix: 'Use a numeric value (e.g., 50 or 0)' });
        }
        if (sku) {
          const existingProd = existingProductsMap.get(sku);
          if (!existingProd) {
            rowErrors.push({ column: 'SKU', issue: 'SKU not found in catalog', value: sku, fix: 'Check for typos or add the product first via Import' });
          } else {
            rowData.name = existingProd.name;
            rowData.currentStock = existingProd.stock;
            rowData.newStock = Number(stock);
            rowData.delta = rowData.newStock - rowData.currentStock;
          }
        }
      }

      if (rowErrors.length > 0) errorCount++;
      parsedData.push(rowData);
    }

    // Always return requiredHeaders as the canonical header list
    return { csvHeaders: [...requiredHeaders], parsedData, errorCount };
  };

  // ── Initial file upload — parse and set state ──
  const parseCSV = async (selectedFile) => {
    setIsLoading(true);
    setHeaderError(null);
    setRowLengthError(null);
    try {
      const result = await doParse(selectedFile);
      if (!result) {
        toast.error('File must contain a header row and at least one data row.');
        return;
      }
      // ── Missing headers → block upload, show error with missing column names ──
      if (result.error === 'missing_headers') {
        setHeaderError({ missing: result.missing });
        return;
      }
      // ── Row length mismatch → block upload, show error ──
      if (result.error === 'row_column_mismatch') {
        setRowLengthError({ badRows: result.badRows });
        return;
      }
      setHeaders(result.csvHeaders);
      setParsedRows(result.parsedData);
      setErrors(result.errorCount);
      setFile(selectedFile);
    } catch (e) {
      toast.error('Failed to parse CSV file.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Rebuild CSV after inline edit, compare before/after to find fixed rows ──
  const rebuildAndParseCSV = async (updatedRows) => {
    try {
      // Snapshot: which row indices currently have errors?
      const previouslyErroredIndices = new Set();
      parsedRows.forEach((r, idx) => {
        if (r.errors.length > 0) previouslyErroredIndices.add(idx);
      });

      // Rebuild CSV string
      const headerRow = headers.map(h => `"${h}"`).join(',');
      const dataRows = updatedRows.map(r => r._raw.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','));
      const csvString = [headerRow, ...dataRows].join('\n');

      const newFile = new File([csvString], file.name || 'fixed_data.csv', { type: 'text/csv' });

      // Re-parse
      const result = await doParse(newFile);
      if (!result || result.error) {
        toast.error('Failed to re-validate data.');
        return;
      }

      // Find rows that went from errored → clean
      const newlyFixed = [];
      result.parsedData.forEach((r, idx) => {
        if (r.errors.length === 0 && previouslyErroredIndices.has(idx)) {
          newlyFixed.push({
            rowNum: idx + 2,      // CSV row number (1-indexed header + 1-indexed data)
            data: [...r._raw],    // Snapshot of corrected raw values
          });
        }
      });

      // Append newly fixed rows (avoid duplicates by rowNum)
      if (newlyFixed.length > 0) {
        setFixedRows(prev => {
          const existingNums = new Set(prev.map(f => f.rowNum));
          const uniqueNew = newlyFixed.filter(f => !existingNums.has(f.rowNum));
          // If a row was already in fixedRows but got re-edited, update its data
          const updated = prev.map(f => {
            const match = newlyFixed.find(n => n.rowNum === f.rowNum);
            return match ? { ...f, data: match.data } : f;
          });
          return [...updated, ...uniqueNew];
        });
      }

      // Apply to state
      setHeaders(result.csvHeaders);
      setParsedRows(result.parsedData);
      setErrors(result.errorCount);
      setFile(newFile);
      setIsModified(true);
    } catch (e) {
      toast.error('Failed to rebuild CSV file.');
    }
  };

  // ── FIX: Resolve display column name → actual CSV header name ──
  const resolveColumnIndex = (displayColName) => {
    // First try direct lowercase match (in case it already matches)
    const directIdx = headers.indexOf(displayColName.toLowerCase());
    if (directIdx !== -1) return directIdx;

    // Use the display-name → header-name map
    const headerName = DISPLAY_TO_HEADER[displayColName];
    if (headerName) {
      const mappedIdx = headers.indexOf(headerName);
      if (mappedIdx !== -1) return mappedIdx;
    }

    // Fallback: case-insensitive search across all headers
    const lowerName = displayColName.toLowerCase();
    return headers.findIndex(h => h.toLowerCase() === lowerName);
  };

  const handleSaveFix = (rIdx, colName) => {
    if (!editingCell) return;

    const colIdx = resolveColumnIndex(colName);
    if (colIdx === -1) {
      toast.error(`Column "${colName}" not found in CSV headers`);
      return;
    }

    // Update raw data
    const updatedRows = [...parsedRows];
    const rowToUpdate = { ...updatedRows[rIdx] };
    const rawCopy = [...rowToUpdate._raw];

    rawCopy[colIdx] = editingCell.value;
    rowToUpdate._raw = rawCopy;
    updatedRows[rIdx] = rowToUpdate;

    setEditingCell(null);
    toast.success('Value updated — re-validating…', { duration: 1500 });
    rebuildAndParseCSV(updatedRows);
  };

  // ── Global editor: user edited raw grid, rebuild CSV + re-validate ──
  const handleEditorSave = async (updatedGrid) => {
    try {
      // Snapshot errored row indices before re-parse
      const previouslyErroredIndices = new Set();
      parsedRows.forEach((r, idx) => {
        if (r.errors.length > 0) previouslyErroredIndices.add(idx);
      });

      // Build CSV from raw grid
      const headerRow = headers.map(h => `"${h}"`).join(',');
      const dataRows = updatedGrid.map(row => row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','));
      const csvString = [headerRow, ...dataRows].join('\n');

      const newFile = new File([csvString], file?.name || 'edited_data.csv', { type: 'text/csv' });

      const result = await doParse(newFile);
      if (!result || result.error) {
        toast.error('Failed to validate edited data.');
        return;
      }

      // Find newly fixed rows
      const newlyFixed = [];
      result.parsedData.forEach((r, idx) => {
        if (r.errors.length === 0 && previouslyErroredIndices.has(idx)) {
          newlyFixed.push({ rowNum: idx + 2, data: [...r._raw] });
        }
      });

      if (newlyFixed.length > 0) {
        setFixedRows(prev => {
          const existingNums = new Set(prev.map(f => f.rowNum));
          const uniqueNew = newlyFixed.filter(f => !existingNums.has(f.rowNum));
          const updated = prev.map(f => {
            const match = newlyFixed.find(n => n.rowNum === f.rowNum);
            return match ? { ...f, data: match.data } : f;
          });
          return [...updated, ...uniqueNew];
        });
      }

      setHeaders(result.csvHeaders);
      setParsedRows(result.parsedData);
      setErrors(result.errorCount);
      setFile(newFile);
      setIsModified(true);
      setShowEditor(false);

      const fixCount = newlyFixed.length;
      if (result.errorCount === 0) {
        toast.success('All data is valid! Ready to upload.', { duration: 2000 });
      } else {
        toast.success(`Changes applied. ${fixCount > 0 ? `${fixCount} row(s) fixed. ` : ''}${result.errorCount} error(s) remain.`, { duration: 2500 });
      }
    } catch (e) {
      toast.error('Failed to apply changes.');
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast.error('Please upload a valid .csv file.');
        return;
      }
      parseCSV(selectedFile);
    }
  };

  const handleConfirm = () => {
    if (errors > 0) {
      toast.error('Please fix all errors before uploading.');
      return;
    }
    onConfirm(file, type);
    handleClose();
  };

  // ── Helper: format file size ──
  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // ── Stats ──
  const validRows = parsedRows.filter(r => r.errors.length === 0).length;
  const errorRows = parsedRows.filter(r => r.errors.length > 0).length;
  const totalErrors = parsedRows.reduce((acc, r) => acc + r.errors.length, 0);
  const fixedCount = fixedRows.length;

  // ── Build errorMap for the editor: Map<"rowIdx-colIdx", { issue, fix, column }> ──
  const buildErrorMap = () => {
    const map = new Map();
    parsedRows.forEach((row, rIdx) => {
      row.errors.forEach(err => {
        const colIdx = resolveColumnIndex(err.column);
        if (colIdx !== -1) {
          map.set(`${rIdx}-${colIdx}`, { issue: err.issue, fix: err.fix, column: err.column });
        }
      });
    });
    return map;
  };

  // ── Build validators for real-time cell validation in the editor ──
  const buildValidators = () => {
    const v = {};
    const skuIdx = headers.indexOf('sku');
    const nameIdx = headers.indexOf('name');
    const priceIdx = headers.indexOf('price');
    const stockIdx = headers.indexOf('stock');

    const catIdx = headers.indexOf('category');
    const brandIdx = headers.indexOf('brand');

    if (skuIdx !== -1) v[skuIdx] = (val) => !!val?.trim();
    if (type === 'import') {
      if (nameIdx !== -1) v[nameIdx] = (val) => !!val?.trim();
      if (priceIdx !== -1) v[priceIdx] = (val) => val !== '' && !isNaN(Number(val));
      if (stockIdx !== -1) v[stockIdx] = (val) => val !== '' && !isNaN(Number(val));
      if (catIdx !== -1) v[catIdx] = (val) => !!val?.trim() && categories.some(c => c.name.toLowerCase() === val.trim().toLowerCase());
      if (brandIdx !== -1) v[brandIdx] = (val) => !val?.trim() || brands.some(b => b.name.toLowerCase() === val.trim().toLowerCase());
    } else {
      if (stockIdx !== -1) v[stockIdx] = (val) => val !== '' && !isNaN(Number(val));
    }
    return v;
  };

  const modalContent = createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto" onClick={handleClose}>
      <div className="fixed inset-0 bg-[#241B16]/60 backdrop-blur-sm pointer-events-none" style={{ animation: 'fadeIn 0.2s ease both' }} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-paper rounded-xl w-full max-w-5xl relative border border-line animate-scale-in"
          style={{ boxShadow: '0 25px 60px -12px rgba(36,27,22,0.25), 0 0 0 1px rgba(36,27,22,0.05)' }}
        >

          {/* ── Header ── */}
          <div className="flex justify-between items-center px-6 py-5 border-b border-line">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
                {type === 'stock' ? <Hash size={20} /> : <FileSpreadsheet size={20} />}
              </div>
              <div>
                <h2 className="text-lg font-bold text-ink tracking-tight">
                  {type === 'stock' ? 'Bulk Stock Update' : 'Bulk Product Import'}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {currentStep === 'upload' && 'Upload a CSV file to get started.'}
                  {currentStep === 'review' && `Fix ${errors} error${errors !== 1 ? 's' : ''} before proceeding.`}
                  {currentStep === 'confirm' && 'Your data looks great — ready to process.'}
                </p>
              </div>
            </div>
            <button onClick={handleClose} className="w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink">
              <X size={18} />
            </button>
          </div>

          {/* ── Stepper ── */}
          <div className="px-6 py-3 border-b border-line bg-surface-2/50">
            <div className="flex items-center justify-between max-w-md mx-auto">
              {STEPS.map((step, i) => {
                const stepIndex = STEPS.findIndex(s => s.key === currentStep);
                const thisIndex = i;
                const isActive = step.key === currentStep;
                const isCompleted = thisIndex < stepIndex;
                const Icon = step.icon;

                return (
                  <div key={step.key} className="flex items-center gap-2 flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-full grid place-items-center text-xs font-bold transition-all duration-300"
                        style={{
                          background: isCompleted ? 'var(--ok)' : isActive ? 'var(--accent)' : 'var(--surface-3)',
                          color: isCompleted || isActive ? 'var(--paper)' : 'var(--muted)',
                          boxShadow: isActive ? '0 0 0 3px rgba(196,107,44,0.2)' : 'none',
                        }}
                      >
                        {isCompleted ? <CheckCircle2 size={14} /> : <Icon size={14} />}
                      </div>
                      <span className={`text-xs font-semibold transition-colors duration-200 ${isActive ? 'text-ink' : isCompleted ? 'text-ok' : 'text-muted'}`}>
                        {step.label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className="flex-1 h-px mx-2" style={{ background: isCompleted ? 'var(--ok)' : 'var(--line)' }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Content ── */}
          <div className="p-6" style={{ background: 'var(--surface-2)' }}>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-2 border-line animate-spin" style={{ borderTopColor: 'var(--accent)' }} />
                </div>
                <p className="text-muted font-medium mt-4 text-sm">Analyzing CSV data…</p>
                <p className="text-xs text-muted/60 mt-1">Validating rows and checking for errors</p>
              </div>
            ) : !file ? (
              /* ─────── UPLOAD STEP ─────── */
              <div className="max-w-xl mx-auto space-y-5">
                {!headerError && !rowLengthError && (<>
                <div
                  className={`border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 cursor-pointer
                  ${isDragging
                      ? 'border-accent bg-accent-wash scale-[1.01]'
                      : 'border-line hover:border-accent/50 bg-paper'
                    }
                `}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const droppedFile = e.dataTransfer.files?.[0];
                    if (droppedFile) {
                      if (!droppedFile.name.endsWith('.csv')) {
                        toast.error('Please drop a .csv file');
                      } else {
                        parseCSV(droppedFile);
                      }
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-14 h-14 rounded-xl grid place-items-center mx-auto mb-4 transition-all duration-200"
                    style={{ background: isDragging ? 'var(--accent)' : 'var(--surface-2)', color: isDragging ? 'var(--paper)' : 'var(--accent)' }}
                  >
                    <Upload size={26} />
                  </div>
                  <h3 className="text-base font-bold text-ink mb-1">Drop your CSV file here</h3>
                  <p className="text-sm text-muted mb-5">or click to browse from your computer</p>
                  <button className="btn btn-primary btn-sm mx-auto">
                    Choose File
                  </button>
                  <p className="text-[11px] text-muted/50 mt-3">Maximum file size: 5MB • Supported format: .csv</p>
                  <input type="file" ref={fileInputRef} accept=".csv" className="hidden" onChange={handleFileChange} />
                </div>

                {/* Format Guide */}
                <div className="rounded-xl p-5 border" style={{ background: 'var(--paper)', borderColor: 'var(--line)' }}>
                  <div className="flex gap-3">
                    <div className="shrink-0 mt-0.5" style={{ color: 'var(--accent)' }}><FileText size={20} /></div>
                    <div>
                      <h4 className="text-sm font-bold text-ink mb-1">Need the correct format?</h4>
                      <p className="text-xs text-muted mb-3 leading-relaxed">
                        Download our sample CSV template to ensure your data is formatted correctly before uploading.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={handleDownloadSample} className="text-xs font-semibold bg-surface-2 border border-line px-3 py-1.5 rounded-lg hover:border-ink transition-colors flex items-center gap-1.5 text-ink">
                          <Download size={14} /> Download Sample Template
                        </button>
                      </div>

                      {/* Column guide preview */}
                      <div className="mt-4 pt-3 border-t border-line">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">Required columns</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(type === 'import'
                            ? ['sku*', 'name*', 'price*', 'stock*', 'mrp', 'category', 'brand', 'gst', 'barcode']
                            : ['sku*', 'stock*']
                          ).map(col => (
                            <span key={col} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold"
                              style={{
                                background: col.includes('*') ? 'var(--accent-wash)' : 'var(--surface-2)',
                                color: col.includes('*') ? 'var(--accent)' : 'var(--muted)',
                              }}>
                              {col}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                </>)}

                {/* ── Header Error — Missing Columns ── */}
                {headerError && (
                  <div className="rounded-xl border-2 overflow-hidden" style={{ borderColor: 'var(--bad)' }}>
                    <div className="flex items-center gap-2 px-4 py-3" style={{ background: '#FDECEA' }}>
                      <AlertCircle size={18} style={{ color: 'var(--bad)' }} />
                      <h4 className="text-sm font-bold" style={{ color: 'var(--bad)' }}>
                        Missing Required Columns
                      </h4>
                    </div>
                    <div className="p-4 space-y-3" style={{ background: 'var(--paper)' }}>
                      <p className="text-sm text-ink-2">
                        Your CSV file is missing <strong>{headerError.missing.length}</strong> required column{headerError.missing.length > 1 ? 's' : ''}. 
                        Please add {headerError.missing.length > 1 ? 'them' : 'it'} to your CSV header row using a local spreadsheet editor (Excel, Google Sheets, etc.) and re-upload.
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {headerError.missing.map(col => (
                          <span key={col} className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-bold" style={{ background: '#FDECEA', color: 'var(--bad)' }}>
                            {col}
                          </span>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-line">
                        <p className="text-[11px] text-muted mb-2">Your CSV header row must contain all {requiredHeaders.length} columns:</p>
                        <div className="flex flex-wrap gap-1">
                          {requiredHeaders.map(h => {
                            const isMissing = headerError.missing.includes(h);
                            return (
                              <span key={h} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                                style={{
                                  background: isMissing ? '#FDECEA' : '#E9F8F1',
                                  color: isMissing ? 'var(--bad)' : 'var(--ok)',
                                }}>
                                {isMissing ? '✗' : '✓'} {h}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        onClick={() => { setHeaderError(null); fileInputRef.current?.click(); }}
                        className="btn btn-primary btn-sm mt-1"
                      >
                        <Upload size={14} /> Re-upload Fixed CSV
                      </button>
                    </div>
                  </div>
                )}

                {/* ── Row Length Error — Structural Mismatch ── */}
                {rowLengthError && (
                  <div className="rounded-xl border-2 overflow-hidden" style={{ borderColor: 'var(--bad)' }}>
                    <div className="flex items-center gap-2 px-4 py-3" style={{ background: '#FDECEA' }}>
                      <Table2 size={18} style={{ color: 'var(--bad)' }} />
                      <h4 className="text-sm font-bold" style={{ color: 'var(--bad)' }}>
                        Invalid Row Structure
                      </h4>
                    </div>
                    <div className="p-4 space-y-4" style={{ background: 'var(--paper)' }}>
                      <p className="text-sm text-ink-2 leading-relaxed">
                        CSV is strict about formatting. Since there are <strong>9 columns</strong>, every data row MUST have exactly <strong>9 values</strong> separated by commas. 
                        If a field is empty, you still need the comma.
                      </p>
                      
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-muted uppercase tracking-wider">Example Fix:</p>
                        <div className="bg-surface-2 p-3 rounded-lg border border-line text-xs font-mono">
                          <div className="text-bad line-through opacity-70 mb-1">SKU-01,Product A,200,BrandX</div>
                          <div className="text-ok font-semibold">SKU-01,Product A,200,,,,,BrandX,,</div>
                          <div className="text-[10px] text-muted mt-2 font-sans italic">Notice the commas (,,) keeping empty fields in position.</div>
                        </div>
                      </div>

                      <div className="pt-2">
                        <p className="text-xs font-bold text-ink mb-2">Rows that need fixing:</p>
                        <div className="max-h-32 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                          {rowLengthError.badRows.map((br, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs py-1.5 px-2 bg-surface-2 rounded border border-line">
                              <span className="font-mono font-semibold">Row {br.row}</span>
                              <span className="text-muted">Has {br.found} values (needs {br.expected})</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={() => { setRowLengthError(null); fileInputRef.current?.click(); }}
                        className="btn btn-primary btn-sm mt-2 w-full justify-center"
                      >
                        <Upload size={14} /> Re-upload Fixed CSV
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ─────── REVIEW / CONFIRM STEP ─────── */
              <div className="space-y-5">
                {/* File Info + Stats Bar */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* File chip */}
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-paper border border-line">
                    <FileSpreadsheet size={16} style={{ color: 'var(--accent)' }} />
                    <div className="text-xs">
                      <span className="font-semibold text-ink">{file.name}</span>
                      {file.size > 0 && <span className="text-muted ml-1.5">({formatSize(file.size)})</span>}
                    </div>
                    <button onClick={reset} className="ml-1 p-1 rounded hover:bg-surface-2 transition-colors text-muted hover:text-ink" title="Upload a different file">
                      <RotateCcw size={12} />
                    </button>
                  </div>

                  {/* Edit Full CSV button */}
                  <button
                    onClick={() => setShowEditor(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors"
                    style={{ background: 'var(--paper)', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                    title="Open full spreadsheet editor"
                  >
                    <Table2 size={14} />
                    Edit Full CSV
                  </button>

                  <div className="flex-1" />

                  {/* Stats pills */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold bg-paper border border-line text-ink">
                      <Hash size={12} className="text-muted" />
                      {parsedRows.length} row{parsedRows.length !== 1 ? 's' : ''}
                    </span>
                    {validRows > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                        <CheckCircle2 size={12} />
                        {validRows} valid
                      </span>
                    )}
                    {errorRows > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold" style={{ background: '#FDECEA', color: 'var(--bad)' }}>
                        <AlertCircle size={12} />
                        {errorRows} with errors ({totalErrors} total)
                      </span>
                    )}
                    {fixedCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                        <CheckCircle2 size={12} />
                        {fixedCount} fixed
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Banner */}
                {errors > 0 ? (
                  <div className="rounded-xl p-5 flex flex-col items-center text-center gap-4 border" style={{ background: '#FEF2F0', borderColor: '#F5C6C0' }}>
                    <div className="w-12 h-12 rounded-xl grid place-items-center" style={{ background: '#FDECEA', color: 'var(--bad)' }}>
                      <AlertCircle size={24} />
                    </div>
                    <div>
                      <h4 className="text-base font-bold" style={{ color: '#7A1F1F' }}>
                        {totalErrors} error{totalErrors !== 1 ? 's' : ''} found in {errorRows} row{errorRows !== 1 ? 's' : ''}
                      </h4>
                      <p className="text-xs mt-1.5 max-w-md mx-auto leading-relaxed" style={{ color: '#9C3B3B' }}>
                        Open the spreadsheet editor to see errors highlighted in red. Click any red cell to see exactly how to fix it — fixed cells will turn green instantly.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowEditor(true)}
                        className="btn btn-primary btn-sm"
                        style={{ background: 'var(--bad)' }}
                      >
                        <Table2 size={15} />
                        Open Editor & Fix Errors
                      </button>
                      <button onClick={reset} className="btn btn-secondary btn-sm">
                        Re-upload
                      </button>
                    </div>
                    {/* Quick error summary */}
                    <div className="flex flex-wrap justify-center gap-2 pt-2 border-t w-full" style={{ borderColor: '#F5C6C0' }}>
                      {parsedRows.map((row, rIdx) => {
                        if (row.errors.length === 0) return null;
                        return row.errors.map((err, eIdx) => (
                          <span key={`${rIdx}-${eIdx}`} className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold" style={{ background: '#FDECEA', color: '#9C3B3B' }}>
                            <AlertCircle size={10} />
                            Row {rIdx + 2}: {err.issue}
                          </span>
                        ));
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl p-4 flex items-start gap-3 border" style={{ background: '#EDFCF3', borderColor: '#B6E9CE' }}>
                    <div className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                      <Zap size={18} />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold" style={{ color: '#0E5A37' }}>
                        {isModified ? 'All errors fixed — data is now valid!' : 'Data looks perfect!'}
                      </h4>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: '#167A4F' }}>
                        Ready to process {parsedRows.length} valid row{parsedRows.length !== 1 ? 's' : ''}. Click <strong>Confirm & Upload</strong> below to proceed.
                      </p>
                    </div>
                    {isModified && (
                      <button onClick={handleDownloadFixed} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white border transition-colors flex items-center gap-1.5 shrink-0 hover:bg-green-50" style={{ borderColor: '#B6E9CE', color: '#167A4F' }}>
                        <Download size={14} /> Download Fixed CSV
                      </button>
                    )}
                  </div>
                )}

                {/* ── Data Table (only shown when no errors) ── */}
                {errors > 0 ? null : (


                  <div className="bg-paper border border-line rounded-xl overflow-hidden">
                    <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
                      <table className="w-full text-sm text-left whitespace-nowrap">
                        <thead className="sticky top-0 z-10 border-b border-line" style={{ background: 'var(--surface-2)' }}>
                          {type === 'stock' ? (
                            <tr>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider w-16 text-center">Row</th>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider">SKU</th>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider min-w-[200px]">Product Name</th>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider">Stock Change</th>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider w-32 border-l border-line/50">Status</th>
                            </tr>
                          ) : (
                            <tr>
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider w-16 text-center">Row</th>
                              {headers.map((h, i) => (
                                <th key={i} className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider">{h}</th>
                              ))}
                              <th className="px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wider w-32 border-l border-line/50" style={{ background: 'var(--surface-3)' }}>Status</th>
                            </tr>
                          )}
                        </thead>
                        <tbody className="divide-y divide-line">
                          {parsedRows.slice(0, 100).map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-surface-2/50 transition-colors" style={{ animation: `riseIn 0.2s ease ${rIdx * 20}ms both` }}>
                              <td className="px-4 py-3 text-muted text-center" style={{ borderRight: '1px solid var(--line)' }}>{rIdx + 2}</td>

                              {type === 'stock' ? (
                                <>
                                  <td className="px-4 py-3 font-medium font-mono text-ink text-xs">{row.sku}</td>
                                  <td className="px-4 py-3 text-muted">
                                    <div className="truncate max-w-[250px]" title={row.name}>{row.name || '-'}</div>
                                  </td>
                                  <td className="px-4 py-3">
                                    {row.currentStock !== undefined ? (
                                      <div className="flex items-center gap-2">
                                        <span className="text-muted w-10 text-right tnum">{row.currentStock}</span>
                                        <ArrowRight size={14} className="text-muted/50" />
                                        <span className="font-bold text-ink w-10 tnum">{row.newStock}</span>
                                        <span className={`text-[11px] ml-1 px-2 py-0.5 rounded-full font-bold min-w-[40px] text-center tnum ${row.delta > 0 ? 'text-ok' : row.delta < 0 ? 'text-bad' : 'text-muted'}`}
                                          style={{ background: row.delta > 0 ? '#E9F8F1' : row.delta < 0 ? '#FDECEA' : 'var(--surface-2)' }}>
                                          {row.delta > 0 ? `+${row.delta}` : row.delta}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-muted/40 italic text-xs">N/A</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 border-l border-line/50">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                                      <CheckCircle2 size={11} /> Ready
                                    </span>
                                  </td>
                                </>
                              ) : (
                                <>
                                  {headers.map((_, cIdx) => (
                                    <td key={cIdx} className="px-4 py-3 text-xs">
                                      {row._raw[cIdx] || <span className="text-muted/40 italic">—</span>}
                                    </td>
                                  ))}
                                  <td className="px-4 py-3 border-l border-line/50" style={{ background: 'var(--surface-2)' }}>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md" style={{ background: '#E9F8F1', color: 'var(--ok)' }}>
                                      <CheckCircle2 size={11} /> Valid
                                    </span>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {parsedRows.length > 100 && (
                        <div className="px-4 py-3 text-center text-xs text-muted border-t border-line" style={{ background: 'var(--surface-2)' }}>
                          Showing first 100 of {parsedRows.length} rows.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="px-6 py-4 border-t border-line bg-paper flex items-center justify-between rounded-b-xl">
            <div className="text-xs text-muted">
              {file && errors > 0 && (
                <span className="flex items-center gap-1.5">
                  <Edit2 size={11} />
                  Click the edit icon to fix values inline
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleClose} className="btn btn-secondary btn-sm">
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={!file || errors > 0}
                className="btn btn-primary btn-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle2 size={15} />
                Confirm & Upload
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>,
    document.body
  );

  // ── Global Editor Overlay (rendered outside the portal to be on top) ──
  const editorPortal = showEditor ? createPortal(
    <ImportPreviewEditor
      isOpen={showEditor}
      headers={headers}
      rows={parsedRows}
      errorMap={buildErrorMap()}
      validators={buildValidators()}
      categories={categories}
      brands={brands}
      onSave={handleEditorSave}
      onClose={() => setShowEditor(false)}
    />,
    document.body
  ) : null;

  return (
    <>
      {modalContent}
      {editorPortal}
    </>
  );
}
