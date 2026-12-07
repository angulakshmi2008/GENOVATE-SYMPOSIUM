import { useState, useEffect } from 'react';
import { Save, CheckCircle2, Clock, QrCode, UploadCloud, AlertCircle, ExternalLink } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function AdminSettings() {
  const [formData, setFormData] = useState({
    eventDate: '2027-02-01',
    eventTime: '',
    dateDisplay: 'February 1, 2027 — Tentative',
    whatsappGroupLink: '',
    paymentQrDataUrl: '',
    paymentAccountDetails: '',
    paymentInstructions: '',
    internalRegnoRegex: '^[A-Za-z0-9\\-\\/]{6,20}$',
    sheetsSpreadsheetUrl: '',
  });

  const [sheetsConfigured, setSheetsConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load settings');
        const s = data.settings;
        setFormData({
          eventDate: s.eventDate || '2027-02-01',
          eventTime: s.eventTime || '',
          dateDisplay: s.dateDisplay || 'February 1, 2027 — Tentative',
          whatsappGroupLink: s.whatsappGroupLink || '',
          paymentQrDataUrl: s.paymentQrDataUrl || '',
          paymentAccountDetails: s.paymentAccountDetails || '',
          paymentInstructions: s.paymentInstructions || '',
          internalRegnoRegex: s.internalRegnoRegex || '^[A-Za-z0-9\\-\\/]{6,20}$',
          sheetsSpreadsheetUrl: s.sheetsSpreadsheetUrl || '',
        });
        setSheetsConfigured(Boolean(data.googleSheetsConfigured));
      })
      .catch((err) => setError(err?.message || 'Unable to load settings from MySQL.'))
      .finally(() => setLoading(false));
  }, []);

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Payment QR image should be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, paymentQrDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventDate: formData.eventDate,
          eventTime: formData.eventTime.trim() || null,
          dateDisplay: formData.dateDisplay.trim(),
          whatsappGroupLink: formData.whatsappGroupLink.trim() || null,
          paymentQrDataUrl: formData.paymentQrDataUrl || null,
          paymentAccountDetails: formData.paymentAccountDetails.trim() || null,
          paymentInstructions: formData.paymentInstructions.trim() || null,
          internalRegnoRegex: formData.internalRegnoRegex.trim(),
          sheetsSpreadsheetUrl: formData.sheetsSpreadsheetUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings.');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err?.message || 'Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs font-mono text-gray-400">Loading organizer settings...</div>;
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Symposium Global Configuration</h1>
          <p className="text-xs text-gray-400 mt-1">
            Date, time, payment QR, WhatsApp community link, and spreadsheet link persisted in MySQL
          </p>
        </div>

        {saved && (
          <div className="px-3 py-2 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs font-mono flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Saved to Database
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Date & Countdown */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#39ff14]" />
            <h2 className="font-heading text-xl font-bold text-white">Event Date &amp; Countdown</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Target Date (YYYY-MM-DD)
              </label>
              <input
                type="date"
                value={formData.eventDate}
                onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Event Time (Optional, e.g. 09:30)
              </label>
              <input
                type="time"
                value={formData.eventTime}
                onChange={(e) => setFormData({ ...formData, eventTime: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Public Date Label
              </label>
              <input
                type="text"
                value={formData.dateDisplay}
                onChange={(e) => setFormData({ ...formData, dateDisplay: e.target.value })}
                placeholder="February 1, 2027 — Tentative"
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
                required
              />
            </div>
          </div>
        </div>

        {/* 2. Official Payment QR & Instructions */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#39ff14]" />
            <h2 className="font-heading text-xl font-bold text-white">Official Payment QR Code</h2>
          </div>

          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div>
              {formData.paymentQrDataUrl ? (
                <img
                  src={formData.paymentQrDataUrl}
                  alt="Official Payment QR"
                  className="w-40 h-40 object-contain rounded-xl bg-white p-2 border border-white/10"
                />
              ) : (
                <div className="w-40 h-40 rounded-xl border border-dashed border-white/20 flex items-center justify-center text-xs font-mono text-gray-500 text-center p-3">
                  No QR Uploaded
                </div>
              )}

              <label className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white cursor-pointer">
                <UploadCloud className="w-3.5 h-3.5 text-[#39ff14]" />
                <span>Upload QR Image</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrUpload} className="hidden" />
              </label>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                  Account / UPI Details Displayed Next to QR
                </label>
                <textarea
                  rows={2}
                  value={formData.paymentAccountDetails}
                  onChange={(e) => setFormData({ ...formData, paymentAccountDetails: e.target.value })}
                  placeholder="Account Name, UPI ID, or Bank Details"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                  Payment Instructions
                </label>
                <textarea
                  rows={2}
                  value={formData.paymentInstructions}
                  onChange={(e) => setFormData({ ...formData, paymentInstructions: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3. Community, Validation & Google Sheets */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-4">
          <h2 className="font-heading text-xl font-bold text-white">Community, Validation &amp; Google Sheets</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Official GENOVATE WhatsApp Community Link
              </label>
              <input
                type="url"
                value={formData.whatsappGroupLink}
                onChange={(e) => setFormData({ ...formData, whatsappGroupLink: e.target.value })}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                Internal Registration No. Validation Regex
              </label>
              <input
                type="text"
                value={formData.internalRegnoRegex}
                onChange={(e) => setFormData({ ...formData, internalRegnoRegex: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400">
                  Connected Google Sheet Direct Link
                </label>
                <span className={`text-[10px] font-mono ${sheetsConfigured ? 'text-[#39ff14]' : 'text-amber-400'}`}>
                  {sheetsConfigured ? 'API Sync Active' : 'Service Account Env Vars Not Configured'}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={formData.sheetsSpreadsheetUrl}
                  onChange={(e) => setFormData({ ...formData, sheetsSpreadsheetUrl: e.target.value })}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-mono focus:border-[#39ff14] outline-none"
                />
                {formData.sheetsSpreadsheetUrl && (
                  <a
                    href={formData.sheetsSpreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-[#39ff14] flex items-center gap-1 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" loading={saving} className="gap-2">
          <Save className="w-4 h-4" />
          <span>Save All Settings</span>
        </Button>
      </form>
    </div>
  );
}
