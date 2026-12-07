import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { useSmoothScroll } from '../../hooks/useSmoothScroll';
import DnaCustomCursor from '../ui/DnaCustomCursor';
import FloatingSelectionDock from '../public/FloatingSelectionDock';
import { useEventSelectionStore } from '../../store/eventSelectionStore';
import { useConfigStore } from '../../store';
import { fetchPublicConfig, mapPublicEventsToStore } from '../../lib/api';

export default function PublicLayout() {
  useSmoothScroll();
  const navigate = useNavigate();
  const { isReviewModalOpen, closeReviewModal, pruneDisabledEvents } = useEventSelectionStore();
  const { updateConfig, setEvents } = useConfigStore();

  // Route any registration CTA clicks straight to the 7-step /register journey
  useEffect(() => {
    if (isReviewModalOpen) {
      closeReviewModal();
      navigate('/register');
    }
  }, [isReviewModalOpen, closeReviewModal, navigate]);

  // Synchronize live symposium date, time, WhatsApp, payment settings, and published events from server
  useEffect(() => {
    let active = true;
    fetchPublicConfig()
      .then((res) => {
        if (!active) return;
        if (res?.settings) {
          const { eventDate, eventTime, dateDisplay, whatsappGroupLink, paymentQrDataUrl, paymentAccountDetails, paymentInstructions, internalRegnoRegex } = res.settings;
          const targetTime = eventTime && /^\d{2}:\d{2}/.test(eventTime) ? eventTime : '00:00';
          const exactDate = eventDate ? `${eventDate}T${targetTime}:00+05:30` : null;

          updateConfig({
            eventDate,
            eventTime,
            dateDisplay,
            exactDate,
            whatsappGroupLink,
            paymentQrImageUrl: paymentQrDataUrl,
            paymentAccountDetails,
            paymentInstructions,
            internalRegnoRegex,
          });
        }
        if (res?.events && res.events.length > 0) {
          const mapped = mapPublicEventsToStore(res.events, useConfigStore.getState().events);
          setEvents(mapped);
          pruneDisabledEvents(mapped.filter((e) => e.registrationEnabled).map((e) => e.id));
        }
      })
      .catch(() => {
        // Non-fatal fallback to centralized siteData defaults
      });
    return () => {
      active = false;
    };
  }, [updateConfig, setEvents, pruneDisabledEvents]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-text-body)] transition-colors duration-300 relative">
      <DnaCustomCursor />
      <Navbar />
      <main className="flex-1 w-full">
        <Outlet />
      </main>
      <FloatingSelectionDock />
      <Footer />
    </div>
  );
}
