import React, { useState, useMemo, useEffect } from 'react';
import { Student, ViewState, Statistics } from './types';
import { DataUpload } from './components/DataUpload';
import { CallInterface } from './components/CallInterface';
import { Dashboard } from './components/Dashboard';
import { GrantWriter } from './components/GrantWriter';
import { Login } from './components/Login';
import { BookOpen, LogOut, AlertTriangle, Loader2 } from 'lucide-react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebaseConfig';
import { subscribeToStudents } from './services/firebaseService';

// --- Setup Guide Component ---
const SetupGuide: React.FC = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
    <div className="bg-white max-w-2xl w-full p-8 rounded-xl shadow-lg border border-red-100">
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle size={32} />
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Configuration Missing</h1>
        <p className="text-slate-600 mt-2">EduTrack Pro requires a Firebase connection to store student data.</p>
      </div>

      <div className="space-y-6">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <h3 className="font-bold text-blue-800 text-sm uppercase mb-2">How to Fix</h3>
            <ol className="list-decimal pl-5 space-y-2 text-blue-900 text-sm">
                <li>Create a project at <a href="https://console.firebase.google.com" target="_blank" className="underline font-bold hover:text-blue-600">console.firebase.google.com</a></li>
                <li>Enable <strong>Authentication</strong> (Google Sign-in provider)</li>
                <li>Enable <strong>Firestore Database</strong> (Start in Test Mode)</li>
                <li>Create a <code>.env</code> file in your project root folder</li>
            </ol>
        </div>

        <div>
            <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-slate-700">Paste this into your .env file:</span>
            </div>
            <div className="bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto text-xs font-mono border border-slate-700 relative group">
<pre>
FIREBASE_API_KEY=your_api_key_here
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
API_KEY=your_gemini_api_key
</pre>
            </div>
        </div>
        
        <p className="text-center text-sm text-slate-400">
            After creating the file, restart your development server.
        </p>
      </div>
    </div>
  </div>
);

// --- Main App ---
const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [view, setView] = useState<ViewState>('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Auth Listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
        setAuthLoading(false);
        return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Data Listener (Only when logged in)
  useEffect(() => {
    if (!user || !isFirebaseConfigured) {
        setStudents([]);
        return;
    }
    
    setLoadingStudents(true);
    const unsubscribe = subscribeToStudents((data) => {
        setStudents(data);
        setLoadingStudents(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogout = () => {
    if (auth) signOut(auth);
  };

  const handleUploadComplete = () => {
    setView('dashboard');
  };

  const handleUpdateStudent = (id: string, updates: Partial<Student>) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  // Helper to get stats for the grant writer
  const stats: Statistics = useMemo(() => {
    const completed = students.filter(s => s.status === 'completed');
    
    const nursing = {
        Yes: completed.filter(s => s.influenceOnNursingDecision === 'A lot' || s.influenceOnNursingDecision === 'Somewhat').length,
        No: completed.filter(s => s.influenceOnNursingDecision === 'Not at all').length,
        Unsure: completed.filter(s => !s.influenceOnNursingDecision).length,
    };
    
    const eduBreakdown: Record<string, number> = {};
    const barriers: Record<string, number> = {};
    const impact: Record<string, number> = {};

    completed.forEach(s => {
        if (s.currentStatus) eduBreakdown[s.currentStatus] = (eduBreakdown[s.currentStatus] || 0) + 1;
        if (s.biggestBarrier) barriers[s.biggestBarrier] = (barriers[s.biggestBarrier] || 0) + 1;
        if (s.mostImpactfulExperience) impact[s.mostImpactfulExperience] = (impact[s.mostImpactfulExperience] || 0) + 1;
    });

    return {
        total: students.length,
        completed: completed.length,
        nursingInterest: nursing,
        educationBreakdown: eduBreakdown,
        barriers,
        impact
    };
  }, [students]);

  // Render Logic

  if (!isFirebaseConfigured) {
    return <SetupGuide />;
  }

  if (authLoading) {
    return (
        <div className="min-h-screen flex items-center justify-center text-slate-500">
            <Loader2 className="animate-spin mr-2" /> Loading...
        </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 text-white rounded-lg">
              <BookOpen size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">EduTrack <span className="text-blue-600">Pro</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
            {view !== 'upload' && (
                <button 
                    onClick={() => setView('dashboard')} 
                    className={`text-sm font-medium ${view === 'dashboard' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                    Dashboard
                </button>
            )}
            <div className="h-6 w-px bg-slate-200"></div>
            <button onClick={handleLogout} className="text-sm font-medium text-slate-500 hover:text-red-600 flex items-center gap-1">
                <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6">
        {loadingStudents ? (
             <div className="flex items-center justify-center h-64 text-slate-500 gap-2">
                <Loader2 className="animate-spin" /> Syncing database...
             </div>
        ) : (
            <>
                {(view === 'upload' || students.length === 0) && (
                    <DataUpload 
                      onUploadComplete={handleUploadComplete} 
                      hasExistingData={students.length > 0}
                      onCancel={students.length > 0 ? () => setView('dashboard') : undefined}
                    />
                )}

                {view === 'dashboard' && students.length > 0 && (
                    <Dashboard 
                        students={students} 
                        onStartCalling={() => setView('call-mode')}
                        onOpenGrantWriter={() => setView('grant-writer')}
                        onImportMore={() => setView('upload')}
                    />
                )}

                {view === 'call-mode' && (
                    <CallInterface 
                        students={students} 
                        onUpdateStudent={handleUpdateStudent}
                        onExit={() => setView('dashboard')}
                    />
                )}

                {view === 'grant-writer' && (
                    <GrantWriter 
                        stats={stats}
                        onBack={() => setView('dashboard')}
                    />
                )}
            </>
        )}
      </main>

      <footer className="text-center py-6 text-slate-400 text-sm">
        &copy; {new Date().getFullYear()} EduTrack. Built for impact.
      </footer>
    </div>
  );
};

export default App;