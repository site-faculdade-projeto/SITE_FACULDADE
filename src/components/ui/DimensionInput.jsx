import React, { useState, useEffect } from 'react';

const DimensionInput = ({ value, onChange, className, placeholder, disabled }) => {
  const [displayValue, setDisplayValue] = useState('');

  // Formats a number to Brazilian dimension string (1 decimal)
  const formatDimension = (val) => {
    if (val === '' || val === undefined || val === null) return '';
    const num = Number(val);
    if (isNaN(num)) return val;
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  };

  useEffect(() => {
    // When external value changes, update display value
    setDisplayValue(formatDimension(value));
  }, [value]);

  const handleChange = (e) => {
    let inputValue = e.target.value;
    
    // Remove non-digits
    const digits = inputValue.replace(/\D/g, '');
    
    // Convert to number (divide by 10 for 1 decimal: 0,1)
    // If digits is empty, value is 0
    const realValue = digits ? parseFloat(digits) / 10 : 0;
    
    // Update parent with the numeric value
    onChange(realValue);
  };

  const handleFocus = (e) => {
    e.target.select();
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      className={className}
      placeholder={placeholder || "0,0"}
      disabled={disabled}
    />
  );
};

export default DimensionInput;
