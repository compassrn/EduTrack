import React, { useMemo, useState } from 'react';
import { Student, Statistics } from '../types';
import { Phone, Users, CheckCircle, PieChart, Download, FileText, PlusCircle, BarChart as BarChartIcon, Filter, Trash2 } from 'lucide-react';
import { Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { deleteStudentFromDb } from '../services/firebaseService';

interface DashboardProps {
  students: Student[];
  onStartCalling: () => void;
  onOpenGrantWriter: () => void;
  onImportMore: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ students, onStartCalling, onOpenGrantWriter, onImportMore }) => {
  const [batchFilter, setBatchFilter] = useState<string>('All');
  
  // -- GLOBAL STATS CALCULATION (Uses ALL students regardless of filter) --
  const stats: Statistics = useMemo(() => {
    const completed = students.filter(s => s.status === 'completed');
    
    // Mapping for Nursing Influence (Impact)
    const nursing = {
        Yes: completed.filter(s => s.influenceOnNursingDecision === 'A lot' || s.influenceOnNursingDecision === 'Somewhat').length,
        No: completed.filter(s => s.influenceOnNursingDecision === 'Not at all').length,
        Unsure: completed.filter(s => !s.influenceOnNursingDecision).length,
    };

    // Current Status Breakdown
    const statusBreakdown: Record<string, number> = {};
    const barriersBreakdown: Record<string, number> = {};
    const impactBreakdown: Record<string, number> = {};

    completed.forEach(s => {
        if (s.currentStatus) {
            statusBreakdown[s.currentStatus] = (statusBreakdown[s.currentStatus] || 0) + 1;
        }
        if (s.biggestBarrier) {
            barriersBreakdown[s.biggestBarrier] = (barriersBreakdown[s.biggestBarrier] || 0) + 1;
        }
        if (s.mostImpactfulExperience) {
            impactBreakdown[s.mostImpactfulExperience] = (impactBreakdown[s.mostImpactfulExperience] || 0) + 1;
        }
    });

    return {
        total: students.length,
        completed: completed.length,
        nursingInterest: nursing,
        educationBreakdown: statusBreakdown,
        barriers: barriersBreakdown,
        impact: impactBreakdown
    };
  }, [students]);

  // -- FILTERED LIST (Only for the table view) --
  const uniqueBatches = useMemo(() => {
    const batches = new Set(students.map(s => s.importBatch).filter(Boolean));
    return Array.from(batches);
  }, [students]);

  const filteredStudents = useMemo(() => {
    if (batchFilter === 'All') return students;
    return students.filter(s => s.importBatch === batchFilter);
  }, [students, batchFilter]);


  // Chart Data Preparation
  const statusData = Object.entries(stats.educationBreakdown)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const barrierData = Object.entries(stats.barriers)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5); // Top 5

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to permanently delete ${name}?`)) {
        try {
            await deleteStudentFromDb(id);
        } catch (error) {
            console.error("Error deleting student:", error);
            alert("Failed to delete student.");
        }
    }
  };

  const exportCSV = () => {
    // Comprehensive headers matching new questionnaire
    const headers = [
        'ID', 'Import Batch', 'Name', 'Original Phone', 'Original Email', 'Status', 
        'Confirmed Name', 'Confirmed Phone', 'Confirmed Email', 'City/State', 'Preferred Contact',
        'Current Status', 'Current School', 'HS Grad Year', 'College Major/Year',
        'Taking Pre-reqs?', 'Pre-req Details', 'Entrance Exams?', 'Exam Details',
        'Applied Nursing?', 'Accepted?', 'Nursing School', 'Program Type', 'Start Date', 'Grad Date', 'Plan to Apply',
        'Certifications', 'Working Healthcare?', 'Role Details',
        'Connected?', 'Connection Method', 'Impactful Exp', 'Influence Level', 'Helped With',
        'Barrier', 'Support Needed', 'Feedback More', 'Feedback Diff', 'Future Part?', 'Future Ops',
        'Perm Text', 'Perm Email', 'Perm Testimonial', 'Perm Spotlight', 'Guardian Info',
        'Notes', 'Call Date'
    ];

    const rows = students.map(s => {
        const rowData = [
            s.id, s.importBatch, s.name, s.phone, s.email, s.status,
            s.confirmedName, s.confirmedPhone, s.confirmedEmail, s.cityState, s.bestContactMethod,
            s.currentStatus, s.currentSchool, s.hsGradYear, s.collegeMajorYear,
            s.takingPreReqs, s.preReqDetails, s.takenEntranceExams, s.entranceExamDetails,
            s.appliedToNursing, s.acceptedToNursing, s.nursingSchoolName, s.nursingProgramType, s.programStartDate, s.anticipatedGraduation, s.planToApplyTimeline,
            s.earnedCertifications, s.workingInHealthcare, s.healthcareRoleDetails,
            s.connectedSinceProgram, s.connectionMethods, s.mostImpactfulExperience, s.influenceOnNursingDecision, s.compassRNHelpedWith,
            s.biggestBarrier, s.supportNeeded90Days, s.feedbackMoreOf, s.feedbackDifferently, s.futureParticipation, s.futureOpportunitiesOfInterest,
            s.permissionText, s.permissionEmail, s.permissionTestimonial, s.permissionSpotlight, s.guardianContact,
            s.notes, s.lastCalledAt
        ];
        
        // CSV Escape handling
        return rowData.map(val => {
            if (val === undefined || val === null) return '';
            const str = String(val);
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        }).join(',');
    });
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `edutrack_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Users size={24} /></div>
            <div>
                <p className="text-sm text-slate-500 font-medium">Total List</p>
                <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
            </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-lg"><CheckCircle size={24} /></div>
            <div>
                <p className="text-sm text-slate-500 font-medium">Calls Completed</p>
                <p className="text-2xl font-bold text-slate-800">{stats.completed}</p>
            </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg"><PieChart size={24} /></div>
            <div>
                <p className="text-sm text-slate-500 font-medium">Influenced to Nurse</p>
                <p className="text-2xl font-bold text-slate-800">{stats.nursingInterest.Yes}</p>
            </div>
        </div>
        <div 
            onClick={onStartCalling}
            className="bg-blue-600 p-5 rounded-xl shadow-md border border-blue-700 flex items-center justify-center gap-2 cursor-pointer hover:bg-blue-700 transition-colors text-white group"
        >
            <Phone size={24} className="group-hover:animate-pulse" />
            <span className="font-bold text-lg">Start Calling</span>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <BarChartIcon size={20} className="text-slate-400" /> Current Student Status (All Groups)
            </h3>
            <div className="h-64">
                {statusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={statusData} layout="vertical" margin={{ left: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 11}} />
                            <Tooltip cursor={{fill: 'transparent'}} />
                            <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-400">No data collected yet</div>
                )}
            </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Top Barriers Reported (All Groups)</h3>
            <div className="h-64">
                {barrierData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barrierData} layout="vertical" margin={{ left: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 11}} />
                            <Tooltip cursor={{fill: 'transparent'}} />
                            <Bar dataKey="value" fill="#EF4444" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-400">No data collected yet</div>
                )}
            </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-200">
        <button 
            onClick={onImportMore}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg font-medium transition-colors"
        >
            <PlusCircle size={18} />
            Import More Data
        </button>
        <button 
            onClick={exportCSV}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg font-medium transition-colors"
        >
            <Download size={18} />
            Export Full Data (CSV)
        </button>
        <button 
            onClick={onOpenGrantWriter}
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg font-medium transition-colors border border-purple-200 ml-auto"
        >
            <FileText size={18} />
            Generate Grant Report
        </button>
      </div>

      {/* Student List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <h3 className="font-bold text-slate-700">Student List</h3>
                <span className="text-xs text-slate-500 font-mono">
                    Showing: {filteredStudents.length} / Total: {students.length}
                </span>
            </div>
            
            {/* Filter Dropdown */}
            <div className="flex items-center gap-2">
                <Filter size={16} className="text-slate-400" />
                <select 
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                    <option value="All">All Import Groups</option>
                    {uniqueBatches.map(batch => (
                        <option key={batch} value={batch as string}>{batch}</option>
                    ))}
                </select>
            </div>
        </div>
        <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                    <tr>
                        <th className="px-6 py-3">Import Group</th>
                        <th className="px-6 py-3">Name</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Current Path</th>
                        <th className="px-6 py-3">Barrier</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredStudents.length > 0 ? (
                        filteredStudents.map((student) => (
                            <tr key={student.id} className="border-b border-slate-50 hover:bg-slate-50">
                                <td className="px-6 py-3 font-medium text-slate-500 text-xs">
                                    <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200">
                                        {student.importBatch || 'Untitled'}
                                    </span>
                                </td>
                                <td className="px-6 py-3 font-medium text-slate-900">{student.name}</td>
                                <td className="px-6 py-3">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold 
                                        ${student.status === 'completed' ? 'bg-green-100 text-green-700' : 
                                          student.status === 'skipped' ? 'bg-gray-100 text-gray-700' : 
                                          student.status === 'no-answer' ? 'bg-red-50 text-red-600' :
                                          'bg-blue-50 text-blue-600'}`}>
                                        {student.status.replace('-', ' ')}
                                    </span>
                                </td>
                                <td className="px-6 py-3 text-slate-600 truncate max-w-[150px]">{student.currentStatus || '-'}</td>
                                <td className="px-6 py-3 text-slate-600 truncate max-w-[150px]">{student.biggestBarrier || '-'}</td>
                                <td className="px-6 py-3 text-right">
                                    <button 
                                        onClick={() => handleDelete(student.id, student.name)}
                                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
                                        title="Delete Student"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                                No students found in this group.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};