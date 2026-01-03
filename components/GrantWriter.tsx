import React, { useState } from 'react';
import { Statistics } from '../types';
import { generateGrantProposalText } from '../services/geminiService';
import { Sparkles, Copy, Loader2, FileText } from 'lucide-react';

interface GrantWriterProps {
  stats: Statistics;
  onBack: () => void;
}

export const GrantWriter: React.FC<GrantWriterProps> = ({ stats, onBack }) => {
  const [focusArea, setFocusArea] = useState('');
  const [generatedText, setGeneratedText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const text = await generateGrantProposalText(stats, focusArea || "General impact summary");
    setGeneratedText(text);
    setLoading(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedText);
    alert('Copied to clipboard!');
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <button onClick={onBack} className="text-slate-500 hover:text-slate-800">
            &larr; Back
        </button>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="text-purple-600" />
            AI Grant Proposal Assistant
        </h2>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-6">
        <p className="text-slate-600 mb-4">
            Use your collected data to instantly generate a substantiated paragraph for your grant proposals. 
            The AI will analyze your {stats.completed} successful calls to quantify impact.
        </p>
        
        <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">Focus Area (Optional)</label>
            <input 
                type="text" 
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                placeholder="e.g., 'Success of our mentorship program' or 'Need for funding for nursing scholarships'"
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
            />
        </div>

        <button 
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold rounded-lg shadow-md flex items-center justify-center gap-2 transition-all"
        >
            {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
            Generate Proposal Text
        </button>
      </div>

      {generatedText && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 relative animate-fade-in">
            <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                <FileText size={16} /> Generated Content
            </h3>
            <div className="prose text-slate-800 whitespace-pre-wrap leading-relaxed">
                {generatedText}
            </div>
            <button 
                onClick={copyToClipboard}
                className="absolute top-4 right-4 p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-colors"
                title="Copy to clipboard"
            >
                <Copy size={18} />
            </button>
        </div>
      )}
    </div>
  );
};
