import React, { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff, KeyRound, X } from "lucide-react";

/**
 * Shared modal dialog for changing an authenticated account's password
 * across Business Portal and Talent Portal without duplicating validation or form UI.
 */
export default function ChangePasswordModal({
  isOpen = false,
  onClose,
  title = "Change Password",
  accountLabel = "",
  accent = "indigo",
  onSubmitPassword,
  onSuccess
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setShowPasswords({ current: false, next: false, confirm: false });
      setErrorMessage("");
      setIsSaving(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isEmerald = accent === "emerald";
  const badgeClasses = isEmerald ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600";
  const ringClass = isEmerald ? "focus:ring-emerald-500" : "focus:ring-indigo-500";
  const submitClasses = isEmerald
    ? "bg-emerald-600 hover:bg-emerald-700"
    : "bg-indigo-600 hover:bg-indigo-700";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setErrorMessage("Please fill in your current password and new password.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMessage("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMessage("New password must be different from your current password.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage("New password and confirm password do not match.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmitPassword?.({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      onClose?.();
      onSuccess?.();
    } catch (err) {
      setErrorMessage(err?.message || "Could not update password.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${badgeClasses}`}>
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
              {accountLabel && (
                <p className="text-[11px] text-slate-500">{accountLabel}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            aria-label="Close change password modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {[
            {
              key: "current",
              label: "Current Password *",
              value: currentPassword,
              setValue: setCurrentPassword,
              autoComplete: "current-password",
              placeholder: "Enter current password"
            },
            {
              key: "next",
              label: "New Password * (min 6 characters)",
              value: newPassword,
              setValue: setNewPassword,
              autoComplete: "new-password",
              placeholder: "Enter new password"
            },
            {
              key: "confirm",
              label: "Confirm New Password *",
              value: confirmNewPassword,
              setValue: setConfirmNewPassword,
              autoComplete: "new-password",
              placeholder: "Re-enter new password"
            }
          ].map((field) => {
            const visible = showPasswords[field.key];
            return (
              <div key={field.key}>
                <label className="block font-semibold text-slate-700 mb-1">{field.label}</label>
                <div className="relative">
                  <input
                    type={visible ? "text" : "password"}
                    value={field.value}
                    onChange={(e) => {
                      field.setValue(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    autoComplete={field.autoComplete}
                    placeholder={field.placeholder}
                    className={`w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 ${ringClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={visible ? `Hide ${field.label}` : `Show ${field.label}`}
                  >
                    {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}

          {errorMessage && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`px-4 py-2 ${submitClasses} disabled:opacity-60 text-white rounded-xl font-semibold cursor-pointer`}
            >
              {isSaving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
