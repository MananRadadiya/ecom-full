'use client';

import Select from 'react-select';
import { useId, useState, useEffect } from 'react';

export default function CustomSelect({ options, name, defaultValue, onChange, placeholder = "Select...", className = '', id, isSearchable = false, autoSubmit = false, borderRadius = '10px' }) {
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
      boxShadow: state.isFocused ? '0 0 0 1px var(--ink)' : 'none',
      borderRadius: borderRadius,
      backgroundColor: 'var(--paper)',
      cursor: 'pointer',
      transition: 'border-color 160ms ease, box-shadow 160ms ease',
      '&:hover': {
        borderColor: state.isFocused ? 'var(--ink)' : 'var(--line-strong)'
      }
    }),
    valueContainer: (base) => ({
      ...base,
      padding: '0 12px',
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
      fontWeight: '500',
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
    dropdownIndicator: (base, state) => ({
      ...base,
      padding: '6px 8px',
      color: state.isFocused ? 'var(--ink)' : 'var(--muted)',
      transition: 'transform 200ms ease, color 200ms ease',
      transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : 'none',
      '&:hover': {
        color: 'var(--ink)'
      }
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--paper)',
      border: '1px solid var(--line)',
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.08), 0 4px 10px rgba(0, 0, 0, 0.04)',
      zIndex: 50,
      borderRadius: '12px',
      marginTop: '6px',
      overflow: 'hidden',
      padding: '4px'
    }),
    menuList: (base) => ({
      ...base,
      padding: '2px',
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
      fontWeight: state.isSelected ? '600' : '400',
      cursor: 'pointer',
      padding: '8px 12px',
      borderRadius: '8px',
      transition: 'background-color 150ms ease',
      '&:active': {
        backgroundColor: 'var(--surface-3)'
      }
    }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  };

  const handleDismissKeyboard = () => {
    if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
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
      blurInputOnSelect={true}
      closeMenuOnSelect={true}
      onMenuClose={handleDismissKeyboard}
      onChange={(option, actionMeta) => {
        handleDismissKeyboard();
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
