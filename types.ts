export type CallStatus = 'pending' | 'completed' | 'skipped' | 'no-answer';

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  programYear: string; 
  status: CallStatus;
  lastCalledAt?: string;
  importBatch?: string; // Track which batch/upload this student came from
  
  // Section 1: Demographics & Contact Confirmation
  confirmedName?: string;
  bestContactMethod?: 'Call' | 'Text' | 'Email';
  confirmedPhone?: string;
  confirmedEmail?: string;
  cityState?: string;
  
  // Section 2: Current Status
  currentStatus?: string; // HS, Graduated, Pre-reqs, Nursing Program, Working, Other
  currentSchool?: string;
  hsGradYear?: string; // If HS
  collegeMajorYear?: string; // If College
  
  // Section 3: Pre-reqs & Exams
  takingPreReqs?: 'Yes' | 'No';
  preReqDetails?: string; // Which ones and where
  takenEntranceExams?: 'Yes' | 'No';
  entranceExamDetails?: string; // When and score
  
  // Section 4: Nursing Program Logic
  appliedToNursing?: 'Yes' | 'No';
  acceptedToNursing?: 'Yes' | 'No'; // If applied
  nursingSchoolName?: string; // If accepted
  nursingProgramType?: string; // LVN, ADN, BSN, Other
  programStartDate?: string;
  anticipatedGraduation?: string;
  planToApplyTimeline?: string; // If NOT applied (3mo, 6mo, 12mo, unsure)
  
  // Section 5: Experience
  earnedCertifications?: string; // Multi-select string
  workingInHealthcare?: 'Yes' | 'No';
  healthcareRoleDetails?: string;

  // Section 6: CompassRN Impact
  connectedSinceProgram?: 'Yes' | 'No';
  connectionMethods?: string;
  mostImpactfulExperience?: string;
  influenceOnNursingDecision?: 'Not at all' | 'Somewhat' | 'A lot';
  compassRNHelpedWith?: string; // Choose up to 2
  
  // Section 7: Barriers & Support
  biggestBarrier?: string;
  supportNeeded90Days?: string;
  feedbackMoreOf?: string;
  feedbackDifferently?: string;
  futureParticipation?: 'Yes' | 'No';
  futureOpportunitiesOfInterest?: string;

  // Section 8: Permissions
  permissionText?: 'Yes' | 'No';
  permissionEmail?: 'Yes' | 'No';
  guardianContact?: string; // If under 18
  guardianPermission?: 'Yes' | 'No';
  permissionTestimonial?: 'No' | 'Anonymous' | 'Name' | 'Name+Photo';
  permissionSpotlight?: 'Yes' | 'No';

  notes?: string;
}

export interface Statistics {
  total: number;
  completed: number;
  nursingInterest: {
    Yes: number; // Mapping "A lot" or "Somewhat" to this
    No: number; // Mapping "Not at all"
    Unsure: number; // Mapping logic
  };
  educationBreakdown: Record<string, number>;
  barriers: Record<string, number>;
  impact: Record<string, number>;
}

export type ViewState = 'dashboard' | 'call-mode' | 'upload' | 'grant-writer';
