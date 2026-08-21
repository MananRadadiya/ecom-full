'use client';

import Select from 'react-select';
import { useId, useState, useEffect } from 'react';

export default function CustomSelect({ options, name, defaultValue, onChange, placeholder = "Select...", className = '', id, isSearchable = true, autoSubmit = false }) {
  const instanceId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  let defaultOption = null;
  if (defaultValue !== undefined && defaultValue !== null) {
    defaultOption = options.find((o) => o.value == defaultValue) || null;
  }

  const customStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: '40px',
      height: '40px',
      border: state.isFocused ? '1px solid var(--ink)' : '1px solid var(--line)',
      boxShadow: 'none',
      borderRadius: '2px',
      backgroundColor: 'var(--paper)',
      cursor: 'pointer',
      '&:hover': {
        borderColor: state.isFocused ? 'var(--ink)' : 'var(--line-strong)'
      }
    }),
    valueContainer: (base) => ({
      ...base,
      padding: '0 8px',
      height: '40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'visible'
    }),
    singleValue: (base) => ({
      ...base,
      color: 'var(--ink)',
      fontSize: '13px',
      margin: 0,
      textAlign: 'center',
      width: '100%',
      position: 'absolute',
      top: '50%',
      transform: 'translateY(-50%)',
    }),
    input: (base) => ({
      ...base,
      margin: 0,
      padding: 0,
      color: 'var(--ink)',
      position: 'absolute',
    }),
    indicatorSeparator: () => ({
      display: 'none',
    }),
    dropdownIndicator: (base) => ({
      ...base,
      padding: '4px',
      color: 'var(--muted)',
      '&:hover': {
        color: 'var(--ink)'
      }
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--paper)',
      border: '1px solid var(--line)',
      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      zIndex: 50,
      borderRadius: '2px',
      marginTop: '4px'
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? 'var(--surface-2)'
        : state.isFocused
          ? 'var(--surface-3)'
          : 'transparent',
      color: state.isSelected ? 'var(--ink)' : 'var(--ink-2)',
      fontSize: '13px',
      cursor: 'pointer',
      padding: '6px 12px',
      '&:active': {
        backgroundColor: 'var(--surface-3)'
      }
    }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  };

  return (
    <Select
      instanceId={instanceId}
      id={id}
      name={name}
      options={options}
      defaultValue={defaultOption}
      placeholder={placeholder}
      styles={customStyles}
      className={className}
      onChange={(option, actionMeta) => {
        if (onChange) onChange(option, actionMeta);
        if (autoSubmit) {
          setTimeout(() => {
            const input = document.querySelector(`input[name="${name}"]`);
            if (input && input.form) {
              input.form.requestSubmit();
            }
          }, 0);
        }
      }}
      isSearchable={isSearchable}
      menuPortalTarget={document.body}
      menuPosition="fixed"
    />
  );
}
