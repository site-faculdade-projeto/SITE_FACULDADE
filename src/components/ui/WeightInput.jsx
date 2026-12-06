import React, { useState, useEffect } from 'react';

const WeightInput = ({ value, onChange, className, placeholder, disabled }) => {
  const [displayValue, setDisplayValue] = useState('');

  // Formats a number to Brazilian weight string (3 decimals)
  const formatWeight = (val) => {
    if (val === '' || val === undefined || val === null) return '';
    const num = Number(val);
    if (isNaN(num)) return val;
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
  };

  useEffect(() => {
    // When external value changes, update display value
    setDisplayValue(formatWeight(value));
  }, [value]);

  const handleChange = (e) => {
    let inputValue = e.target.value;
    
    // Remove non-digits
    const digits = inputValue.replace(/\D/g, '');
    
    // Convert to number (divide by 1000 for 3 decimals: 0,001)
    // If digits is empty, value is 0
    const realValue = digits ? parseFloat(digits) / 1000 : 0;
    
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
      placeholder={placeholder || "0,000"}
      disabled={disabled}
    />
  );
};

export default WeightInput;
