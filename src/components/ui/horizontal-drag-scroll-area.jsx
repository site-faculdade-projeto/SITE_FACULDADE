import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  '[role="button"]',
  '[role="link"]',
  '[contenteditable="true"]',
  '[data-no-drag-scroll="true"]'
].join(', ');

const assignRef = (ref, value) => {
  if (typeof ref === 'function') {
    ref(value);
    return;
  }

  if (ref && typeof ref === 'object') {
    ref.current = value;
  }
};

const HorizontalDragScrollArea = React.forwardRef(({
  children,
  className,
  dragThreshold = 6,
  ...props
}, forwardedRef) => {
  const containerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    cancelClick: false
  });
  const bodyStyleRef = useRef({
    userSelect: '',
    cursor: ''
  });
  const [isDragging, setIsDragging] = useState(false);

  const setContainerRef = useCallback((node) => {
    containerRef.current = node;
    assignRef(forwardedRef, node);
  }, [forwardedRef]);

  const stopDragging = useCallback(() => {
    const dragState = dragStateRef.current;
    if (!dragState.active && !dragState.dragging) return;

    dragState.active = false;
    dragState.dragging = false;
    dragState.pointerId = null;
    setIsDragging(false);

    document.body.style.userSelect = bodyStyleRef.current.userSelect;
    document.body.style.cursor = bodyStyleRef.current.cursor;
  }, []);

  useEffect(() => {
    const handlePointerMove = (event) => {
      const container = containerRef.current;
      const dragState = dragStateRef.current;

      if (!container || !dragState.active || dragState.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - dragState.startX;
      const deltaY = event.clientY - dragState.startY;
      const hasHorizontalOverflow = container.scrollWidth > container.clientWidth + 1;

      if (!hasHorizontalOverflow) {
        stopDragging();
        return;
      }

      if (!dragState.dragging) {
        if (Math.abs(deltaX) < dragThreshold) return;
        if (Math.abs(deltaX) <= Math.abs(deltaY)) {
          if (Math.abs(deltaY) > dragThreshold) stopDragging();
          return;
        }

        dragState.dragging = true;
        dragState.cancelClick = true;
        bodyStyleRef.current = {
          userSelect: document.body.style.userSelect,
          cursor: document.body.style.cursor
        };
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
        setIsDragging(true);
      }

      event.preventDefault();
      container.scrollLeft = dragState.startScrollLeft - deltaX;
    };

    const handlePointerUp = () => {
      stopDragging();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragThreshold, stopDragging]);

  useEffect(() => () => stopDragging(), [stopDragging]);

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;

    const container = containerRef.current;
    if (!container || container.scrollWidth <= container.clientWidth + 1) return;

    if (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR)) return;

    dragStateRef.current = {
      active: true,
      dragging: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: container.scrollLeft,
      cancelClick: false
    };
  };

  const handleClickCapture = (event) => {
    if (!dragStateRef.current.cancelClick) return;

    dragStateRef.current.cancelClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      ref={setContainerRef}
      className={cn(
        'overflow-x-auto',
        isDragging ? 'cursor-grabbing' : 'cursor-grab',
        className
      )}
      onPointerDown={handlePointerDown}
      onClickCapture={handleClickCapture}
      {...props}
    >
      {children}
    </div>
  );
});

HorizontalDragScrollArea.displayName = 'HorizontalDragScrollArea';

export default HorizontalDragScrollArea;
