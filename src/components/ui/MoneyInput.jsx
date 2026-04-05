import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

const MoneyInput = ({ value, onChange, className, placeholder, disabled }) => {
  const [displayValue, setDisplayValue] = useState('');

  // Formats a number to Brazilian currency string
  const formatCurrency = (val) => {
    if (val === '' || val === undefined || val === null) return '';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
    }).format(val);
  };

  useEffect(() => {
    // When external value changes, update display value
    setDisplayValue(formatCurrency(value));
  }, [value]);

  const handleChange = (e) => {
    let inputValue = e.target.value;
    
    // Remove non-digits
    const digits = inputValue.replace(/\D/g, '');
    
    // Convert to number (divide by 100 for cents)
    const realValue = digits ? parseFloat(digits) / 100 : 0;
    
    // Update parent with the numeric value
    onChange(realValue);
  };

  const handleFocus = (e) => {
    e.target.select();
  };

  return (
    <input
      type="text"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      className={cn(
        "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 ring-offset-white transition-all disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500 dark:ring-offset-gray-950",
        className
      )}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
};

export default MoneyInput;
