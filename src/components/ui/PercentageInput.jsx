import React, { useState, useEffect } from 'react';

const PercentageInput = ({ value, onChange, className, placeholder, disabled }) => {
  const [displayValue, setDisplayValue] = useState('');

  // Formats a number to Brazilian percentage string (2 decimals)
  const formatPercentage = (val) => {
    if (val === '' || val === undefined || val === null) return '';
    return val.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  useEffect(() => {
    // When external value changes, update display value
    setDisplayValue(formatPercentage(value));
  }, [value]);

  const handleChange = (e) => {
    let inputValue = e.target.value;
    
    // Remove non-digits
    const digits = inputValue.replace(/\D/g, '');
    
    // Convert to number (divide by 100 for 2 decimals: 0,01)
    // If digits is empty, value is 0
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
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      className={className}
      placeholder={placeholder || "0,00"}
      disabled={disabled}
    />
  );
};

export default PercentageInput;
