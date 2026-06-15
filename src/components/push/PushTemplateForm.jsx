import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  listGroups,
  getTemplate,
  createTemplate,
  updateTemplate,
} from "../../lib/pushApi";

const EMPTY = { title: "", group_xid: "", message: "", imageUrl: "" };

export default function PushTemplateForm({ settings, hasCreds, id, onDone, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [options, setOptions] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const fetchGroups = async () => {
    try {
      const list = await listGroups(settings);
      setOptions(
        list.map((item) => ({
          value: item.id,
          label: `${item.groupName} (${item.memberCount || 0} users)`,
        }))
      );
    } catch (error) {
      toast.error(error.message || "Failed to load groups");
    }
  };

  const fetchTemplate = async () => {
    setLoading(true);
    try {
      const tpl = await getTemplate(settings, id);
      if (tpl) {
        setForm({
          title: tpl.title || "",
          group_xid: tpl.group_xid ?? "",
          message: tpl.message || "",
          imageUrl: tpl.imageUrl || "",
        });
      }
    } catch (error) {
      toast.error(error.message || "Failed to load template");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!hasCreds) return;
    fetchGroups();
    if (id) fetchTemplate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasCreds, id]);

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = "Title is required";
    if (form.group_xid === "" || form.group_xid === null)
      next.group_xid = "Please select a group";
    if (!form.message.trim()) next.message = "Message is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const imageUrl = form.imageUrl?.trim() || null;
    if (
      imageUrl &&
      !imageUrl.startsWith("http://") &&
      !imageUrl.startsWith("https://")
    ) {
      toast.error("Image URL must start with http:// or https://");
      return;
    }

    const payload = {
      title: form.title.trim(),
      message: form.message.trim(),
      group_xid: form.group_xid,
      ...(imageUrl && { imageUrl }),
    };

    setSaving(true);
    try {
      const body = id
        ? await updateTemplate(settings, id, payload)
        : await createTemplate(settings, payload);

      if (body?.success || body?.data?.success) {
        toast.success("Template saved successfully!");
        onDone();
        return;
      }
      toast.error("Failed to save template");
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
    setSaving(false);
  };

  const inputCls =
    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 text-sm";

  return (
    <div className="space-y-4">
      <button
        onClick={onCancel}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back to templates
      </button>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-blue-800">
              {id ? "Update" : "Send"} Push Notification 📢
            </h2>
            <button
              type="submit"
              disabled={saving || loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {id ? "Update" : "Send"}
            </button>
          </div>
          <hr />

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setField("title", e.target.value)}
                    placeholder="Enter title"
                    className={`${inputCls} ${
                      errors.title ? "border-red-300" : "border-gray-200"
                    }`}
                  />
                  {errors.title && (
                    <p className="text-xs text-red-500 mt-1">{errors.title}</p>
                  )}
                </div>

                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Group <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.group_xid}
                    onChange={(e) =>
                      setField(
                        "group_xid",
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    className={`${inputCls} bg-white ${
                      errors.group_xid ? "border-red-300" : "border-gray-200"
                    }`}
                  >
                    <option value="">Select a group</option>
                    {options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {errors.group_xid && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.group_xid}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  value={form.message}
                  onChange={(e) => setField("message", e.target.value)}
                  placeholder="Write notification message..."
                  className={`${inputCls} ${
                    errors.message ? "border-red-300" : "border-gray-200"
                  }`}
                />
                {errors.message && (
                  <p className="text-xs text-red-500 mt-1">{errors.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notification Image (Optional)
                </label>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setField("imageUrl", e.target.value)}
                  placeholder="https://yourapp.com/image.png"
                  className={`${inputCls} border-gray-200`}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter a valid image URL starting with http:// or https://
                </p>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
