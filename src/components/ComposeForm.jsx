import { Send, Users, Smartphone, KeyRound, Layers, Loader2 } from "lucide-react";
import SegmentBuilder from "./SegmentBuilder";

const TARGETS = [
  { key: "all", label: "All active", icon: <Users size={15} /> },
  { key: "segment", label: "Group", icon: <Layers size={15} /> },
  { key: "mobile", label: "By mobile", icon: <Smartphone size={15} /> },
  { key: "tokens", label: "Tokens", icon: <KeyRound size={15} /> },
];

export default function ComposeForm({
  form,
  setForm,
  onSend,
  sending,
  disabled,
  settings,
  lenders = [],
}) {
  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const canSend =
    form.title.trim() &&
    form.body.trim() &&
    (form.target !== "mobile" || form.mobileNumber.trim()) &&
    (form.target !== "tokens" || form.tokens.trim());

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
    >
      <label className="form-control">
        <span className="label-text mb-1 font-medium">
          Title <span className="text-error">*</span>
        </span>
        <input
          className="input input-bordered"
          value={form.title}
          onChange={update("title")}
          maxLength={120}
          placeholder="e.g. Your loan offer is ready 🎉"
        />
      </label>

      <label className="form-control">
        <span className="label-text mb-1 font-medium">
          Body <span className="text-error">*</span>
        </span>
        <textarea
          className="textarea textarea-bordered"
          rows={3}
          value={form.body}
          onChange={update("body")}
          maxLength={500}
          placeholder="Tap to view personalised offers from our partners."
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Image URL</span>
          <input
            className="input input-bordered"
            value={form.image}
            onChange={update("image")}
            placeholder="https://…/banner.png"
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Click link</span>
          <input
            className="input input-bordered"
            value={form.link}
            onChange={update("link")}
            placeholder="/offers"
          />
        </label>
      </div>

      <div className="form-control">
        <span className="label-text mb-1 font-medium">Audience</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TARGETS.map((t) => {
            const active = form.target === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setForm((f) => ({ ...f, target: t.key }))}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-gray-300 bg-white text-gray-700 hover:border-indigo-400 hover:bg-indigo-50"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {form.target === "segment" && (
        <SegmentBuilder
          settings={settings}
          value={form.segment}
          onChange={(segment) => setForm((f) => ({ ...f, segment }))}
          lenders={lenders}
        />
      )}

      {form.target === "mobile" && (
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Mobile number</span>
          <input
            className="input input-bordered"
            value={form.mobileNumber}
            onChange={update("mobileNumber")}
            placeholder="9876543210"
          />
        </label>
      )}

      {form.target === "tokens" && (
        <label className="form-control">
          <span className="label-text mb-1 font-medium">
            FCM tokens (one per line or comma-separated)
          </span>
          <textarea
            className="textarea textarea-bordered font-mono text-xs"
            rows={3}
            value={form.tokens}
            onChange={update("tokens")}
            placeholder="token-1&#10;token-2"
          />
        </label>
      )}

      <button
        type="submit"
        className="btn btn-primary w-full gap-2"
        disabled={!canSend || sending || disabled}
      >
        {sending ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Send size={18} />
        )}
        {sending ? "Sending…" : "Send notification"}
      </button>
      {disabled && (
        <p className="text-center text-xs text-warning">
          Set your client credentials in settings to enable sending.
        </p>
      )}
    </form>
  );
}
