import React, { useState, useEffect } from 'react';
import { Student } from '../types';
import { updateStudentInDb } from '../services/firebaseService';
import { Phone, Mail, User, Check, X, SkipForward, Save, ClipboardList, Loader2 } from 'lucide-react';

interface CallInterfaceProps {
  students: Student[];
  onUpdateStudent: (id: string, updates: Partial<Student>) => void; // kept for legacy or local optimistic updates if needed
  onExit: () => void;
}

export const CallInterface: React.FC<CallInterfaceProps> = ({ students, onUpdateStudent, onExit }) => {
  const getNextStudentIndex = () => {
    let idx = students.findIndex(s => s.status === 'pending');
    if (idx === -1) idx = students.findIndex(s => s.status === 'no-answer');
    if (idx === -1) idx = students.findIndex(s => s.status === 'skipped');
    if (idx === -1) idx = 0;
    return idx;
  };

  const [currentIndex, setCurrentIndex] = useState(getNextStudentIndex());
  const [isSaving, setIsSaving] = useState(false);
  const currentStudent = students[currentIndex];
  
  // Form State
  const [formData, setFormData] = useState<Partial<Student>>({});

  useEffect(() => {
    if (currentStudent) {
        // Initialize form with existing student data or defaults
        setFormData({
            ...currentStudent,
            confirmedName: currentStudent.confirmedName || currentStudent.name,
            confirmedPhone: currentStudent.confirmedPhone || currentStudent.phone,
            confirmedEmail: currentStudent.confirmedEmail || currentStudent.email,
        });
    }
  }, [currentStudent]);

  if (!currentStudent) {
    return (
        <div className="text-center mt-20">
            <h2 className="text-2xl font-bold">No students found.</h2>
            <button onClick={onExit} className="mt-4 text-blue-600 hover:underline">Go Back</button>
        </div>
    );
  }

  const updateField = (field: keyof Student, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async (status: Student['status']) => {
    setIsSaving(true);
    const updates = {
        ...formData,
        status,
        lastCalledAt: new Date().toISOString()
    };
    
    // Save to Firebase
    await updateStudentInDb(currentStudent.id, updates);
    
    // Optimistic / Local update (optional, but keeps UI snappy)
    onUpdateStudent(currentStudent.id, updates);
    
    setIsSaving(false);

    const nextIdx = (currentIndex + 1) % students.length;
    setCurrentIndex(nextIdx);
    // Scroll to top
    window.scrollTo(0, 0);
  };

  const progress = Math.round(((students.filter(s => s.status === 'completed').length) / students.length) * 100);

  // Helper for Section Headers
  const SectionHeader = ({ title, icon: Icon }: { title: string, icon?: any }) => (
    <div className="flex items-center gap-2 mt-8 mb-4 pb-2 border-b border-slate-200">
        {Icon && <Icon size={18} className="text-blue-600" />}
        <h3 className="font-bold text-slate-800 uppercase text-sm tracking-wide">{title}</h3>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto pb-20">
      {/* Top Navigation */}
      <div className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm border-b border-slate-200 py-4 mb-6 -mx-6 px-6 flex justify-between items-center">
        <button onClick={onExit} className="text-slate-500 hover:text-slate-800 font-medium flex items-center gap-1">
            &larr; Exit
        </button>
        <div className="flex items-center gap-3">
            <div className="text-right">
                <div className="text-xs font-bold text-slate-800">{currentStudent.name}</div>
                <div className="text-xs text-slate-500">Session: {progress}%</div>
            </div>
            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${progress}%` }}></div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Script & Static Info (Sticky) */}
        <div className="lg:col-span-4 h-fit lg:sticky lg:top-24 space-y-4">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                        <User size={24} />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg leading-tight">{currentStudent.name}</h2>
                        <p className="text-xs text-slate-500">{currentStudent.programYear}</p>
                    </div>
                </div>
                <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-slate-700">
                        <Phone size={14} className="text-slate-400" /> {currentStudent.phone}
                    </div>
                    <div className="flex items-center gap-2 text-slate-700">
                        <Mail size={14} className="text-slate-400" /> 
                        <span className="truncate">{currentStudent.email}</span>
                    </div>
                </div>
            </div>

            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-amber-900 text-sm italic shadow-sm">
                <span className="font-bold not-italic block mb-2 text-amber-700 uppercase text-xs">Script</span>
                "Hi, this is [Your Name] from CompassRN. We're checking in to see how your education journey is going since you finished our program! Do you have a few minutes?"
            </div>

             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                 <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Internal Notes</label>
                 <textarea 
                    className="w-full text-sm p-3 border border-slate-300 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
                    placeholder="General observations..."
                    value={formData.notes || ''}
                    onChange={(e) => updateField('notes', e.target.value)}
                 />
             </div>
        </div>

        {/* Right Column: The Questionnaire */}
        <div className="lg:col-span-8 bg-white p-8 rounded-xl shadow-sm border border-slate-200">
            <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <ClipboardList className="text-blue-600" /> Student Survey
            </h1>

            {/* SECTION 1: CONTACT CONFIRMATION */}
            <SectionHeader title="1. Contact Verification" icon={Check} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="label">Full Name (Verify Spelling)</label>
                    <input type="text" className="input" value={formData.confirmedName || ''} onChange={e => updateField('confirmedName', e.target.value)} />
                </div>
                <div>
                    <label className="label">Best Contact Method</label>
                    <select className="input" value={formData.bestContactMethod || ''} onChange={e => updateField('bestContactMethod', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="Call">Call</option>
                        <option value="Text">Text</option>
                        <option value="Email">Email</option>
                    </select>
                </div>
                <div>
                    <label className="label">Best Phone Number</label>
                    <input type="text" className="input" value={formData.confirmedPhone || ''} onChange={e => updateField('confirmedPhone', e.target.value)} />
                </div>
                <div>
                    <label className="label">Best Email</label>
                    <input type="text" className="input" value={formData.confirmedEmail || ''} onChange={e => updateField('confirmedEmail', e.target.value)} />
                </div>
                <div className="md:col-span-2">
                    <label className="label">Current City & State</label>
                    <input type="text" className="input" placeholder="e.g. Chicago, IL" value={formData.cityState || ''} onChange={e => updateField('cityState', e.target.value)} />
                </div>
            </div>

            {/* SECTION 2: CURRENT STATUS */}
            <SectionHeader title="2. Education & Status" icon={User} />
            <div className="space-y-4">
                <div>
                    <label className="label">Current Status (Right now)</label>
                    <select className="input" value={formData.currentStatus || ''} onChange={e => updateField('currentStatus', e.target.value)}>
                        <option value="">Select Status...</option>
                        <option value="In High School">In High School</option>
                        <option value="Graduated HS">Graduated HS (Gap Year/Undecided)</option>
                        <option value="In College Pre-reqs">In College (Taking Pre-reqs)</option>
                        <option value="In Nursing Program">In Nursing Program</option>
                        <option value="Working">Working</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                
                <div>
                    <label className="label">Current School (or last attended)</label>
                    <input type="text" className="input" value={formData.currentSchool || ''} onChange={e => updateField('currentSchool', e.target.value)} />
                </div>

                {formData.currentStatus === 'In High School' && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 animate-fade-in">
                        <label className="label">Expected HS Graduation Year?</label>
                        <input type="text" className="input" placeholder="e.g. 2024" value={formData.hsGradYear || ''} onChange={e => updateField('hsGradYear', e.target.value)} />
                    </div>
                )}

                {(formData.currentStatus === 'In College Pre-reqs' || formData.currentStatus === 'In Nursing Program') && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 animate-fade-in">
                        <label className="label">Major & Current Year</label>
                        <input type="text" className="input" placeholder="e.g. Nursing, Sophomore" value={formData.collegeMajorYear || ''} onChange={e => updateField('collegeMajorYear', e.target.value)} />
                    </div>
                )}
            </div>

            {/* SECTION 3: PRE-REQS & EXAMS */}
            <SectionHeader title="3. Pre-reqs & Exams" />
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Currently completing pre-reqs?</label>
                        <select className="input" value={formData.takingPreReqs || ''} onChange={e => updateField('takingPreReqs', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </div>
                    {formData.takingPreReqs === 'Yes' && (
                        <div>
                            <label className="label">Which ones and where?</label>
                            <input type="text" className="input" placeholder="e.g. A&P at City College" value={formData.preReqDetails || ''} onChange={e => updateField('preReqDetails', e.target.value)} />
                        </div>
                    )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Taken entrance exams? (TEAS/HESI)</label>
                        <select className="input" value={formData.takenEntranceExams || ''} onChange={e => updateField('takenEntranceExams', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </div>
                    {formData.takenEntranceExams === 'Yes' && (
                        <div>
                            <label className="label">When & Score (Optional)</label>
                            <input type="text" className="input" placeholder="e.g. Jan 2024, 85%" value={formData.entranceExamDetails || ''} onChange={e => updateField('entranceExamDetails', e.target.value)} />
                        </div>
                    )}
                </div>
            </div>

            {/* SECTION 4: NURSING PROGRAM PATH */}
            <SectionHeader title="4. Nursing Program Status" />
            <div className="space-y-4">
                <div>
                    <label className="label">Have you applied to a nursing program?</label>
                    <select className="input" value={formData.appliedToNursing || ''} onChange={e => updateField('appliedToNursing', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                    </select>
                </div>

                {formData.appliedToNursing === 'Yes' && (
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg space-y-4 animate-fade-in">
                        <div>
                            <label className="label">Have you been accepted?</label>
                            <select className="input" value={formData.acceptedToNursing || ''} onChange={e => updateField('acceptedToNursing', e.target.value)}>
                                <option value="">Select...</option>
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                                <option value="Pending">Pending/Waitlisted</option>
                            </select>
                        </div>
                        {formData.acceptedToNursing === 'Yes' && (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="label">College / Program Name</label>
                                        <input type="text" className="input" value={formData.nursingSchoolName || ''} onChange={e => updateField('nursingSchoolName', e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Program Type</label>
                                        <select className="input" value={formData.nursingProgramType || ''} onChange={e => updateField('nursingProgramType', e.target.value)}>
                                            <option value="">Select...</option>
                                            <option value="LVN">LVN/LPN</option>
                                            <option value="ADN/AAS">ADN/AAS (2-year)</option>
                                            <option value="BSN">BSN (4-year)</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Start Date</label>
                                        <input type="text" className="input" placeholder="MM/YYYY" value={formData.programStartDate || ''} onChange={e => updateField('programStartDate', e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Anticipated Graduation</label>
                                        <input type="text" className="input" placeholder="MM/YYYY" value={formData.anticipatedGraduation || ''} onChange={e => updateField('anticipatedGraduation', e.target.value)} />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {formData.appliedToNursing === 'No' && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg animate-fade-in">
                        <label className="label">When do you plan to apply?</label>
                        <select className="input" value={formData.planToApplyTimeline || ''} onChange={e => updateField('planToApplyTimeline', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Next 3 Months">Next 3 Months</option>
                            <option value="Next 6 Months">Next 6 Months</option>
                            <option value="Next 12 Months">Next 12 Months</option>
                            <option value="Not Sure">Not Sure</option>
                        </select>
                    </div>
                )}
            </div>

            {/* SECTION 5: EXPERIENCE */}
            <SectionHeader title="5. Experience & Certs" />
            <div className="space-y-4">
                <div>
                    <label className="label">Earned any certifications since CompassRN?</label>
                    <input type="text" className="input" placeholder="e.g. CNA, CPR, Phlebotomy (comma separated)" value={formData.earnedCertifications || ''} onChange={e => updateField('earnedCertifications', e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Currently working/volunteering in healthcare?</label>
                        <select className="input" value={formData.workingInHealthcare || ''} onChange={e => updateField('workingInHealthcare', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </div>
                    {formData.workingInHealthcare === 'Yes' && (
                        <div>
                            <label className="label">Where / What Role?</label>
                            <input type="text" className="input" value={formData.healthcareRoleDetails || ''} onChange={e => updateField('healthcareRoleDetails', e.target.value)} />
                        </div>
                    )}
                </div>
            </div>

            {/* SECTION 6: COMPASSRN IMPACT */}
            <SectionHeader title="6. CompassRN Impact" />
            <div className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Stayed connected with us?</label>
                        <select className="input" value={formData.connectedSinceProgram || ''} onChange={e => updateField('connectedSinceProgram', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </div>
                    {formData.connectedSinceProgram === 'Yes' && (
                        <div>
                            <label className="label">How?</label>
                            <input type="text" className="input" placeholder="Events, Mentorship, etc." value={formData.connectionMethods || ''} onChange={e => updateField('connectionMethods', e.target.value)} />
                        </div>
                    )}
                 </div>

                 <div>
                    <label className="label">Which experience was most impactful?</label>
                    <select className="input" value={formData.mostImpactfulExperience || ''} onChange={e => updateField('mostImpactfulExperience', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="Camp">Camp</option>
                        <option value="Workshop">Workshop</option>
                        <option value="Tour">School Tour</option>
                        <option value="Mentorship">Mentorship</option>
                        <option value="A&P Bootcamp">A&P Bootcamp</option>
                        <option value="Online Community">Online Community</option>
                        <option value="Other">Other</option>
                    </select>
                 </div>

                 <div>
                    <label className="label">Did we influence your decision to pursue nursing?</label>
                    <div className="flex gap-4">
                        {['Not at all', 'Somewhat', 'A lot'].map(opt => (
                            <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="radio" 
                                    name="influence" 
                                    checked={formData.influenceOnNursingDecision === opt} 
                                    onChange={() => updateField('influenceOnNursingDecision', opt)}
                                    className="w-4 h-4 text-blue-600"
                                />
                                <span className="text-sm text-slate-700">{opt}</span>
                            </label>
                        ))}
                    </div>
                 </div>

                 <div>
                    <label className="label">What did we help mostly with? (Choose 2)</label>
                    <input type="text" className="input" placeholder="e.g. Confidence, Study Habits, Networking" value={formData.compassRNHelpedWith || ''} onChange={e => updateField('compassRNHelpedWith', e.target.value)} />
                    <p className="text-xs text-slate-400 mt-1">Options: Career Clarity, Confidence, College Nav, Study Habits, Networking, Hands-on skills, CPR</p>
                 </div>
            </div>

            {/* SECTION 7: BARRIERS & FEEDBACK */}
            <SectionHeader title="7. Barriers & Future" />
            <div className="space-y-4">
                <div>
                    <label className="label">Biggest barrier right now?</label>
                    <select className="input" value={formData.biggestBarrier || ''} onChange={e => updateField('biggestBarrier', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="Tuition/Cost">Tuition/Cost</option>
                        <option value="Transportation">Transportation</option>
                        <option value="Grades">Grades</option>
                        <option value="Test Prep">Test Prep (TEAS/HESI)</option>
                        <option value="Time/Work">Time/Work Balance</option>
                        <option value="Childcare">Childcare</option>
                        <option value="App Knowledge">Not sure how to apply</option>
                        <option value="Support System">Support System</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div>
                    <label className="label">What support helps most in next 90 days?</label>
                    <input type="text" className="input" placeholder="e.g. Applications, FAFSA, Tutoring" value={formData.supportNeeded90Days || ''} onChange={e => updateField('supportNeeded90Days', e.target.value)} />
                </div>
                <div>
                    <label className="label">What should CompassRN do more of?</label>
                    <input type="text" className="input" value={formData.feedbackMoreOf || ''} onChange={e => updateField('feedbackMoreOf', e.target.value)} />
                </div>
                <div>
                    <label className="label">What should we do differently?</label>
                    <input type="text" className="input" value={formData.feedbackDifferently || ''} onChange={e => updateField('feedbackDifferently', e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Participate in future opportunities?</label>
                        <select className="input" value={formData.futureParticipation || ''} onChange={e => updateField('futureParticipation', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </div>
                    {formData.futureParticipation === 'Yes' && (
                        <div>
                            <label className="label">Which ones?</label>
                            <input type="text" className="input" placeholder="Mentorship, Study Sessions, etc." value={formData.futureOpportunitiesOfInterest || ''} onChange={e => updateField('futureOpportunitiesOfInterest', e.target.value)} />
                        </div>
                    )}
                </div>
            </div>

            {/* SECTION 8: PERMISSIONS */}
            <SectionHeader title="8. Permissions" icon={Check} />
            <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700">Permission to Text?</span>
                    <div className="flex gap-2">
                        <button onClick={() => updateField('permissionText', 'Yes')} className={`px-3 py-1 rounded text-xs font-bold ${formData.permissionText === 'Yes' ? 'bg-green-100 text-green-700' : 'bg-white border'}`}>Yes</button>
                        <button onClick={() => updateField('permissionText', 'No')} className={`px-3 py-1 rounded text-xs font-bold ${formData.permissionText === 'No' ? 'bg-red-100 text-red-700' : 'bg-white border'}`}>No</button>
                    </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700">Permission to Email?</span>
                    <div className="flex gap-2">
                        <button onClick={() => updateField('permissionEmail', 'Yes')} className={`px-3 py-1 rounded text-xs font-bold ${formData.permissionEmail === 'Yes' ? 'bg-green-100 text-green-700' : 'bg-white border'}`}>Yes</button>
                        <button onClick={() => updateField('permissionEmail', 'No')} className={`px-3 py-1 rounded text-xs font-bold ${formData.permissionEmail === 'No' ? 'bg-red-100 text-red-700' : 'bg-white border'}`}>No</button>
                    </div>
                </div>
                <div className="col-span-2">
                    <label className="label">If Under 18: Guardian Name/Contact + Permission</label>
                    <input type="text" className="input" value={formData.guardianContact || ''} onChange={e => updateField('guardianContact', e.target.value)} />
                </div>
                <div className="col-span-2">
                    <label className="label">Permission for Testimonial?</label>
                    <select className="input" value={formData.permissionTestimonial || ''} onChange={e => updateField('permissionTestimonial', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="No">No</option>
                        <option value="Anonymous">Yes - Anonymous</option>
                        <option value="Name">Yes - With Name</option>
                        <option value="Name+Photo">Yes - Name & Photo</option>
                    </select>
                </div>
                <div className="col-span-2 flex items-center gap-3">
                     <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                            type="checkbox" 
                            className="w-5 h-5 text-blue-600 rounded"
                            checked={formData.permissionSpotlight === 'Yes'}
                            onChange={(e) => updateField('permissionSpotlight', e.target.checked ? 'Yes' : 'No')}
                        />
                        <span className="text-sm font-medium text-slate-800">Open to being featured as a Student Spotlight?</span>
                     </label>
                </div>
            </div>

            {/* ACTION FOOTER */}
            <div className="mt-10 pt-6 border-t border-slate-200 flex items-center justify-between sticky bottom-0 bg-white/95 backdrop-blur-sm p-4 -mx-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="flex gap-2">
                    <button 
                        onClick={() => handleSave('no-answer')}
                        disabled={isSaving}
                        className="btn-secondary text-red-600 hover:bg-red-50 border-red-200"
                    >
                        <X size={16} /> No Answer
                    </button>
                    <button 
                        onClick={() => handleSave('skipped')}
                        disabled={isSaving}
                        className="btn-secondary"
                    >
                        <SkipForward size={16} /> Skip
                    </button>
                </div>

                <button 
                    onClick={() => handleSave('completed')}
                    disabled={isSaving}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-lg flex items-center gap-2 transition-all transform active:scale-95 disabled:opacity-70"
                >
                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                    {isSaving ? "Saving..." : "Save & Next"}
                </button>
            </div>
        </div>
      </div>
      
      <style>{`
        .label { display: block; font-size: 0.875rem; font-weight: 500; color: #334155; margin-bottom: 0.5rem; }
        .input { width: 100%; padding: 0.75rem; background-color: white; color: #1e293b; border: 1px solid #cbd5e1; border-radius: 0.5rem; outline: none; transition: all; font-size: 0.95rem; }
        .input:focus { border-color: #3b82f6; box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2); }
        .btn-secondary { padding: 0.5rem 1rem; background: white; border: 1px solid #e2e8f0; border-radius: 0.5rem; font-weight: 500; color: #64748b; display: flex; align-items: center; gap: 0.5rem; transition: colors; }
        .btn-secondary:hover { background: #f8fafc; color: #334155; }
      `}</style>
    </div>
  );
};