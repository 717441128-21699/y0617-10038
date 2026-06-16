import { Lock, UserCheck, Shield, FileText } from 'lucide-react';
import { Card } from '../components/ui/Table';

export default function Forbidden() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="relative inline-block mb-8">
          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-red-100 to-orange-100 flex items-center justify-center mx-auto">
            <Lock size={60} className="text-red-500" />
          </div>
          <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-yellow-100/60 flex items-center justify-center animate-bounce">
            <Shield size={24} className="text-yellow-500" />
          </div>
        </div>

        <h1 className="text-5xl font-bold text-gray-800 mb-4">403</h1>
        <h2 className="text-xl font-semibold text-gray-700 mb-2">访问被拒绝</h2>
        <p className="text-gray-500 mb-8">
          抱歉，您没有权限访问此页面。请联系管理员获取相应权限。
        </p>

        <div className="flex items-center justify-center gap-6 text-sm text-gray-400 mb-8">
          <div className="flex items-center gap-1.5">
            <UserCheck size={16} />
            <span>检查账号权限</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FileText size={16} />
            <span>查看权限说明</span>
          </div>
        </div>

        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#0ea5e9] text-white rounded-lg font-medium hover:bg-[#0284c7] transition-colors shadow-lg shadow-sky-500/25"
        >
          返回上一页
        </button>
      </div>
    </div>
  );
}
