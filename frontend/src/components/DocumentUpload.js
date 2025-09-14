// frontend/src/components/DocumentUpload.js
import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, CheckCircle, AlertCircle, Loader } from 'lucide-react';

const DocumentUpload = ({ onUpload, collections, currentCollection, loading }) => {
  const [selectedCollection, setSelectedCollection] = useState(currentCollection || 'default');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const collectionName = showNewCollection ? newCollectionName : selectedCollection;
    
    if (!collectionName.trim()) {
      setUploadStatus({ type: 'error', message: 'Please provide a collection name' });
      return;
    }

    setUploadStatus({ type: 'uploading', message: 'Uploading document...' });
    
    try {
      await onUpload(file, collectionName.trim());
      setUploadStatus({ 
        type: 'success', 
        message: `Document "${file.name}" uploaded successfully!` 
      });
      
      // Reset form
      if (showNewCollection) {
        setNewCollectionName('');
        setShowNewCollection(false);
      }
      
      // Clear status after 3 seconds
      setTimeout(() => setUploadStatus(null), 3000);
    } catch (error) {
      setUploadStatus({ 
        type: 'error', 
        message: `Upload failed: ${error.message}` 
      });
    }
  }, [onUpload, selectedCollection, newCollectionName, showNewCollection]);

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: false,
    disabled: loading
  });

  return (
    <div className="space-y-4">
      {/* Collection Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Collection
        </label>
        
        <div className="space-y-3">
          {/* Existing Collections */}
          {collections.length > 0 && (
            <div>
              <select
                value={showNewCollection ? '' : selectedCollection}
                onChange={(e) => {
                  setSelectedCollection(e.target.value);
                  setShowNewCollection(false);
                }}
                disabled={showNewCollection}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {collections.map((collection) => (
                  <option key={collection} value={collection}>
                    {collection}
                  </option>
                ))}
              </select>
            </div>
          )}
          
          {/* New Collection Toggle */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setShowNewCollection(!showNewCollection)}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              {showNewCollection ? '← Use existing collection' : '+ Create new collection'}
            </button>
          </div>
          
          {/* New Collection Input */}
          {showNewCollection && (
            <div>
              <input
                type="text"
                placeholder="Enter new collection name"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
        </div>
      </div>

      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-400 bg-blue-50'
            : loading
            ? 'border-gray-200 bg-gray-50 cursor-not-allowed'
            : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
        }`}
      >
        <input {...getInputProps()} />
        
        <div className="space-y-3">
          {loading ? (
            <Loader className="h-12 w-12 text-blue-500 mx-auto animate-spin" />
          ) : (
            <Upload className="h-12 w-12 text-gray-400 mx-auto" />
          )}
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              {loading
                ? 'Processing document...'
                : isDragActive
                ? 'Drop the file here'
                : 'Upload a document'
              }
            </p>
            <p className="text-sm text-gray-500 mt-1">
              {loading
                ? 'Please wait while we process your document'
                : 'Drag and drop or click to select (PDF, DOCX, TXT)'
              }
            </p>
          </div>
          
          {acceptedFiles.length > 0 && !loading && (
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <File className="h-4 w-4" />
              <span>{acceptedFiles[0].name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Upload Status */}
      {uploadStatus && (
        <div className={`flex items-center space-x-2 p-3 rounded-md ${
          uploadStatus.type === 'success'
            ? 'bg-green-50 text-green-700'
            : uploadStatus.type === 'error'
            ? 'bg-red-50 text-red-700'
            : 'bg-blue-50 text-blue-700'
        }`}>
          {uploadStatus.type === 'success' && <CheckCircle className="h-5 w-5" />}
          {uploadStatus.type === 'error' && <AlertCircle className="h-5 w-5" />}
          {uploadStatus.type === 'uploading' && <Loader className="h-5 w-5 animate-spin" />}
          <span className="text-sm font-medium">{uploadStatus.message}</span>
        </div>
      )}

      {/* Supported Formats */}
      <div className="text-xs text-gray-500">
        <p>Supported formats: PDF, Word documents (DOCX), Text files (TXT)</p>
        <p>Maximum file size: 10MB</p>
      </div>
    </div>
  );
};

export default DocumentUpload;
