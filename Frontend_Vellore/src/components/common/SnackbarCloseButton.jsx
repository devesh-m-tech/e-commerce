import React from 'react';
import { useSnackbar } from 'notistack';

/**
 * Universal luxury dismiss button for notistack toasts/snackbars across storefront and admin.
 */
const SnackbarCloseButton = ({ snackbarKey }) => {
  const { closeSnackbar } = useSnackbar();

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        closeSnackbar(snackbarKey);
      }}
      className="sds-toast-close-btn"
      aria-label="Dismiss notification"
      title="Dismiss"
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  );
};

export default SnackbarCloseButton;
