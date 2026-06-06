import { ImageOff } from "lucide-react";

// A lightweight mock of how the notification will look in the OS/browser tray.
export default function NotificationPreview({ title, body, image, link }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700">Preview</h3>
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex gap-3">
          <img
            src="/cready.png"
            alt=""
            className="h-9 w-9 rounded-md object-cover"
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-600">Cready</span>
              <span>· now</span>
            </div>
            <p className="truncate font-semibold text-slate-900">
              {title || "Notification title"}
            </p>
            <p className="line-clamp-2 text-sm text-slate-500">
              {body || "Notification body text shows up here."}
            </p>
            {link ? (
              <p className="mt-1 truncate text-xs text-indigo-600">{link}</p>
            ) : null}
          </div>
        </div>

        {image ? (
          <img
            src={image}
            alt="preview"
            className="mt-3 max-h-44 w-full rounded-lg object-cover"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
        ) : (
          <div className="mt-3 flex h-20 items-center justify-center rounded-lg bg-slate-50 text-slate-300">
            <ImageOff size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
