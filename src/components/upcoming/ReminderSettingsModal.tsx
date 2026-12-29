import React, { useRef, useState } from 'react';
import { Bell, Download, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import { useReminderAlerts } from '../../contexts/ReminderAlertContext';
import {
  LEAD_TIME_OPTIONS,
  REPEAT_MODE_OPTIONS,
  SOUND_TONE_OPTIONS,
  type ReminderLeadMinutes,
  type ReminderRepeatMode,
  type ReminderSoundTone,
} from '../../utils/alerts';
import { CUSTOM_SOUND_ACCEPT, validateCustomSoundFile } from '../../utils/customSoundStore';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

export function ReminderSettingsModal() {
  const {
    prefs,
    permission,
    scheduledCount,
    settingsOpen,
    closeSettings,
    setSoundEnabled,
    setReminderMinutes,
    setSoundTone,
    setVolume,
    setRepeatMode,
    uploadCustomSound,
    removeCustomSound,
    toggleSystemNotifications,
    testSound,
    stopSound,
    testFullAlert,
    exportCurrentSchedule,
  } = useReminderAlerts();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const permissionLabel =
    permission === 'granted'
      ? 'Allowed by browser'
      : permission === 'denied'
        ? 'Blocked in browser settings'
        : permission === 'unsupported'
          ? 'Not supported in this browser'
          : 'Not enabled yet';

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateCustomSoundFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      await uploadCustomSound(file);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to save that sound file on this device.'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      isOpen={settingsOpen}
      onClose={closeSettings}
      title="Reminder Alerts"
      description="Customize your alarm sound, timing, and notifications — saved privately on this device."
    >
      <div className="space-y-5 max-h-[72vh] overflow-y-auto pr-1">
        {/* Sound Alerts Toggle */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-stone-900">Sound alarm</p>
            <p className="text-xs text-stone-600">
              Play a built-in tone or your own uploaded audio file when a reminder hits.
            </p>
          </div>
          <label className="inline-flex items-center shrink-0 cursor-pointer mt-0.5">
            <input
              type="checkbox"
              checked={prefs.soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              aria-label="Enable sound alerts"
              className="h-4 w-4 rounded border-stone-300 text-blue-700 focus:ring-blue-700"
            />
          </label>
        </div>

        {/* Sound Selection, Custom Upload, Volume & Repeat */}
        <div className="space-y-3.5 pt-4 border-t border-stone-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="alert-sound-tone" className="block text-xs font-medium text-stone-800">
                Alarm tone
              </label>
              <select
                id="alert-sound-tone"
                value={prefs.soundTone}
                onChange={(e) => setSoundTone(e.target.value as ReminderSoundTone)}
                className="block w-full h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              >
                {SOUND_TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {prefs.customSoundName && (
                  <option value="custom">Custom: {prefs.customSoundName}</option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="alert-repeat-mode" className="block text-xs font-medium text-stone-800">
                Alarm repeat
              </label>
              <select
                id="alert-repeat-mode"
                value={prefs.repeatMode}
                onChange={(e) => setRepeatMode(e.target.value as ReminderRepeatMode)}
                className="block w-full h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              >
                {REPEAT_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="alert-volume" className="font-medium text-stone-800">
                Volume
              </label>
              <span className="font-mono-tabular text-stone-500">
                {Math.round(prefs.volume * 100)}%
              </span>
            </div>
            <input
              id="alert-volume"
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={prefs.volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>

          {/* Custom Sound Upload */}
          <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-stone-900">Your own sound file</p>
                <p className="text-[11px] text-stone-500 truncate">
                  {prefs.customSoundName
                    ? `Saved on this device: ${prefs.customSoundName}`
                    : 'MP3, WAV, OGG, M4A, or WebM (max 5 MB, plays up to 15s)'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={CUSTOM_SOUND_ACCEPT}
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                  aria-label="Upload custom reminder sound"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<Upload className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {prefs.customSoundName ? 'Replace' : 'Add sound'}
                </Button>
                {prefs.customSoundName && (
                  <button
                    type="button"
                    onClick={() => void removeCustomSound()}
                    aria-label="Remove custom sound"
                    title="Remove custom sound"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            {uploadError && (
              <p role="alert" className="text-xs text-red-700">
                {uploadError}
              </p>
            )}
          </div>
        </div>

        {/* System Notifications */}
        <div className="flex items-start justify-between gap-4 pt-4 border-t border-stone-100">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-stone-900">Phone &amp; PC notifications</p>
            <p className="text-xs text-stone-600">
              Show native OS notifications ({permissionLabel}). On iPhone/iPad, install TaskFlow to
              your Home Screen first.
            </p>
          </div>
          <label className="inline-flex items-center shrink-0 cursor-pointer mt-0.5">
            <input
              type="checkbox"
              checked={prefs.notificationsEnabled && permission === 'granted'}
              onChange={(e) => void toggleSystemNotifications(e.target.checked)}
              disabled={permission === 'unsupported'}
              aria-label="Enable system notifications"
              className="h-4 w-4 rounded border-stone-300 text-blue-700 focus:ring-blue-700 disabled:opacity-50"
            />
          </label>
        </div>

        {/* Lead Time */}
        <div className="space-y-1.5 pt-4 border-t border-stone-100">
          <label htmlFor="alert-lead-time" className="block text-sm font-medium text-stone-900">
            Alert timing
          </label>
          <select
            id="alert-lead-time"
            value={prefs.reminderMinutes}
            onChange={(e) => setReminderMinutes(Number(e.target.value) as ReminderLeadMinutes)}
            className="block w-full h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          >
            {LEAD_TIME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-stone-500">
            Used for both live TaskFlow alerts and the alarm inside exported .ics calendar files.
            All-day tasks alert at 9:00 AM on the due date.
          </p>
        </div>

        {/* Test Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-stone-100">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void testSound()}
            leftIcon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            Test sound
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={stopSound}
            leftIcon={<Square className="w-3 h-3" aria-hidden="true" />}
          >
            Stop
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void testFullAlert()}
            leftIcon={<Bell className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            Test alert
          </Button>
        </div>

        {/* Honest Closed-App Guidance + Direct Calendar Export */}
        <div className="rounded-lg bg-stone-50 border border-stone-200/80 px-3.5 py-3 space-y-2.5">
          <p className="text-xs text-stone-600 leading-relaxed">
            <span className="font-medium text-stone-900">When TaskFlow is closed:</span> Browsers
            do not allow web apps to run exact-time sound alarms without a background push server.
            For guaranteed lock-screen alarms on your phone or PC even when closed, export your
            personal schedule into Google, Apple, or Outlook Calendar.
          </p>
          {scheduledCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={exportCurrentSchedule}
              leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              Export schedule ({scheduledCount} {scheduledCount === 1 ? 'reminder' : 'reminders'})
            </Button>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <Button onClick={closeSettings}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}
