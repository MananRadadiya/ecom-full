import ReactSelect from 'react-select';

export default function Select({ options, value, onChange, placeholder, className, isClearable = false, ...props }) {
  // Support both array of strings and array of {label, value}
  const formattedOptions = options.map(o => 
    typeof o === 'string' ? { label: o, value: o } : o
  );

  const selectedOption = formattedOptions.find(o => o.value === value) || null;

  const handleChange = (selected) => {
    // Provide a mock event object for compatibility with existing change handlers
    onChange({ target: { value: selected ? selected.value : '' } });
  };

  const customStyles = {
    control: (base, state) => ({
      ...base,
      backgroundColor: 'var(--surface)',
      borderColor: state.isFocused ? 'var(--accent)' : 'var(--line)',
      boxShadow: state.isFocused ? '0 0 0 2px var(--accent-wash)' : 'none',
      borderRadius: '0.75rem', // rounded-xl to match other inputs
      minHeight: '2.625rem', // ~42px
      fontSize: '0.875rem',
      transition: 'all 0.2s',
      cursor: 'pointer',
      '&:hover': {
        borderColor: state.isFocused ? 'var(--accent)' : 'var(--line-strong)',
      }
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--paper)',
      border: '1px solid var(--line)',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
      borderRadius: '0.75rem',
      padding: '4px',
      fontSize: '0.875rem',
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
    option: (base, state) => ({
      ...base,
      borderRadius: '0.5rem',
      backgroundColor: state.isSelected 
        ? 'var(--accent)' 
        : state.isFocused 
          ? 'var(--surface-2)' 
          : 'transparent',
      color: state.isSelected ? '#fff' : 'var(--ink)',
      cursor: 'pointer',
      padding: '8px 12px',
      margin: '2px 0',
      '&:active': {
        backgroundColor: state.isSelected ? 'var(--accent)' : 'var(--surface-3)',
      }
    }),
    singleValue: (base) => ({
      ...base,
      color: 'var(--ink)',
      fontWeight: '500',
    }),
    placeholder: (base) => ({
      ...base,
      color: 'var(--muted)',
    }),
    indicatorSeparator: () => ({
      display: 'none',
    }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? 'var(--ink-2)' : 'var(--muted)',
      '&:hover': { color: 'var(--ink)' }
    })
  };

  return (
    <div className={className}>
      <ReactSelect
        options={formattedOptions}
        value={selectedOption}
        onChange={handleChange}
        styles={customStyles}
        placeholder={placeholder || 'Select...'}
        isClearable={isClearable}
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        menuPosition="fixed"
        {...props}
      />
    </div>
  );
}
