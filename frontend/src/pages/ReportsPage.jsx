import { useState } from 'react';
import { FileText, Download, Calendar } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

const ReportsPage = () => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [generating, setGenerating] = useState(null);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const handleDownload = async (format) => {
    setGenerating(format);
    try {
      const response = await api.get(`/reports/monthly/${year}/${month}/${format}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      const filename = `financial_report_${year}_${String(month).padStart(2, '0')}.${format === 'excel' ? 'xlsx' : format}`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Report downloaded successfully`);
    } catch (error) {
      toast.error('Failed to download report');
    } finally {
      setGenerating(null);
    }
  };

  const formatOptions = [
    { value: 'pdf', label: 'PDF Report', icon: FileText, color: 'bg-red-600', hoverColor: 'hover:bg-red-700' },
    { value: 'excel', label: 'Excel Report', icon: FileText, color: 'bg-green-600', hoverColor: 'hover:bg-green-700' },
    { value: 'csv', label: 'CSV Export', icon: FileText, color: 'bg-blue-600', hoverColor: 'hover:bg-blue-700' }
  ];

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Monthly Reports</h1>

      {/* Date Selection */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
        <h2 className="text-lg font-semibold mb-4">Select Period</h2>
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
            <select
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Report Options */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
        <h2 className="text-lg font-semibold mb-4">Download Report</h2>
        <p className="text-gray-600 mb-6">
          Generate a comprehensive financial report for {months.find(m => m.value === month)?.label} {year} 
          including income, expenses, budget performance, and financial health score.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {formatOptions.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                onClick={() => handleDownload(option.value)}
                disabled={generating !== null}
                className={`flex items-center justify-center gap-3 ${option.color} ${option.hoverColor} text-white px-6 py-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
              >
                {generating === option.value ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Icon size={20} />
                    <Download size={20} />
                    <span>{option.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Report Information */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h2 className="text-lg font-semibold mb-4">Report Contents</h2>
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Calendar className="text-blue-600 mt-1" size={20} />
            <div>
              <h3 className="font-medium text-gray-900">Income vs Expenses</h3>
              <p className="text-sm text-gray-600">Summary of total income, expenses, and net savings for the selected period.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="text-blue-600 mt-1" size={20} />
            <div>
              <h3 className="font-medium text-gray-900">Transaction Details</h3>
              <p className="text-sm text-gray-600">Complete list of all transactions with dates, merchants, categories, and amounts.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="text-blue-600 mt-1" size={20} />
            <div>
              <h3 className="font-medium text-gray-900">Budget Performance</h3>
              <p className="text-sm text-gray-600">Comparison of budget limits vs actual spending by category with status indicators.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="text-blue-600 mt-1" size={20} />
            <div>
              <h3 className="font-medium text-gray-900">Financial Health Score</h3>
              <p className="text-sm text-gray-600">Overall financial health score and component metrics for the period.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
