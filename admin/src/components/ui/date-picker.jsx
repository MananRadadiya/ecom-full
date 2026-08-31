import React, { useState } from 'react';
import { DatePickerInput } from '@mantine/dates';
import { Calendar as CalendarIcon } from 'lucide-react';
import dayjs from 'dayjs';
import { cn } from '../../lib/utils';

export function DatePicker({ value, defaultValue, onChange, className, name, required, disabled }) {
  const [internalValue, setInternalValue] = useState(defaultValue ? dayjs(defaultValue).toDate() : null);
  
  const isControlled = value !== undefined;
  const currentValue = isControlled ? (value ? dayjs(value).toDate() : null) : internalValue;

  const handleChange = (date) => {
    const formatted = date ? dayjs(date).format('YYYY-MM-DD') : '';
    
    if (!isControlled) {
      setInternalValue(date);
    }
    
    if (onChange) {
      onChange({ target: { value: formatted, name } });
    }
  };

  return (
    <>
      {name && <input type="hidden" name={name} value={currentValue ? dayjs(currentValue).format('YYYY-MM-DD') : ''} />}
      <DatePickerInput
        placeholder="Pick a date"
        value={currentValue}
        onChange={handleChange}
        required={required}
        disabled={disabled}
        clearable
        valueFormat="MMM D, YYYY"
        leftSection={<CalendarIcon size={16} style={{ color: 'var(--muted)' }} />}
        styles={{
          input: {
            height: '2.75rem', /* 44px (h-11) */
            borderRadius: '0.375rem', /* rounded-md */
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--line)',
            color: 'var(--ink)',
            fontSize: '0.875rem',
            paddingLeft: '2.5rem' /* Space for icon */
          }
        }}
        className={cn("w-full", className)}
      />
    </>
  );
}
