import { useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const HANDLE = 52;

// Slider "desliza para confirmar": evita toques accidentales en acciones críticas.
const SwipeConfirm = ({ label, color = 'error', onConfirm, disabled }) => {
  const trackRef = useRef(null);
  const startX = useRef(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const maxOffset = () => (trackRef.current ? trackRef.current.clientWidth - HANDLE - 8 : 0);

  const onDown = (event) => {
    if (disabled) return;
    startX.current = event.clientX - offset;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event) => {
    if (startX.current === null) return;
    setOffset(Math.max(0, Math.min(maxOffset(), event.clientX - startX.current)));
  };
  const onUp = () => {
    if (startX.current === null) return;
    startX.current = null;
    setDragging(false);
    if (offset >= maxOffset() * 0.9) {
      setOffset(0);
      // vibracion corta en Android al confirmar (en iPhone no hace nada)
      navigator.vibrate?.(15);
      onConfirm();
    } else {
      setOffset(0);
    }
  };

  return (
    <Box
      ref={trackRef}
      sx={{
        position: 'relative',
        height: HANDLE + 8,
        borderRadius: 8,
        bgcolor: 'action.hover',
        overflow: 'hidden',
        userSelect: 'none',
        // el dedo en vertical sigue moviendo la hoja; en horizontal arrastra el boton
        touchAction: 'pan-y',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Typography
        variant="body2"
        fontWeight={600}
        color="textSecondary"
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pl: 6,
        }}
        // el texto se desvanece a medida que se arrastra: se ve cuanto falta
        style={{ opacity: 1 - Math.min(offset / (maxOffset() || 1), 1) * 0.8 }}
      >
        {label}
      </Typography>
      <Box
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-disabled={disabled || undefined}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onConfirm();
          }
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          // transform y no "left": el navegador lo mueve sin recalcular la pagina y no se traba
          transform: `translateX(${offset}px)`,
          transition: dragging ? 'none' : 'transform 240ms cubic-bezier(0.32, 0.72, 0, 1)',
        }}
        sx={{
          position: 'absolute',
          top: 4,
          left: 4,
          touchAction: 'pan-y',
          width: HANDLE,
          height: HANDLE,
          borderRadius: '50%',
          bgcolor: `${color}.main`,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: dragging ? 'grabbing' : 'grab',
          '&:focus-visible': {
            outline: '3px solid',
            outlineColor: 'primary.main',
            outlineOffset: 2,
          },
        }}
      >
        <ChevronRightIcon />
      </Box>
    </Box>
  );
};

export default SwipeConfirm;
