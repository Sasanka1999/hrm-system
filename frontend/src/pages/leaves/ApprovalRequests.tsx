import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { CheckCircle2, XCircle, UserCheck } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface ApprovalRequest {
  id: number;
  employeeName: string;
  empNo: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  reason: string;
  documentUrl: string | null;
  coverStatus: string;
  coveringPersonName: string | null;
}

export default function ApprovalRequests() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const confirm = useConfirm();

  const fetchRequests = () => {
    if (!user.employeeId) return;
    axiosClient.get(`/leaves/my-approvals/${user.employeeId}`)
      .then(res => {
        setRequests(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => { fetchRequests(); }, [user.employeeId]);

  const handleAction = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    const isConfirmed = await confirm({
      title: status === 'APPROVED' ? 'Approve Leave' : 'Reject Leave',
      message: `Are you sure you want to ${status.toLowerCase()} this leave request?`,
      confirmText: `Yes, ${status === 'APPROVED' ? 'Approve' : 'Reject'}`,
      type: status === 'APPROVED' ? 'info' : 'danger'
    });

    if (isConfirmed) {
      try {
        await axiosClient.put(`/leaves/${id}/reporting-approve`, {
          status,
          adminComment: null
        });
        fetchRequests();
      } catch (err) {
        alert('Error processing request');
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-indigo-100 rounded-lg">
          <UserCheck className="h-6 w-6 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Approval Requests</h1>
          <p className="text-gray-500 text-sm mt-1">Leaves from your team members waiting for your approval</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-500">Loading...</div>
      ) : requests.length === 0 ? (
        <div className="bg-white p-10 rounded-xl shadow-sm border text-center text-gray-500">
          No approval requests pending for you. 
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b text-sm text-gray-600">
                <th className="p-4">Employee</th>
                <th className="p-4">Type</th>
                <th className="p-4">Dates</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Cover Person</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="font-semibold text-gray-800">{req.employeeName}</div>
                    <div className="text-xs text-gray-500">{req.empNo}</div>
                  </td>
                  <td className="p-4 font-medium text-sm text-blue-700">{req.leaveType}</td>
                  <td className="p-4 text-sm">
                    <div className="font-medium">
                      {new Date(req.startDate).toLocaleDateString()}
                      {/* 🆕 Short Leave වෙලාවන් */}
                      {req.startTime && ` (${req.startTime.slice(0,5)} - ${req.endTime?.slice(0,5)})`}
                    </div>
                    {req.startDate !== req.endDate && (
                      <div className="text-gray-500">to {new Date(req.endDate).toLocaleDateString()}</div>
                    )}
                  </td>
                  <td className="p-4 text-sm text-gray-600 max-w-xs">{req.reason}</td>
                  <td className="p-4 text-xs">
                    <div className="text-gray-700">{req.coveringPersonName || 'None'}</div>
                    <div className="text-green-600 font-bold uppercase">{req.coverStatus}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => handleAction(req.id, 'APPROVED')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition" title="Approve">
                        <CheckCircle2 className="h-5 w-5" />
                      </button>
                      <button onClick={() => handleAction(req.id, 'REJECTED')} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition" title="Reject">
                        <XCircle className="h-5 w-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}