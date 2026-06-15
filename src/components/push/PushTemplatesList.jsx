import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Bell,
  Plus,
  Send,
  Edit2,
  Trash2,
  Users,
  FileText,
  Loader2,
  RefreshCw,
  Image as ImageIcon,
  MessageSquare,
  AlertCircle,
  Clock,
  Calendar,
} from "lucide-react";
import {
  listTemplates,
  deleteTemplate,
  sendPushNotification,
  schedulePushNotification,
} from "../../lib/pushApi";

export default function PushTemplatesList({ settings, hasCreds, onCreate, onEdit }) {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [lastSendResult, setLastSendResult] = useState(null);

  // Send mode in the confirm modal
  const [sendMode, setSendMode] = useState("now"); // 'now' | 'schedule'
  const [scheduleAt, setScheduleAt] = useState(""); // datetime-local string
  const [scheduling, setScheduling] = useState(false);

  async function fetchTemplates() {
    if (!hasCreds) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setTemplates(await listTemplates(settings));
    } catch (error) {
      toast.error(error.message || "Failed to fetch templates");
    }
    setLoading(false);
  }

  const confirmSend = (template) => {
    setSelectedTemplate(template);
    setShowConfirm(true);
    setLastSendResult(null);
    setSendMode("now");
    // Default schedule = +15 mins from now, formatted for datetime-local input
    const d = new Date(Date.now() + 15 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    setScheduleAt(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
        d.getHours()
      )}:${pad(d.getMinutes())}`
    );
  };

  async function sendNotification() {
    if (!selectedTemplate) return;

    setSendingId(selectedTemplate.id);
    setShowConfirm(false);

    try {
      const body = await sendPushNotification(settings, {
        templateId: selectedTemplate.id,
      });

      if (body?.success) {
        const { successCount, failureCount, totalUsers } = body;
        setLastSendResult({
          templateId: selectedTemplate.id,
          success: true,
          successCount,
          failureCount,
          totalUsers,
        });
        toast.success(
          `Notification sent! ${successCount}/${totalUsers} delivered`
        );
      } else {
        setLastSendResult({ templateId: selectedTemplate.id, success: false });
        toast.error("Failed to send notification");
      }
    } catch (error) {
      setLastSendResult({ templateId: selectedTemplate.id, success: false });
      toast.error(error.message || "Failed to send notification");
    }

    setSendingId(null);
    setSelectedTemplate(null);
  }

  async function scheduleNotification() {
    if (!selectedTemplate) return;
    if (!scheduleAt) {
      toast.error("Please pick a date & time");
      return;
    }
    const when = new Date(scheduleAt);
    if (Number.isNaN(when.getTime())) {
      toast.error("Invalid date/time");
      return;
    }
    if (when.getTime() <= Date.now()) {
      toast.error("Schedule time must be in the future");
      return;
    }

    setScheduling(true);
    try {
      const body = await schedulePushNotification(settings, {
        templateId: selectedTemplate.id,
        scheduledAt: when.toISOString(),
      });
      if (body?.success) {
        toast.success(
          `Scheduled for ${when.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}`
        );
        setShowConfirm(false);
        setSelectedTemplate(null);
      } else {
        toast.error(body?.message || "Failed to schedule notification");
      }
    } catch (error) {
      toast.error(error.message || "Failed to schedule notification");
    }
    setScheduling(false);
  }

  const handleDelete = async (template) => {
    if (!window.confirm(`Delete template "${template.title}"?`)) return;
    try {
      await deleteTemplate(settings, template.id);
      toast.success("Template deleted");
      fetchTemplates();
    } catch (error) {
      toast.error(error.message || "Failed to delete template");
    }
  };

  useEffect(() => {
    fetchTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasCreds]);

  // Stats
  const totalTemplates = templates.length;
  const totalAudience = templates.reduce(
    (sum, t) => sum + (t.group?.members?.length || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Bell className="w-7 h-7 text-indigo-600" />
            Push Notifications
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Create and send push notifications to your users
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchTemplates}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={onCreate}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Template
          </button>
        </div>
      </div>

      {!hasCreds && (
        <div className="flex items-center gap-2 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
          <AlertCircle className="w-5 h-5" />
          Set your client credentials in Settings to load and send templates.
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 rounded-lg">
              <FileText className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{totalTemplates}</p>
              <p className="text-sm text-gray-500">Total Templates</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-50 rounded-lg">
              <Users className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{totalAudience}</p>
              <p className="text-sm text-gray-500">Total Audience</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-50 rounded-lg">
              <Send className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">
                {lastSendResult?.success ? lastSendResult.successCount : "-"}
              </p>
              <p className="text-sm text-gray-500">Last Send Success</p>
            </div>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="ml-3 text-gray-500">Loading templates...</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <Bell className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            No Templates Yet
          </h3>
          <p className="text-gray-500 mb-4">
            Create your first push notification template to get started
          </p>
          <button
            onClick={onCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            Create Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* Template Image */}
              {template.imageUrl ? (
                <div className="h-32 bg-gray-100 overflow-hidden">
                  <img
                    src={template.imageUrl}
                    alt={template.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                </div>
              ) : (
                <div className="h-32 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                  <ImageIcon className="w-10 h-10 text-indigo-200" />
                </div>
              )}

              {/* Template Content */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-800 line-clamp-1">
                    {template.title}
                  </h3>
                  {lastSendResult?.templateId === template.id && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        lastSendResult.success
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {lastSendResult.success ? "Sent" : "Failed"}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-500 line-clamp-2 mb-3 min-h-[40px]">
                  <MessageSquare className="w-3 h-3 inline mr-1" />
                  {template.message || "No message"}
                </p>

                {/* Group Info */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-medium">
                    <Users className="w-3 h-3" />
                    {template.group?.groupName || "No Group"}
                  </span>
                  {template.group?.members && (
                    <span className="text-xs text-gray-400">
                      {template.group.members.length} users
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => confirmSend(template)}
                    disabled={sendingId === template.id}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                  >
                    {sendingId === template.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {sendingId === template.id ? "Sending..." : "Send"}
                  </button>
                  <button
                    onClick={() => onEdit(template.id)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(template)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirm && selectedTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-yellow-50 rounded-full">
                <AlertCircle className="w-6 h-6 text-yellow-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Send Notification?
              </h3>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <p className="font-medium text-gray-800 mb-1">
                {selectedTemplate.title}
              </p>
              <p className="text-sm text-gray-500 line-clamp-2">
                {selectedTemplate.message}
              </p>
              <div className="mt-2 flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="text-gray-600">
                  Target: {selectedTemplate.group?.groupName || "Unknown Group"}
                </span>
              </div>
            </div>

            {/* Send Now / Schedule toggle */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => setSendMode("now")}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                  sendMode === "now"
                    ? "bg-green-50 border-green-300 text-green-700"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Send className="w-4 h-4" />
                Send Now
              </button>
              <button
                type="button"
                onClick={() => setSendMode("schedule")}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                  sendMode === "schedule"
                    ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Clock className="w-4 h-4" />
                Schedule
              </button>
            </div>

            {sendMode === "schedule" ? (
              <div className="mb-4">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Send at
                </label>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  min={new Date(Date.now() + 60 * 1000).toISOString().slice(0, 16)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 text-sm"
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Notification will be sent automatically at this time.
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500 mb-4">
                This will send a push notification to all users in the selected
                group. This action cannot be undone.
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowConfirm(false);
                  setSelectedTemplate(null);
                }}
                disabled={scheduling}
                className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              {sendMode === "now" ? (
                <button
                  onClick={sendNotification}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send Now
                </button>
              ) : (
                <button
                  onClick={scheduleNotification}
                  disabled={scheduling || !scheduleAt}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {scheduling ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  {scheduling ? "Scheduling..." : "Schedule"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
