import { useRef, useCallback, useEffect } from 'react';

/**
 * useDrag — zoom-aware drag hook.
 * zoomRef: a React ref holding the current canvas zoom (e.g. zoomRef from Canvas).
 * When provided, mouse-pixel deltas are divided by zoom so the card tracks
 * the cursor precisely at any zoom level (1:1 feel at 50%, 100%, 200%, etc.)
 */
export function useDrag({ initialPosition, onDragEnd, nodeRef, disabled = false, zoomRef }) {
  const posRef = useRef(initialPosition);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Sync ref if initialPosition changes externally
  useEffect(() => {
    posRef.current = initialPosition;
  }, [initialPosition]);

  const handleMouseDown = useCallback((e) => {
    if (disabled) return;
    if (e.target.closest('a, input, button')) return;
    e.preventDefault();
    e.stopPropagation();
    isDragging.current = true;
    const zoom = zoomRef?.current ?? 1;
    // Store offset in canvas-space so movements stay zoom-corrected
    dragStart.current = {
      x: e.clientX / zoom - posRef.current.x,
      y: e.clientY / zoom - posRef.current.y,
    };

    const handleMouseMove = (e) => {
      if (!isDragging.current) return;
      const z = zoomRef?.current ?? 1;
      posRef.current = {
        x: e.clientX / z - dragStart.current.x,
        y: e.clientY / z - dragStart.current.y,
      };
      // Direct DOM update — no React re-render
      if (nodeRef.current) {
        nodeRef.current.style.left = posRef.current.x + 'px';
        nodeRef.current.style.top = posRef.current.y + 'px';
      }
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        onDragEnd?.(posRef.current);
      }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [onDragEnd, nodeRef, disabled, zoomRef]);

  return { handleMouseDown };
}
