// frontend/src/App.js
import React, { useState, useEffect } from 'react';
import DocumentUpload from './components/DocumentUpload';
import QueryInterface from './components/QueryInterface';
import AnswerDisplay from './components/AnswerDisplay';
import { apiService } from './services/api';
import { FileText, MessageCircle, Database, AlertCircle } from 'lucide-react';
import './App.css';

function App() {
  const [collections, setCollections] = useState([]);
  const [currentCollection, setCurrentCollection] = useState('default');
  const [queryResult, setQueryResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);

  // Load collections on component mount
  useEffect(() => {
    loadCollections();
    checkSystemHealth();
  }, []);

  const loadCollections = async () => {
    try {
      const response = await apiService.getCollections();
      setCollections(response.collections || []);
      if (response.collections && response.collections.length > 0 && !response.collections.includes('default')) {
        setCurrentCollection(response.collections[0]);
      }
    } catch (err) {
      console.error('Failed to load collections:', err);
      setError('Failed to load collections');
    }
  };

  const checkSystemHealth = async () => {
    try {
      const health = await apiService.getHealth();
      setSystemHealth(health);
    } catch (err) {
      console.error('Health check failed:', err);
      setSystemHealth({ status: 'unhealthy', services: {} });
    }
  };

  const handleDocumentUpload = async (file, collectionName) => {
    setLoading(true);
    setError(null);
    
    try {
      await apiService.uploadDocument(file, collectionName);
      await loadCollections(); // Reload collections
      setCurrentCollection(collectionName);
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuery = async (question, collectionName) => {
    setLoading(true);
    setError(null);
    setQueryResult(null);
    
    try {
      const result = await apiService.queryDocuments(question, collectionName);
      setQueryResult(result);
    } catch (err) {
      setError(`Query failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCollection = async (collectionName) => {
    if (window.confirm(`Are you sure you want to delete collection "${collectionName}"?`)) {
      try {
        await apiService.deleteCollection(collectionName);
        await loadCollections();
        if (currentCollection === collectionName) {
          setCurrentCollection('default');
        }
      } catch (err) {
        setError(`Failed to delete collection: ${err.message}`);
      }
    }
  };

  const getHealthStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'degraded': return 'text-yellow-600';
      case 'unhealthy': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <MessageCircle className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Smart Support</h1>
                <p className="text-sm text-gray-600">Document Q&A System</p>
              </div>
            </div>
            
            {/* System Status */}
            <div className="flex items-center space-x-4">
              {systemHealth && (
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    systemHealth.status === 'healthy' ? 'bg-green-500' : 
                    systemHealth.status === 'degraded' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <span className={`text-sm font-medium ${getHealthStatusColor(systemHealth.status)}`}>
                    {systemHealth.status.charAt(0).toUpperCase() + systemHealth.status.slice(1)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-auto -mx-1.5 -my-1.5 text-red-400 hover:text-red-600"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel - Document Upload */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center mb-4">
                <FileText className="h-6 w-6 text-blue-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-900">Upload Documents</h2>
              </div>
              
              <DocumentUpload
                onUpload={handleDocumentUpload}
                collections={collections}
                currentCollection={currentCollection}
                loading={loading}
              />

              {/* Collections Management */}
              <div className="mt-8">
                <div className="flex items-center mb-4">
                  <Database className="h-6 w-6 text-blue-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Collections</h3>
                </div>
                
                <div className="space-y-2">
                  {collections.map((collection) => (
                    <div
                      key={collection}
                      className={`flex items-center justify-between p-3 rounded-md border ${
                        collection === currentCollection
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <span
                        className="cursor-pointer text-sm font-medium"
                        onClick={() => setCurrentCollection(collection)}
                      >
                        {collection}
                      </span>
                      {collection !== 'default' && (
                        <button
                          onClick={() => handleDeleteCollection(collection)}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  ))}
                  
                  {collections.length === 0 && (
                    <p className="text-gray-500 text-sm">No collections yet. Upload a document to get started!</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Query Interface and Results */}
          <div className="lg:col-span-2">
            <div className="space-y-6">
              {/* Query Interface */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <QueryInterface
                  onQuery={handleQuery}
                  collections={collections}
                  currentCollection={currentCollection}
                  loading={loading}
                />
              </div>

              {/* Results */}
              {queryResult && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <AnswerDisplay result={queryResult} />
                </div>
              )}

              {/* Welcome Message */}
              {!queryResult && !loading && (
                <div className="bg-white rounded-lg shadow-md p-8 text-center">
                  <MessageCircle className="h-16 w-16 text-blue-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Welcome to Smart Support!
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Upload your documents and start asking questions to get instant, intelligent answers 
                    from your knowledge base.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-500">
                    <div className="flex flex-col items-center">
                      <FileText className="h-8 w-8 text-blue-400 mb-2" />
                      <span>Upload PDF, DOCX, or TXT files</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <MessageCircle className="h-8 w-8 text-blue-400 mb-2" />
                      <span>Ask natural language questions</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <Database className="h-8 w-8 text-blue-400 mb-2" />
                      <span>Get answers with source references</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            <p>Smart Support Document Q&A System - Powered by AWS Bedrock & LangChain</p>
            <p className="mt-1">
              Status: 
              <span className={`ml-1 font-medium ${getHealthStatusColor(systemHealth?.status || 'unknown')}`}>
                {systemHealth?.status || 'Unknown'}
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
