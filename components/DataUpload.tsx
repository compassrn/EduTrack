import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Student } from '../types';
import { uploadBatchStudents } from '../services/firebaseService';

interface DataUploadProps {
  onUploadComplete: () => void; // Changed from onDataLoaded
  hasExistingData?: boolean;
  onCancel?: () => void;
}

export const DataUpload: React.FC<DataUploadProps> = ({ onUploadComplete, hasExistingData, onCancel }) => {
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const parseCSV = (text: string): Student[] => {
    const lines = text.split('\n');
    const students: Student[] = [];
    const batchId = new Date().toISOString(); // Create a unique batch identifier
    
    // Basic CSV parser - assumes header row: Name, Phone, Email, Year
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',');
      if (parts.length < 2) continue;

      // We do not assign ID here, Firestore will generate it, or we rely on the service
      students.push({
        id: '', // Placeholder
        name: parts[0]?.trim() || 'Unknown',
        phone: parts[1]?.trim() || '',
        email: parts[2]?.trim() || '',
        programYear: parts[3]?.trim() || 'Unknown',
        status: 'pending',
        importBatch: batchId, // Add the batch identifier
      });
    }
    return students;
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const processAndUpload = async (students: Student[]) => {
    try {
        setStatusMsg("Uploading to database...");
        const result = await uploadBatchStudents(students);
        alert(`Upload Complete!\nAdded: ${result.addedCount}\nSkipped (Duplicates): ${result.skippedCount}`);
        onUploadComplete();
    } catch (err) {
        console.error(err);
        setError("Failed to upload data to Firebase.");
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    setError('');
    setStatusMsg("Parsing files...");

    try {
      const allStudents: Student[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const text = await readFile(files[i]);
        const parsed = parseCSV(text);
        allStudents.push(...parsed);
      }

      if (allStudents.length === 0) {
        setError('No valid data found in the selected files.');
        setIsProcessing(false);
      } else {
        await processAndUpload(allStudents);
        setIsProcessing(false);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to parse one or more files.');
      setIsProcessing(false);
    }
  };

  const loadSampleData = async () => {
    setIsProcessing(true);
    setStatusMsg("Loading samples...");
    const batchId = new Date().toISOString();
    const sample: Student[] = [
      { id: '', name: 'Alice Johnson', phone: '555-0101', email: 'alice@example.com', programYear: '2023', status: 'pending', importBatch: batchId },
      { id: '', name: 'Bob Smith', phone: '555-0102', email: 'bob@example.com', programYear: '2023', status: 'pending', importBatch: batchId },
      { id: '', name: 'Charlie Davis', phone: '555-0103', email: 'charlie@example.com', programYear: '2022', status: 'pending', importBatch: batchId },
    ];
    await processAndUpload(sample);
    setIsProcessing(false);
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 p-8 bg-white rounded-xl shadow-sm border border-slate-200 relative">
      {hasExistingData && onCancel && (
        <button 
          onClick={onCancel}
          className="absolute top-8 left-8 text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft size={16} /> Back
        </button>
      )}

      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 text-blue-600 mb-4">
          <Upload size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">
          {hasExistingData ? "Import More Students" : "Import Student List"}
        </h2>
        <p className="text-slate-500 mt-2">
          Upload CSV files to populate the database. <br/>
          <span className="text-xs text-slate-400">Duplicates (by email/phone) are skipped automatically.</span>
        </p>
      </div>

      <div className="space-y-6">
        <div className={`border-2 border-dashed border-slate-300 rounded-lg p-8 text-center transition-colors ${isProcessing ? 'bg-slate-50 opacity-50' : 'hover:bg-slate-50'}`}>
          <input 
            type="file" 
            accept=".csv" 
            multiple 
            onChange={handleFileUpload} 
            className="hidden" 
            id="file-upload"
            disabled={isProcessing}
          />
          <label htmlFor="file-upload" className={`cursor-pointer flex flex-col items-center ${isProcessing ? 'cursor-wait' : ''}`}>
            {isProcessing ? <Loader2 className="animate-spin text-blue-600 mb-2" size={40} /> : <FileText className="text-slate-400 mb-2" size={40} />}
            <span className="text-blue-600 font-medium hover:underline">
              {isProcessing ? statusMsg : "Click to select CSV files"}
            </span>
            {!isProcessing && <span className="text-xs text-slate-400 mt-1">Format: Name, Phone, Email, Program Year</span>}
          </label>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm text-center">
            {error}
          </div>
        )}

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-slate-500">Or start quickly</span>
          </div>
        </div>

        <button 
          onClick={loadSampleData}
          disabled={isProcessing}
          className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <CheckCircle size={18} />
          Load Sample Data
        </button>
      </div>
    </div>
  );
};