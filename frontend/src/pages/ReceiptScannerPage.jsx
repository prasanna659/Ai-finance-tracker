import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, FileText, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

const ReceiptScannerPage = () => {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState(null);

  const { data: receipts, isLoading } = useQuery({
    queryKey: ['receipts'],
    queryFn: () => api.get('/receipts').then(res => res.data)
  });

  const uploadMutation = useMutation({
    mutationFn: (formData) => {
      const data = new FormData();
      data.append('file', formData.file);
      return api.post('/receipts/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['receipts']);
      setSelectedFile(null);
      toast.success('Receipt uploaded and processed successfully');
    },
    onError: () => {
      toast.error('Failed to upload receipt');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/receipts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['receipts']);
      toast.success('Receipt deleted');
    },
    onError: () => {
      toast.error('Failed to delete receipt');
    }
  });

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate({ file: selectedFile });
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this receipt?')) {
      deleteMutation.mutate(id);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PROCESSED':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'FAILED':
        return <XCircle className="text-red-600" size={20} />;
      case 'PENDING':
        return <Clock className="text-yellow-600" size={20} />;
      default:
        return null;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'PROCESSED':
        return 'Processed';
      case 'FAILED':
        return 'Failed';
      case 'PENDING':
        return 'Pending';
      default:
        return status;
    }
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Receipt Scanner</h1>

      {/* Upload Section */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
        <h2 className="text-lg font-semibold mb-4">Upload Receipt</h2>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <input
            type="file"
            id="receipt-upload"
            className="hidden"
            accept="image/*,.pdf"
            onChange={handleFileSelect}
          />
          <label
            htmlFor="receipt-upload"
            className="cursor-pointer flex flex-col items-center"
          >
            <Upload className="text-gray-400 mb-2" size={48} />
            <p className="text-gray-600 mb-2">
              {selectedFile ? selectedFile.name : 'Click to upload or drag and drop'}
            </p>
            <p className="text-sm text-gray-400">
              PNG, JPG, PDF up to 50MB
            </p>
          </label>
        </div>
        {selectedFile && (
          <div className="mt-4 flex gap-3">
            <button
              onClick={handleUpload}
              disabled={uploadMutation.isPending}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {uploadMutation.isPending ? 'Processing...' : 'Upload & Scan'}
            </button>
            <button
              onClick={() => setSelectedFile(null)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Receipts List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Scanned Receipts</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {receipts?.map((receipt) => (
            <div key={receipt.id} className="p-6 hover:bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <FileText className="text-blue-600" size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-gray-900">{receipt.fileName}</h3>
                      {getStatusIcon(receipt.scanStatus)}
                    </div>
                    <p className="text-sm text-gray-500 mb-2">
                      {getStatusText(receipt.scanStatus)} • {new Date(receipt.createdAt).toLocaleDateString()}
                    </p>
                    
                    {receipt.scanStatus === 'PROCESSED' && (
                      <div className="bg-gray-50 rounded-lg p-4 mt-2">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                          {receipt.extractedMerchant && (
                            <div>
                              <span className="text-gray-500">Merchant:</span>
                              <span className="ml-2 font-medium">{receipt.extractedMerchant}</span>
                            </div>
                          )}
                          {receipt.extractedAmount && (
                            <div>
                              <span className="text-gray-500">Amount:</span>
                              <span className="ml-2 font-medium">₹{receipt.extractedAmount}</span>
                            </div>
                          )}
                          {receipt.extractedDate && (
                            <div>
                              <span className="text-gray-500">Date:</span>
                              <span className="ml-2 font-medium">{receipt.extractedDate}</span>
                            </div>
                          )}
                          {receipt.extractedCategory && (
                            <div>
                              <span className="text-gray-500">Category:</span>
                              <span className="ml-2 font-medium">{receipt.extractedCategory}</span>
                            </div>
                          )}
                          {receipt.extractedTax && (
                            <div>
                              <span className="text-gray-500">Tax:</span>
                              <span className="ml-2 font-medium">₹{receipt.extractedTax}</span>
                            </div>
                          )}
                          {receipt.extractedPaymentMethod && (
                            <div>
                              <span className="text-gray-500">Payment:</span>
                              <span className="ml-2 font-medium">{receipt.extractedPaymentMethod}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {receipt.scanStatus === 'FAILED' && (
                      <div className="bg-red-50 text-red-700 rounded-lg p-3 mt-2 text-sm">
                        Failed to process receipt. Please try uploading a clearer image.
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(receipt.id)}
                  className="text-red-600 hover:text-red-800 p-2"
                  title="Delete receipt"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}
          {receipts?.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No receipts scanned yet. Upload your first receipt to get started.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReceiptScannerPage;
