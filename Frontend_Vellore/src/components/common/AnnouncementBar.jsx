import React, { useState, useEffect } from 'react';
import axiosInstance from '../../APi/axiosInstance';

const DEFAULT_ANNOUNCEMENT = 'FREE SHIPPING ON ORDERS ABOVE ₹999 ACROSS INDIA · GENUINE HANDPICKED PRODUCTS';

/**
 * Announcement Bar — dynamically loads announcement headline & visibility from Admin Store Settings.
 * Admin edits this under: Admin -> Store Settings -> Store Operations -> Announcement Bar
 */
const AnnouncementBar = ({ message: propMessage }) => {
  const [announcementText, setAnnouncementText] = useState(propMessage || '');
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    // If a prop is passed explicitly from parent, use that directly
    if (propMessage) {
      setAnnouncementText(propMessage);
      setEnabled(true);
      return;
    }

    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const res = await axiosInstance.get('/settings/public');
        if (isMounted && res.data?.success && res.data?.data?.storeOperations) {
          const ops = res.data.data.storeOperations;
          if (ops.announcementBarEnabled !== undefined) {
            setEnabled(Boolean(ops.announcementBarEnabled));
          }
          if (ops.announcementBarText && ops.announcementBarText.trim() !== '') {
            setAnnouncementText(ops.announcementBarText);
          } else {
            setAnnouncementText(DEFAULT_ANNOUNCEMENT);
          }
        } else if (isMounted) {
          setAnnouncementText(DEFAULT_ANNOUNCEMENT);
        }
      } catch (err) {
        if (isMounted) {
          setAnnouncementText(DEFAULT_ANNOUNCEMENT);
        }
      }
    };

    fetchSettings();

    // Live update when admin saves settings in the same browser session
    const handleSettingsUpdated = (e) => {
      if (e.detail?.announcementBarText) {
        setAnnouncementText(e.detail.announcementBarText);
      }
      if (e.detail?.announcementBarEnabled !== undefined) {
        setEnabled(Boolean(e.detail.announcementBarEnabled));
      }
    };
    window.addEventListener('storeSettingsUpdated', handleSettingsUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener('storeSettingsUpdated', handleSettingsUpdated);
    };
  }, [propMessage]);

  if (!enabled) return null;

  const displayText = announcementText || DEFAULT_ANNOUNCEMENT;
  if (!displayText) return null;

  return (
    <div className="sds-announcement-bar" role="banner" aria-label="Announcement">
      {displayText}
    </div>
  );
};

export default AnnouncementBar;

