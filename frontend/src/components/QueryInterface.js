// frontend/src/components/QueryInterface.js
import React, { useState, useEffect } from 'react';
import { Search, Send, MessageCircle, Loader } from 'lucide-react';

const QueryInterface = ({ onQuery, collections, currentCollection, loading }) => {
  const [question, setQuestion] = useState('');
  const [selectedCollection, setSelectedCollection] = useState(currentCollection || 'default');
  const [queryHistory, setQueryHistory] = useState([]);

  useEffect(() => {
    setSelectedCollection(currentCollection || 'default');
  }, [currentCollection]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!question.trim() || loading) return;

    const queryData = {
      question: question.trim(),
      collection: selectedCollection,
      timestamp: new Date().toISOString()
    };

    // Add to history
    setQueryHistory(prev => [queryData, ...prev.slice(0, 4)]); // Keep last 5 queries

    try {
      await onQuery(question.trim(), selectedCollection);
      setQuestion(''); // Clear input on success
    } catch (error) {
      console.error('Query failed:', error);
    }
  };

  const handleQuickQuery = (quickQuestion) => {
    setQuestion(quickQuestion);
  };

  const quickQuestions = [
    "What is the main topic of this document?",
    "Can you summarize the key points?",
    "What are the important dates mentioned?",
    "Who are the main people or organizations mentioned?",
    "What are the next steps or action items?"
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <MessageCircle className="h-6 w-6 text-blue-600 mr-2" />
          <h2 className="text-xl font-semibold text-gray-900">Ask a Question</h2>
        </div>
        
        {collections.length > 0 && (
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Collection:</label>
            <select
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {collections.map((collection) => (
                <option key={collection} value={collection}>
                  {collection}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Query Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask any question about your documents..."
            rows={3}
            className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            disabled={loading}
          />
          
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            <button
              type="submit"
              disabled={!question.trim() || loading || collections.length === 0}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="ml-2">
                {loading ? 'Searching...' : 'Ask'}
              </span>
            </button>
          </div>
        </div>

        {/* Character count */}
        <div className="text-right">
          <span className={`text-xs ${question.length > 500 ? 'text-red-500' : 'text-gray-500'}`}>
            {question.length}/500 characters
          </span>
        </div>
      </form>

      {/* No Documents Warning */}
      {collections.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <MessageCircle className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                No Documents Available
              </h3>
              <p className="mt-1 text-sm text-yellow-700">
                Please upload some documents first to start asking questions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Questions */}
      {collections.length > 0 && !loading && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Quick Questions:</h3>
          <div className="grid grid-cols-1 gap-2">
            {quickQuestions.map((quickQuestion, index) => (
              <button
                key={index}
                onClick={() => handleQuickQuery(quickQuestion)}
                className="text-left px-3 py-2 text-sm text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              >
                {quickQuestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Query History */}
      {queryHistory.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Recent Questions:</h3>
          <div className="space-y-2">
            {queryHistory.map((query, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-md"
              >
                <button
                  onClick={() => handleQuickQuery(query.question)}
                  className="flex-1 text-left text-sm text-gray-700 hover:text-blue-600 truncate"
                >
                  {query.question}
                </button>
                <span className="text-xs text-gray-400 ml-2">
                  {query.collection}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryInterface;
