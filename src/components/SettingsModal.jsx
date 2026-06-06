import { useEffect, useState } from "react";
import { Eye, EyeOff, Save, X } from "lucide-react";

export default function SettingsModal({ open, settings, onClose, onSave }) {
  const [draft, setDraft] = useState(settings);
  const [showSecret, setShowSecret] = useState(false);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  if (!open) return null;

  const field = (key) => (e) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-lg">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">Connection settings</h3>
          <button className="btn btn-ghost btn-sm btn-square" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="form-control">
            <span className="label-text mb-1 font-medium">API base URL</span>
            <input
              className="input input-bordered"
              value={draft.baseUrl}
              onChange={field("baseUrl")}
              placeholder="http://localhost:8000/api"
            />
          </label>

          <label className="form-control">
            <span className="label-text mb-1 font-medium">Client ID</span>
            <input
              className="input input-bordered"
              value={draft.clientId}
              onChange={field("clientId")}
              placeholder="x-client-id"
            />
          </label>

          <label className="form-control">
            <span className="label-text mb-1 font-medium">Client secret</span>
            <div className="join w-full">
              <input
                type={showSecret ? "text" : "password"}
                className="input input-bordered join-item w-full"
                value={draft.clientSecret}
                onChange={field("clientSecret")}
                placeholder="x-client-secret"
                autoComplete="off"
              />
              <button
                type="button"
                className="btn btn-outline join-item"
                onClick={() => setShowSecret((s) => !s)}
              >
                {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <p className="text-xs text-base-content/60">
            Stored only in this browser&apos;s localStorage. Required to send
            notifications and read stats.
          </p>
        </div>

        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary gap-2"
            onClick={() => onSave(draft)}
          >
            <Save size={16} /> Save
          </button>
        </div>
      </div>
      <div className="modal-backdrop bg-black/40" onClick={onClose} />
    </div>
  );
}
