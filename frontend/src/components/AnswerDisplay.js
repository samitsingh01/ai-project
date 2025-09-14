// frontend/src/components/AnswerDisplay.js
import React, { useState } from 'react';
import { CheckCircle, FileText, ChevronDown, ChevronUp, Copy, Star } from 'lucide-react';

const AnswerDisplay = ({ result }) => {
  const [showSources, setShowSources] = useState(true);
  const [copiedAnswer, setCopiedAnswer] = useState(false);

  const handleCopyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(result.answer);
      setCopiedAnswer(true);
      setTimeout(() => setCopiedAnswer(false), 2000);
    } catch (err) {
      console.error('Failed to copy answer:', err);
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBackground = (score) => {
    if (score >= 0.8) return 'bg-green-100';
    if (score >= 0.6) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const formatConfidence = (score) => {
    return `${Math.round(score * 100)}%`;
  };

  if (!result) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <CheckCircle className="h-6 w-6 text-green-600 mr-2" />
          <h2 className="text-xl font-semibold text-gray-900">Answer</h2>
        </div>
        
        {/* Confidence Score */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">Confidence:</span>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${getConfidenceBackground(result.confidence_score)} ${getConfidenceColor(result.confidence_score)}`}>
            <div className="flex items-center space-x-1">
              <Star className="h-4 w-4" />
              <span>{formatConfidence(result.confidence_score)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Answer Content */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                {result.answer}
              </p>
            </div>
          </div>
          
          <button
            onClick={handleCopyAnswer}
            className="ml-4 p-2 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md"
            title="Copy answer"
          >
            <Copy className="h-5 w-5" />
          </button>
        </div>
        
        {copiedAnswer && (
          <div className="mt-2 text-sm text-green-600 font-medium">
            Answer copied to clipboard!
          </div>
        )}
      </div>

      {/* Source Documents */}
      {result.source_documents && result.source_documents.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-blue-600" />
              Source Documents ({result.source_documents.length})
            </h3>
            
            <button
              onClick={() => setShowSources(!showSources)}
              className="flex items-center text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              {showSources ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-1" />
                  Hide Sources
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-1" />
                  Show Sources
                </>
              )}
            </button>
          </div>

          {showSources && (
            <div className="space-y-3">
              {result.source_documents.map((doc, index) => (
                <div
                  key={index}
                  className="bg-gray-50 border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span className="font-medium text-gray-900">
                        {doc.filename}
                      </span>
                      <span className="text-sm text-gray-500">
                        (Chunk {doc.chunk_id + 1})
                      </span>
                    </div>
                    
                    {doc.relevance_score && (
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <Star className="h-3 w-3" />
                        <span>{Math.round(doc.relevance_score * 100)}% relevant</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-sm text-gray-700 bg-white p-3 rounded border-l-4 border-blue-200">
                    <p className="leading-relaxed">
                      {doc.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Additional Information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">How this answer was generated:</p>
          <ul className="list-disc list-inside space-y-1 text-blue-700">
            <li>Your question was processed using advanced AI language models</li>
            <li>Relevant sections were found from {result.source_documents?.length || 0} document chunks</li>
            <li>The answer was generated based on the most relevant content</li>
            <li>Confidence score indicates how well the sources match your question</li>
          </ul>
        </div>
      </div>

      {/* Feedback Section */}
      <div className="border-t border-gray-200 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Was this answer helpful?
          </p>
          <div className="flex space-x-2">
            <button className="px-3 py-1 text-sm text-green-600 hover:bg-green-50 rounded-md border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-500">
              👍 Yes
            </button>
            <button className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-md border border-red-200 focus:outline-none focus:ring-2 focus:ring-red-500">
              👎 No
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnswerDisplay;
