import { useEffect, useState } from "react";
import axiosClient from "../../api/axiosClient";
import { ShieldCheck, Search, User, Activity } from "lucide-react";

interface AuditLog {
  id: number;
  username: string;
  action: string;
  module: string;
  recordId: number;
  oldValues: string;
  newValues: string;
  loggedAt: string;
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    axiosClient.get("/audit-logs")
      .then(res => setLogs(res.data))
      .catch(err => console.error("Failed to load logs", err))
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = logs.filter(log => 
    log.username?.toLowerCase().includes(search.toLowerCase()) ||
    log.action?.toLowerCase().includes(search.toLowerCase()) ||
    log.module?.toLowerCase().includes(search.toLowerCase())
  );

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE': return 'bg-green-100 text-green-700';
      case 'UPDATE': return 'bg-blue-100 text-blue-700';
      case 'DELETE': return 'bg-red-100 text-red-700';
      case 'RESIGN': return 'bg-orange-100 text-orange-700';
      case 'REJOIN': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-indigo-600" /> System Audit Logs
        </h1>
        <p className="text-gray-500 text-sm mt-1">Track all system activities and changes</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search by user, action, or module..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>
          <span className="text-sm font-medium text-gray-600">
            Total Logs: <span className="text-indigo-600 font-bold">{filteredLogs.length}</span>
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-10 text-gray-500">Loading logs...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Activity className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No audit logs found.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-4 font-semibold">Date & Time</th>
                  <th className="p-4 font-semibold">User</th>
                  <th className="p-4 font-semibold">Action</th>
                  <th className="p-4 font-semibold">Module</th>
                  <th className="p-4 font-semibold">Record ID</th>
                  <th className="p-4 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="p-4 text-gray-600">
                      {new Date(log.loggedAt).toLocaleString()}
                    </td>
                    <td className="p-4 font-medium flex items-center gap-2">
                      <User size={16} className="text-gray-400"/>
                      {log.username || 'SYSTEM'}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-gray-700">{log.module}</td>
                    <td className="p-4 text-gray-500 font-mono">#{log.recordId}</td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1.5 max-w-md">
                        {/* Old Value (කලින් තිබ්බ දේ) */}
                        {log.oldValues && (
                          <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-1 rounded w-max truncate" title={log.oldValues}>
                            Old: {log.oldValues}
                          </span>
                        )}
                        
                        {/* New Value (අලුතෙන් කරපු දේ) */}
                        {log.newValues && (
                          <span className="text-xs font-medium text-slate-800 bg-green-50 text-green-700 border border-green-200 px-2 py-1.5 rounded-md truncate" title={log.newValues}>
                            {log.newValues}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}