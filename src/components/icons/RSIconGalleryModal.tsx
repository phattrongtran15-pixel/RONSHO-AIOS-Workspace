import React, { useEffect } from 'react';
import { useSettings } from '../../state/SettingsContext';

interface RSIconGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Legacy compatibility shim: RON-SHO Icon Studio now lives natively inside
 * SettingsWorkspace (`settingsSection = 'icons'`) to avoid aside portal clipping.
 */
export const RSIconGalleryModal: React.FC<RSIconGalleryModalProps> = ({ open, onClose }) => {
  const { openSettings } = useSettings();

  useEffect(() => {
    if (!open) return;
    openSettings('icons');
    onClose();
  }, [open, openSettings, onClose]);

  return null;
};
