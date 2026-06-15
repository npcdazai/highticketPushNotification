import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  DollarSign,
  Filter,
  RotateCcw,
  Search,
  CheckSquare,
  Loader2,
  Copy,
  Check,
} from "lucide-react";
import { getGroup, getAppLeadTracker, addGroupUsers } from "../../lib/pushApi";
import { maskPhone } from "../../lib/maskPhone";

// --- Helpers ---
const normalizeGender = (gender) => {
  if (!gender) return "";
  const g = gender.toString().trim().toLowerCase();
  if (g === "m" || g === "male") return "male";
  if (g === "f" || g === "female") return "female";
  return "other";
};

const normalizeDOB = (dob) => {
  if (!dob) return "";
  const date = new Date(dob);
  if (isNaN(date.getTime())) return "";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy}`;
};

const calculateAge = (dob) => {
  if (!dob) return null;
  const parts = dob.split("-"); // dd-mm-yyyy
  const birthDate = new Date(parts[2], parts[1] - 1, parts[0]);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
};

export default function GroupMembersPicker({ settings, groupId, name, onDone, onCancel }) {
  const [title, setTitle] = useState(name || "");

  // Table & Selection states
  const [data, setData] = useState([]);
  const [totalDataCount, setTotalDataCount] = useState(0);
  const [selectedUsers, setSelectedUsers] = useState([]); // Array of IDs
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  // Filter & UI States
  const [searchTerm, setSearchTerm] = useState("");
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [filters, setFilters] = useState({ gender: "", minAge: "", maxAge: "", minIncome: "", maxIncome: "", fromDate: "", toDate: "" });
  const [mode, setMode] = useState("pending"); // 'pending' | 'completed'
  const [stage, setStage] = useState(""); // funnel stage filter

  const fetchSeqRef = useRef(0);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [copiedToken, setCopiedToken] = useState(null);

  // --- Fetch group members and PRE-SELECT ---
  const fetchSingleGroup = async () => {
    try {
      const group = await getGroup(settings, groupId);
      if (group) {
        setSelectedUsers((group.members || []).map((m) => m.id));
        if (group.name) setTitle(group.name);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load group");
    }
  };

  // --- Fetch leads (App Lead Tracker) ---
  const fetchLeads = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    try {
      setLoading(true);
      const apiFilters = { mode };
      if (stage) apiFilters.stage = stage;
      if (filters.gender) apiFilters.gender = filters.gender;
      if (filters.fromDate) apiFilters.fromDate = filters.fromDate;
      if (filters.toDate) apiFilters.toDate = filters.toDate;
      if (filters.minIncome) apiFilters.minIncome = Number(filters.minIncome);
      if (filters.maxIncome) apiFilters.maxIncome = Number(filters.maxIncome);
      if (searchTerm) apiFilters.search = searchTerm;

      const { rows, total } = await getAppLeadTracker(
        settings,
        pagination.pageIndex + 1,
        pagination.pageSize,
        apiFilters
      );
      if (seq !== fetchSeqRef.current) return; // stale

      const formattedRows = rows.map((u) => {
        const dob = normalizeDOB(u.date_of_birth);
        const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim();
        return {
          id: u.id,
          phoneNumber: u.phone,
          firstName: fullName || u.first_name || "",
          emailAddress: u.email,
          gender: normalizeGender(u.gender).toUpperCase(),
          dateOfBirth: dob || "N/A",
          age: calculateAge(dob),
          monthlyIncome: u.monthly_income,
          cleanIncome: u.monthly_income
            ? Number(u.monthly_income.toString().replace(/[^0-9.-]+/g, ""))
            : 0,
          createdAt: u.created_at,
          fcmToken: u.fcm_token || null,
        };
      });
      setData(formattedRows);
      setTotalDataCount(total);
    } catch (err) {
      toast.error(err.message || "Failed to load leads");
    } finally {
      if (seq === fetchSeqRef.current) setLoading(false);
    }
  }, [settings, pagination.pageIndex, pagination.pageSize, mode, stage, filters.gender, filters.fromDate, filters.toDate, filters.minIncome, filters.maxIncome, searchTerm]);

  useEffect(() => { fetchSingleGroup(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [groupId]);
  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  // --- Filtered Data (client-side, over current page) ---
  const filteredData = useMemo(() => {
    return data.filter((user) => {
      if (showSelectedOnly && !selectedUsers.includes(user.id)) return false;
      const s = `${user.firstName} ${user.emailAddress} ${user.phoneNumber}`.toLowerCase();
      if (searchTerm && !s.includes(searchTerm.toLowerCase())) return false;
      if (filters.gender && normalizeGender(user.gender) !== filters.gender) return false;
      if (filters.minAge && user.age < Number(filters.minAge)) return false;
      if (filters.maxAge && user.age > Number(filters.maxAge)) return false;
      if (filters.minIncome && user.cleanIncome < Number(filters.minIncome)) return false;
      if (filters.maxIncome && user.cleanIncome > Number(filters.maxIncome)) return false;
      if (filters.fromDate || filters.toDate) {
        const userDate = new Date(user.createdAt);
        if (filters.fromDate && userDate < new Date(filters.fromDate)) return false;
        if (filters.toDate && userDate > new Date(filters.toDate)) return false;
      }
      return true;
    });
  }, [data, filters, searchTerm, showSelectedOnly, selectedUsers]);

  const toggleUser = (id) => {
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const pageIds = filteredData.map((u) => u.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedUsers.includes(id));
  const togglePage = () => {
    setSelectedUsers((prev) =>
      allPageSelected
        ? prev.filter((id) => !pageIds.includes(id))
        : [...new Set([...prev, ...pageIds])]
    );
  };

  const copyToken = async (token, userId, e) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(token);
    setCopiedToken(userId);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const onSubmit = async () => {
    setSaving(true);
    try {
      const body = await addGroupUsers(settings, {
        title,
        groupId: parseInt(groupId),
        userIds: selectedUsers,
      });
      if (body?.success || body?.data?.success) {
        toast.success("Group members updated");
        onDone();
      } else {
        toast.error("Failed to add users.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to add users.");
    }
    setSaving(false);
  };

  const totalPages = Math.max(1, Math.ceil(totalDataCount / pagination.pageSize));

  return (
    <div className="space-y-4">
      <button
        onClick={onCancel}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back to groups
      </button>

      {/* Header Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="w-full sm:w-1/2">
          <label className="text-xs font-bold text-gray-500 uppercase">Group Title</label>
          <input
            value={title}
            className="w-full border-b py-1 text-lg font-bold outline-none bg-transparent"
            readOnly
          />
          <p className="text-blue-600 text-sm mt-1 font-bold">
            {selectedUsers.length} Users Selected
          </p>
        </div>
        <button
          onClick={onSubmit}
          className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg transition-all active:scale-95 disabled:bg-gray-300 flex items-center gap-2"
          disabled={!selectedUsers.length || saving}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Update Group Members
        </button>
      </div>

      {/* Filters Section */}
      <div className="bg-white p-4 rounded-xl shadow-sm border">
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowSelectedOnly(!showSelectedOnly)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold transition-all ${showSelectedOnly ? "bg-purple-600 text-white border-purple-600" : "bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            <CheckSquare size={18} /> {showSelectedOnly ? "Viewing Selected" : "Show Selected Only"}
          </button>
        </div>

        <div className="flex flex-wrap gap-3 items-center pt-4 border-t">
          {/* Pending / Completed mode toggle */}
          <div className="inline-flex items-center bg-gray-100 rounded-lg p-1 border border-gray-200">
            <button
              type="button"
              onClick={() => { setMode("pending"); setStage(""); }}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${mode === "pending" ? "bg-white text-rose-700 shadow-sm border border-rose-200" : "text-gray-500 hover:text-gray-700"}`}
              title="Users who have NOT completed this step"
            >
              Pending
            </button>
            <button
              type="button"
              onClick={() => { setMode("completed"); setStage(""); }}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${mode === "completed" ? "bg-white text-emerald-700 shadow-sm border border-emerald-200" : "text-gray-500 hover:text-gray-700"}`}
              title="Users who HAVE completed this step"
            >
              Completed
            </button>
          </div>

          {/* Funnel Stage filter */}
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="border border-gray-200 px-3 py-2 rounded-lg bg-white text-xs font-bold text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            title="Funnel stage"
          >
            <option value="">All Stages</option>
            <option value="registered_only">Registered</option>
            <option value="otp_verified">OTP Verified</option>
            <option value="form_submitted">Form Submitted</option>
            <option value="got_offer">Got Offer</option>
            <option value="lender_clicked">Lender Clicked</option>
            <option value="credit_card_clicked">Credit Card</option>
          </select>

          {/* Gender Toggle */}
          <div className="flex bg-gray-100 p-1 rounded-lg">
            {["all", "male", "female"].map((g) => (
              <button
                key={g}
                onClick={() => setFilters({ ...filters, gender: g === "all" ? "" : g })}
                className={`px-5 py-1.5 text-xs font-bold rounded-md capitalize transition-all ${((g === "all" && !filters.gender) || filters.gender === g) ? "bg-white text-blue-600 shadow-sm" : "text-gray-500"}`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Registration Date Filter */}
          <div className="relative">
            <button onClick={() => setOpenDropdown(openDropdown === "date" ? null : "date")} className="border px-3 py-2 rounded-lg bg-white text-xs font-bold flex items-center gap-2">
              <Calendar size={14} className="text-blue-500" /> Date Range <ChevronDown size={14} />
            </button>
            {openDropdown === "date" && (
              <div className="absolute top-full left-0 z-50 bg-white border p-4 shadow-xl rounded-xl mt-2 w-64">
                <p className="text-[10px] font-bold text-gray-400 mb-2 uppercase">Created Between</p>
                <input type="date" className="w-full border p-2 rounded mb-2 text-sm" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} />
                <input type="date" className="w-full border p-2 rounded text-sm" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} />
                <button onClick={() => setOpenDropdown(null)} className="w-full bg-blue-600 text-white py-2 mt-3 rounded font-bold text-xs">Done</button>
              </div>
            )}
          </div>

          {/* Age Filter Dropdown */}
          <div className="relative">
            <button onClick={() => setOpenDropdown(openDropdown === "age" ? null : "age")} className="border px-4 py-2 rounded-lg bg-white text-xs font-bold flex items-center gap-2 border-gray-200">
              <Filter size={14} className="text-green-500" /> Age Range <ChevronDown size={14} />
            </button>
            {openDropdown === "age" && (
              <div className="absolute top-full left-0 z-50 bg-white border p-4 shadow-xl rounded-xl mt-2 w-48">
                <input type="number" placeholder="Min" className="w-full border p-2 rounded mb-2" value={filters.minAge} onChange={(e) => setFilters({ ...filters, minAge: e.target.value })} />
                <input type="number" placeholder="Max" className="w-full border p-2 rounded mb-2" value={filters.maxAge} onChange={(e) => setFilters({ ...filters, maxAge: e.target.value })} />
                <button onClick={() => setOpenDropdown(null)} className="w-full bg-blue-600 text-white py-2 rounded font-bold text-xs">Apply</button>
              </div>
            )}
          </div>

          {/* Income Filter */}
          <div className="relative">
            <button onClick={() => setOpenDropdown(openDropdown === "income" ? null : "income")} className="border px-3 py-2 rounded-lg bg-white text-xs font-bold flex items-center gap-2">
              <DollarSign size={14} className="text-yellow-600" /> Income <ChevronDown size={14} />
            </button>
            {openDropdown === "income" && (
              <div className="absolute top-full left-0 z-50 bg-white border p-4 shadow-xl rounded-xl mt-2 w-52">
                <input type="number" placeholder="Min Income" className="w-full border p-2 rounded mb-2" value={filters.minIncome} onChange={(e) => setFilters({ ...filters, minIncome: e.target.value })} />
                <input type="number" placeholder="Max Income" className="w-full border p-2 rounded text-sm" value={filters.maxIncome} onChange={(e) => setFilters({ ...filters, maxIncome: e.target.value })} />
                <button onClick={() => setOpenDropdown(null)} className="w-full bg-blue-600 text-white py-2 mt-3 rounded font-bold text-xs">Done</button>
              </div>
            )}
          </div>

          <button
            onClick={() => { setFilters({ gender: "", minAge: "", maxAge: "", minIncome: "", maxIncome: "", fromDate: "", toDate: "" }); setSearchTerm(""); setShowSelectedOnly(false); setStage(""); setMode("pending"); }}
            className="text-xs font-bold text-red-500 ml-auto flex items-center gap-1 hover:bg-red-50 p-2 rounded-lg transition-all"
          >
            <RotateCcw size={14} /> RESET
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Leads Database</h3>
          <span className="text-sm text-gray-500">{totalDataCount.toLocaleString()} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input type="checkbox" checked={allPageSelected} onChange={togglePage} className="cursor-pointer" />
                </th>
                <th className="px-4 py-3 text-left">Number</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Gender</th>
                <th className="px-4 py-3 text-left">DOB</th>
                <th className="px-4 py-3 text-left">Income</th>
                <th className="px-4 py-3 text-left">Created</th>
                <th className="px-4 py-3 text-left">FCM Token</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-500">No leads found</td>
                </tr>
              ) : (
                filteredData.map((user) => {
                  const selected = selectedUsers.includes(user.id);
                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-gray-50 cursor-pointer ${selected ? "bg-blue-50/50" : ""}`}
                      onClick={() => toggleUser(user.id)}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleUser(user.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">{maskPhone(user.phoneNumber) || "N/A"}</td>
                      <td className="px-4 py-3">{user.firstName}</td>
                      <td className="px-4 py-3">{user.emailAddress}</td>
                      <td className="px-4 py-3">{user.gender}</td>
                      <td className="px-4 py-3">{user.dateOfBirth}</td>
                      <td className="px-4 py-3">{user.monthlyIncome}</td>
                      <td className="px-4 py-3">{user.createdAt}</td>
                      <td className="px-4 py-3">
                        {user.fcmToken ? (
                          <div className="flex items-center gap-2">
                            <span className="text-green-600 text-xs font-medium">✓ Has Token</span>
                            <button
                              onClick={(e) => copyToken(user.fcmToken, user.id, e)}
                              className="p-1 hover:bg-gray-100 rounded transition-all"
                              title="Copy FCM Token"
                            >
                              {copiedToken === user.id ? (
                                <Check size={14} className="text-green-500" />
                              ) : (
                                <Copy size={14} className="text-gray-400 hover:text-blue-500" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">No Token</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">Rows:</span>
            <select
              value={pagination.pageSize}
              onChange={(e) => setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })}
              className="border border-gray-200 rounded-lg px-2 py-1"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-gray-500">
              Page {pagination.pageIndex + 1} of {totalPages}
            </span>
            <button
              onClick={() => setPagination((p) => ({ ...p, pageIndex: Math.max(0, p.pageIndex - 1) }))}
              disabled={pagination.pageIndex === 0}
              className="px-3 py-1 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Prev
            </button>
            <button
              onClick={() => setPagination((p) => ({ ...p, pageIndex: Math.min(totalPages - 1, p.pageIndex + 1) }))}
              disabled={pagination.pageIndex >= totalPages - 1}
              className="px-3 py-1 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
