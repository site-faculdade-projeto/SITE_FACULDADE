import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Type,
  Underline,
  Undo2
} from 'lucide-react';

const TOOLBAR_BUTTON_CLASS = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:border-theme-primary/30 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300';
const TOOLBAR_SELECT_CLASS = 'h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 outline-none transition hover:border-theme-primary/30 focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200';

const FONT_FAMILY_OPTIONS = [
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Calibri', value: 'Calibri, "Segoe UI", sans-serif' },
  { label: 'Cambria', value: 'Cambria, "Times New Roman", serif' },
  { label: 'Segoe UI', value: '"Segoe UI", sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, sans-serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Garamond', value: 'Garamond, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", serif' }
];

const FONT_SIZE_OPTIONS = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48];

const extractLatestCssValue = (html, propertyName) => {
  const matches = Array.from(
    String(html || '').matchAll(new RegExp(`${propertyName}\\s*:\\s*([^;"']+)`, 'gi'))
  );
  if (matches.length === 0) return '';
  return String(matches[matches.length - 1][1] || '').trim();
};

const normalizeColorValue = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/i.test(normalized)) return normalized;
  if (/^#[0-9a-f]{3}$/i.test(normalized)) {
    return `#${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}${normalized[3]}${normalized[3]}`;
  }
  const rgbMatch = normalized.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (!rgbMatch) return '';

  const [, red, green, blue] = rgbMatch;
  return `#${[red, green, blue].map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
};

const RichTextEditor = ({ value, onChange, placeholder = 'Digite o conteúdo...', minHeight = 220 }) => {
  const editorRef = useRef(null);
  const [htmlMode, setHtmlMode] = useState(false);
  const [selectedFontFamily, setSelectedFontFamily] = useState(FONT_FAMILY_OPTIONS[0].value);
  const [selectedFontSize, setSelectedFontSize] = useState('16');
  const [selectedTextColor, setSelectedTextColor] = useState('#111827');

  useEffect(() => {
    if (!editorRef.current || htmlMode) return;
    if (editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, htmlMode]);

  useEffect(() => {
    const detectedColor = normalizeColorValue(extractLatestCssValue(value, 'color'));
    if (detectedColor) {
      setSelectedTextColor(detectedColor);
    }
  }, [value]);

  const emitChange = () => {
    onChange(editorRef.current?.innerHTML || '');
  };

  const focusEditor = () => {
    editorRef.current?.focus();
  };

  const applyCommand = (command, commandValue = null) => {
    focusEditor();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const applyFormatBlock = (tagName) => {
    applyCommand('formatBlock', tagName);
  };

  const handleCreateLink = () => {
    const currentValue = prompt('Informe o link da seleção:', 'https://');
    if (currentValue === null) return;
    const normalized = String(currentValue || '').trim();
    if (!normalized) {
      applyCommand('unlink');
      return;
    }
    applyCommand('createLink', normalized);
  };

  const getSelectionInsideEditor = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return null;

    const range = selection.getRangeAt(0);
    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;
    const editor = editorRef.current;

    if (
      (anchorNode && !editor.contains(anchorNode))
      || (focusNode && !editor.contains(focusNode))
    ) {
      return null;
    }

    return { selection, range, editor };
  };

  const getClosestEditableElement = (node) => {
    let current = node;
    while (current && current !== editorRef.current) {
      if (current.nodeType === Node.ELEMENT_NODE) {
        return current;
      }
      current = current.parentNode;
    }
    return editorRef.current;
  };

  const applyInlineStyle = (styleMap) => {
    focusEditor();
    const selectionContext = getSelectionInsideEditor();
    if (!selectionContext) return;

    const { selection, range } = selectionContext;

    if (range.collapsed) {
      const targetElement = getClosestEditableElement(selection.anchorNode);
      if (targetElement && targetElement.style) {
        Object.entries(styleMap).forEach(([property, propertyValue]) => {
          targetElement.style.setProperty(property, propertyValue);
        });
        emitChange();
      }
      return;
    }

    const fragment = range.extractContents();
    const wrapper = document.createElement('span');
    Object.entries(styleMap).forEach(([property, propertyValue]) => {
      wrapper.style.setProperty(property, propertyValue);
    });
    wrapper.appendChild(fragment);
    range.insertNode(wrapper);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(wrapper);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    emitChange();
  };

  const handleFontFamilyChange = (event) => {
    const nextFontFamily = event.target.value;
    setSelectedFontFamily(nextFontFamily);
    applyInlineStyle({ 'font-family': nextFontFamily });
  };

  const handleFontSizeChange = (event) => {
    const nextFontSize = event.target.value;
    setSelectedFontSize(nextFontSize);
    applyInlineStyle({ 'font-size': `${nextFontSize}px` });
  };

  const handleTextColorChange = (event) => {
    const nextColor = event.target.value;
    setSelectedTextColor(nextColor);
    applyInlineStyle({ color: nextColor });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/60">
        <select
          value={selectedFontFamily}
          onChange={handleFontFamilyChange}
          className={`${TOOLBAR_SELECT_CLASS} min-w-[150px]`}
          title="Fonte"
        >
          {FONT_FAMILY_OPTIONS.map((fontOption) => (
            <option key={fontOption.value} value={fontOption.value}>
              {fontOption.label}
            </option>
          ))}
        </select>
        <select
          value={selectedFontSize}
          onChange={handleFontSizeChange}
          className={`${TOOLBAR_SELECT_CLASS} min-w-[92px]`}
          title="Tamanho da fonte"
        >
          {FONT_SIZE_OPTIONS.map((fontSize) => (
            <option key={fontSize} value={String(fontSize)}>
              {fontSize}px
            </option>
          ))}
        </select>
        <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition hover:border-theme-primary/30 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
          Cor
          <input
            type="color"
            value={selectedTextColor}
            onChange={handleTextColorChange}
            className="h-5 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
            title="Cor do texto"
          />
        </label>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('bold')} title="Negrito">
          <Bold className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('italic')} title="Itálico">
          <Italic className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('underline')} title="Sublinhado">
          <Underline className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('strikeThrough')} title="Riscado">
          <Strikethrough className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyFormatBlock('p')} title="Parágrafo">
          <Type className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyFormatBlock('h1')} title="Título H1">
          <Heading1 className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyFormatBlock('h2')} title="Título H2">
          <Heading2 className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyFormatBlock('h3')} title="Título H3">
          <Heading3 className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyFormatBlock('blockquote')} title="Citação">
          <Quote className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('insertUnorderedList')} title="Lista com marcadores">
          <List className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('insertOrderedList')} title="Lista numerada">
          <ListOrdered className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('justifyLeft')} title="Alinhar à esquerda">
          <AlignLeft className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('justifyCenter')} title="Centralizar">
          <AlignCenter className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('justifyRight')} title="Alinhar à direita">
          <AlignRight className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('justifyFull')} title="Justificar">
          <AlignJustify className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={handleCreateLink} title="Inserir link">
          <LinkIcon className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('removeFormat')} title="Limpar formatação">
          <Eraser className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('undo')} title="Desfazer">
          <Undo2 className="h-4 w-4" />
        </button>
        <button type="button" className={TOOLBAR_BUTTON_CLASS} onClick={() => applyCommand('redo')} title="Refazer">
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={`inline-flex h-9 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition ${
            htmlMode
              ? 'border-theme-primary bg-theme-primary text-white'
              : 'border-gray-200 bg-white text-gray-600 hover:border-theme-primary/30 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300'
          }`}
          onClick={() => setHtmlMode((prev) => !prev)}
        >
          HTML
        </button>
      </div>

      {htmlMode ? (
        <textarea
          value={value || ''}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-2xl border border-gray-200 bg-white p-4 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
          style={{ minHeight }}
          placeholder={placeholder}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          className="w-full rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-800 outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
          style={{ minHeight }}
          data-placeholder={placeholder}
        />
      )}
    </div>
  );
};

export default RichTextEditor;
