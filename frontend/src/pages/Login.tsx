import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { Lock, User, Building2, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null); // 🆕 Logo State

  // 🆕 1. පිටුව Load වෙද්දී Company ලෝගෝ එක ගන්නවා
  useEffect(() => {
    // ඔයාගේ Backend එකේ Public endpoint එකක් තියෙනවා නම් (උදා: default company එකේ ලෝගෝ එක)
    axiosClient.get('/organization/companies')
      .then(res => {
        if (res.data && res.data.length > 0 && res.data[0].logoUrl) {
          setLogoUrl(res.data[0].logoUrl);
        }
      })
      .catch(() => console.log("No public logo available")); 
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await axiosClient.post('/auth/login', {
        username,
        password,
      });

      const { token, username: userName, email, roles, permissions, employeeId } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({ username: userName, email, roles, employeeId }));
      localStorage.setItem('permissions', JSON.stringify(permissions));

      // 🆕 2. Mobile ද Desktop ද කියලා බලලා අදාළ තැනට යවනවා
      if (window.innerWidth < 768) {
        navigate('/m-dashboard'); // Mobile Dashboard එක
      } else {
        navigate('/dashboard');   // Desktop Dashboard එක
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 p-4 sm:p-6 relative overflow-hidden">
      
      {/* Decorative Background Shapes */}
      <div className="absolute top-[-10%] left-[-10%] w-64 sm:w-96 h-64 sm:h-96 bg-indigo-500/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-64 sm:w-96 h-64 sm:h-96 bg-blue-500/20 rounded-full blur-3xl"></div>

      <div className="w-full max-w-[400px] relative z-10 animate-in zoom-in-95 duration-500">
        
        {/* 🆕 Logo & Title (Dynamic Logo) */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl mb-4 p-2 overflow-hidden">
            {logoUrl ? (
              <img 
                src={`http://localhost:8080${logoUrl}`} 
                alt="Company Logo" 
                className="h-full w-full object-contain drop-shadow-md" 
              />
            ) : (
              <Building2 className="h-10 w-10 text-white" />
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">HRM System</h1>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1 uppercase tracking-widest">Enterprise Edition</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-slate-100">
          
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-slate-800">Welcome Back</h2>
            <p className="text-sm text-slate-500 mt-1">Please sign in to your account</p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium mb-5 flex items-center gap-2 animate-in slide-in-from-top-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Username</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-slate-50/50 focus:bg-white"
                  placeholder="Enter your username"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wide">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-slate-50/50 focus:bg-white"
                  placeholder="Enter your password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] sm:text-xs text-indigo-200/60 mt-8">
          &copy; {new Date().getFullYear()} HRM System. All rights reserved.
        </p>
      </div>
    </div>
  );
}