import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  formatStudentFirestoreError,
  handleFirestoreError,
  isSafeLink,
  loadStudentSessionById,
  OperationType,
  parseStudentIdFromToken,
  randomHex,
  recordAdminLog,
  requireAdminSession,
} from './firebase';
import type {
  CareerReward,
  InternshipStudent,
  LorStatus,
  PlacementOpportunity,
  PlacementOpportunityType,
  RecommendationLetter,
  ReferralCodeIndex,
  ReferralRecord,
  ReferralSettings,
  ReferralStatus,
  RewardEligibilityRule,
  RewardRedemption,
  RewardRedemptionStatus,
  StudentSessionData,
  SupportMessage,
  SupportTicket,
  WorkshopRegistration,
  WorkshopSession,
  WorkshopStatus,
} from './types';

export const DEFAULT_REFERRAL_SETTINGS: ReferralSettings = {
  isEnabled: false,
  programTitle: 'Codex Solutions Student Referral Program',
  eligibilityRules:
    'Referral benefits are reviewed by administrators only after the program is enabled and eligibility rules are published.',
  rewardDescription:
    'No referral rewards have been configured by the administrator yet. Referrals are tracked accurately in Firestore once shared.',
  terms:
    'Self-referrals are not permitted. Rewards are never automatically issued without administrator verification and published eligibility rules.',
};

// ---------------------------------------------------------------------------
// Student Support Ticket Follow-Up Replies
// ---------------------------------------------------------------------------

export async function apiReplyStudentTicket(
  token: string,
  ticketId: string,
  replyText: string
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  const cleanText = replyText.trim().slice(0, 1200);
  if (cleanText.length < 2) {
    throw new Error('Please enter a message before sending your reply.');
  }

  const ticketRef = doc(db, 'supportTickets', ticketId);
  try {
    const snap = await getDoc(ticketRef);
    if (!snap.exists()) {
      throw new Error('Support ticket not found.');
    }
    const ticket = snap.data() as SupportTicket;
    if (ticket.studentId !== studentId) {
      throw new Error('You can only reply to your own support tickets.');
    }
    if (ticket.status !== 'open') {
      throw new Error('This ticket is resolved. Please create a new support ticket for further assistance.');
    }

    const baseMessages: SupportMessage[] =
      Array.isArray(ticket.messages) && ticket.messages.length > 0
        ? [...ticket.messages]
        : [
            {
              sender: 'student',
              text: ticket.message,
              sentAt: new Date().toISOString(),
            },
            ...(ticket.adminReply
              ? [
                  {
                    sender: 'admin' as const,
                    text: ticket.adminReply,
                    sentAt: new Date().toISOString(),
                  },
                ]
              : []),
          ];

    baseMessages.push({
      sender: 'student',
      text: cleanText,
      sentAt: new Date().toISOString(),
    });

    await updateDoc(ticketRef, {
      messages: baseMessages.slice(-30),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw formatStudentFirestoreError(err, 'Unable to send your reply.');
  }

  return loadStudentSessionById(studentId);
}

// ---------------------------------------------------------------------------
// Workshops & Live Classes (Student + Admin)
// ---------------------------------------------------------------------------

export async function fetchPublishedWorkshops(): Promise<WorkshopSession[]> {
  try {
    const q = query(
      collection(db, 'workshops'),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as WorkshopSession)
      .sort((a, b) => (a.scheduledDate || '').localeCompare(b.scheduledDate || ''));
  } catch (error) {
    console.warn('Could not load workshops:', error);
    return [];
  }
}

export async function fetchStudentWorkshopRegistrations(
  token: string,
  workshopIds: string[]
): Promise<Record<string, WorkshopRegistration>> {
  const studentId = parseStudentIdFromToken(token);
  const map: Record<string, WorkshopRegistration> = {};
  await Promise.all(
    workshopIds.map(async (workshopId) => {
      try {
        const regId = `${studentId}_${workshopId}`;
        const snap = await getDoc(doc(db, 'workshopRegistrations', regId));
        if (snap.exists()) {
          map[workshopId] = snap.data() as WorkshopRegistration;
        }
      } catch {
        // Ignore single missing record
      }
    })
  );
  return map;
}

export async function apiToggleWorkshopRegistration(
  token: string,
  student: InternshipStudent,
  workshopId: string,
  nextStatus: 'registered' | 'cancelled'
): Promise<WorkshopRegistration> {
  const studentId = parseStudentIdFromToken(token);
  if (studentId !== student.studentId) {
    throw new Error('Student session mismatch. Please sign in again.');
  }
  const regId = `${studentId}_${workshopId}`;
  const regRef = doc(db, 'workshopRegistrations', regId);
  try {
    const existing = await getDoc(regRef);
    if (existing.exists()) {
      await updateDoc(regRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      return {
        ...(existing.data() as WorkshopRegistration),
        status: nextStatus,
      };
    }

    const record: WorkshopRegistration = {
      registrationId: regId,
      workshopId,
      studentId,
      studentCode: student.studentCode,
      studentName: student.fullName,
      studentEmail: student.email,
      internshipDomain: student.internshipDomain,
      status: 'registered',
    };
    await setDoc(regRef, {
      ...record,
      registeredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    throw formatStudentFirestoreError(
      err,
      'Unable to update your workshop registration.'
    );
  }
}

export async function adminFetchAllWorkshops(): Promise<WorkshopSession[]> {
  await requireAdminSession();
  const path = 'workshops';
  try {
    const snap = await getDocs(query(collection(db, 'workshops'), limit(150)));
    return snap.docs
      .map((d) => d.data() as WorkshopSession)
      .sort((a, b) => (b.scheduledDate || '').localeCompare(a.scheduledDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllWorkshopRegistrations(): Promise<WorkshopRegistration[]> {
  await requireAdminSession();
  const path = 'workshopRegistrations';
  try {
    const snap = await getDocs(
      query(collection(db, 'workshopRegistrations'), limit(500))
    );
    return snap.docs.map((d) => d.data() as WorkshopRegistration);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveWorkshop(payload: {
  workshopId?: string;
  title: string;
  description: string;
  domain: string;
  instructor: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  meetingUrl: string;
  recordingUrl: string;
  status: WorkshopStatus;
  isPublished: boolean;
}): Promise<WorkshopSession> {
  const adminEmail = await requireAdminSession();
  const title = payload.title.trim().slice(0, 160);
  if (title.length < 3) {
    throw new Error('Workshop title must be at least 3 characters.');
  }
  const meetingUrl = payload.meetingUrl.trim().slice(0, 500);
  const recordingUrl = payload.recordingUrl.trim().slice(0, 500);
  if (meetingUrl && !isSafeLink(meetingUrl)) {
    throw new Error('Meeting link must be a valid URL.');
  }
  if (recordingUrl && !isSafeLink(recordingUrl)) {
    throw new Error('Recording link must be a valid URL.');
  }

  const isEdit = Boolean(payload.workshopId);
  const workshopId = payload.workshopId || `wrk_${randomHex(8)}`;
  const ref = doc(db, 'workshops', workshopId);
  const baseData = {
    workshopId,
    title,
    description: payload.description.trim().slice(0, 1200),
    domain: (payload.domain || 'All Domains').trim().slice(0, 100),
    instructor: (payload.instructor || 'Codex Mentor Team').trim().slice(0, 120),
    scheduledDate: payload.scheduledDate.trim().slice(0, 32),
    scheduledTime: payload.scheduledTime.trim().slice(0, 32),
    durationMinutes: Math.max(5, Math.min(600, Math.round(Number(payload.durationMinutes) || 60))),
    meetingUrl,
    recordingUrl,
    status: payload.status,
    isPublished: Boolean(payload.isPublished),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit) {
      const snap = await getDoc(ref);
      await setDoc(ref, {
        ...baseData,
        createdAt: snap.exists() ? snap.data()?.createdAt || serverTimestamp() : serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    await recordAdminLog(
      adminEmail,
      isEdit ? 'UPDATE_WORKSHOP' : 'CREATE_WORKSHOP',
      'workshop',
      workshopId,
      `${title} (${payload.status})`
    );
    return { ...baseData, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workshops/${workshopId}`);
  }
}

export async function adminDeleteWorkshop(workshopId: string): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await deleteDoc(doc(db, 'workshops', workshopId));
    await recordAdminLog(
      adminEmail,
      'DELETE_WORKSHOP',
      'workshop',
      workshopId,
      `Deleted workshop ${workshopId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workshops/${workshopId}`);
  }
}

// ---------------------------------------------------------------------------
// Career Rewards & Redemptions (Student + Admin)
// ---------------------------------------------------------------------------

export async function fetchActiveCareerRewards(): Promise<CareerReward[]> {
  try {
    const q = query(
      collection(db, 'careerRewards'),
      where('isActive', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CareerReward);
  } catch (error) {
    console.warn('Could not load career rewards:', error);
    return [];
  }
}

export async function fetchStudentRewardRedemptions(
  token: string,
  rewardIds: string[]
): Promise<Record<string, RewardRedemption>> {
  const studentId = parseStudentIdFromToken(token);
  const map: Record<string, RewardRedemption> = {};
  await Promise.all(
    rewardIds.map(async (rewardId) => {
      try {
        const redemptionId = `${studentId}_${rewardId}`;
        const snap = await getDoc(doc(db, 'rewardRedemptions', redemptionId));
        if (snap.exists()) {
          map[rewardId] = snap.data() as RewardRedemption;
        }
      } catch {
        // Ignore single missing record
      }
    })
  );
  return map;
}

export async function apiRequestRewardRedemption(
  token: string,
  student: InternshipStudent,
  reward: CareerReward,
  studentNote: string
): Promise<RewardRedemption> {
  const studentId = parseStudentIdFromToken(token);
  if (studentId !== student.studentId) {
    throw new Error('Student session mismatch. Please sign in again.');
  }
  const redemptionId = `${studentId}_${reward.rewardId}`;
  const ref = doc(db, 'rewardRedemptions', redemptionId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as RewardRedemption;
    }
    const record: RewardRedemption = {
      redemptionId,
      rewardId: reward.rewardId,
      rewardTitle: reward.title,
      studentId,
      studentCode: student.studentCode,
      studentName: student.fullName,
      studentEmail: student.email,
      internshipDomain: student.internshipDomain,
      status: 'pending',
      studentNote: studentNote.trim().slice(0, 500),
      adminRemarks: '',
    };
    await setDoc(ref, {
      ...record,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    throw formatStudentFirestoreError(
      err,
      'Unable to submit your reward redemption request.'
    );
  }
}

export async function adminFetchAllCareerRewards(): Promise<CareerReward[]> {
  await requireAdminSession();
  try {
    const snap = await getDocs(query(collection(db, 'careerRewards'), limit(150)));
    return snap.docs.map((d) => d.data() as CareerReward);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'careerRewards');
  }
}

export async function adminFetchAllRewardRedemptions(): Promise<RewardRedemption[]> {
  await requireAdminSession();
  try {
    const snap = await getDocs(
      query(collection(db, 'rewardRedemptions'), limit(300))
    );
    return snap.docs.map((d) => d.data() as RewardRedemption);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rewardRedemptions');
  }
}

export async function adminSaveCareerReward(payload: {
  rewardId?: string;
  title: string;
  description: string;
  category: string;
  eligibilityRule: RewardEligibilityRule;
  terms: string;
  isActive: boolean;
}): Promise<CareerReward> {
  const adminEmail = await requireAdminSession();
  const title = payload.title.trim().slice(0, 160);
  const description = payload.description.trim().slice(0, 1200);
  if (title.length < 3 || description.length < 3) {
    throw new Error('Reward title and description are required (3+ characters).');
  }
  const isEdit = Boolean(payload.rewardId);
  const rewardId = payload.rewardId || `rwd_${randomHex(8)}`;
  const ref = doc(db, 'careerRewards', rewardId);
  const baseData = {
    rewardId,
    title,
    description,
    category: (payload.category || 'Career Benefit').trim().slice(0, 80),
    eligibilityRule: payload.eligibilityRule,
    terms: payload.terms.trim().slice(0, 600),
    isActive: Boolean(payload.isActive),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit) {
      const snap = await getDoc(ref);
      await setDoc(ref, {
        ...baseData,
        createdAt: snap.exists() ? snap.data()?.createdAt || serverTimestamp() : serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    await recordAdminLog(
      adminEmail,
      isEdit ? 'UPDATE_CAREER_REWARD' : 'CREATE_CAREER_REWARD',
      'reward',
      rewardId,
      `${title} (${payload.eligibilityRule})`
    );
    return { ...baseData, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `careerRewards/${rewardId}`);
  }
}

export async function adminDeleteCareerReward(rewardId: string): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await deleteDoc(doc(db, 'careerRewards', rewardId));
    await recordAdminLog(
      adminEmail,
      'DELETE_CAREER_REWARD',
      'reward',
      rewardId,
      `Deleted career reward ${rewardId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `careerRewards/${rewardId}`);
  }
}

export async function adminUpdateRewardRedemption(
  redemptionId: string,
  status: RewardRedemptionStatus,
  adminRemarks: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await updateDoc(doc(db, 'rewardRedemptions', redemptionId), {
      status,
      adminRemarks: adminRemarks.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_REWARD_REDEMPTION',
      'redemption',
      redemptionId,
      `Marked redemption ${status}`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `rewardRedemptions/${redemptionId}`
    );
  }
}

// ---------------------------------------------------------------------------
// Placement Opportunities (Student + Admin)
// ---------------------------------------------------------------------------

export async function fetchActivePlacementOpportunities(): Promise<PlacementOpportunity[]> {
  try {
    const q = query(
      collection(db, 'placementOpportunities'),
      where('isActive', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PlacementOpportunity);
  } catch (error) {
    console.warn('Could not load placement opportunities:', error);
    return [];
  }
}

export async function adminFetchAllPlacementOpportunities(): Promise<PlacementOpportunity[]> {
  await requireAdminSession();
  try {
    const snap = await getDocs(
      query(collection(db, 'placementOpportunities'), limit(150))
    );
    return snap.docs.map((d) => d.data() as PlacementOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'placementOpportunities');
  }
}

export async function adminSavePlacementOpportunity(payload: {
  opportunityId?: string;
  title: string;
  company: string;
  location: string;
  domain: string;
  opportunityType: PlacementOpportunityType;
  experienceLevel: string;
  description: string;
  applyUrl: string;
  deadline: string;
  isActive: boolean;
}): Promise<PlacementOpportunity> {
  const adminEmail = await requireAdminSession();
  const title = payload.title.trim().slice(0, 160);
  const company = payload.company.trim().slice(0, 120);
  const description = payload.description.trim().slice(0, 1200);
  const applyUrl = payload.applyUrl.trim().slice(0, 500);

  if (title.length < 3 || company.length < 2 || description.length < 5) {
    throw new Error('Role title, company name, and description are required.');
  }
  if (applyUrl && !isSafeLink(applyUrl)) {
    throw new Error('Application link must be a valid URL.');
  }

  const isEdit = Boolean(payload.opportunityId);
  const opportunityId = payload.opportunityId || `opp_${randomHex(8)}`;
  const ref = doc(db, 'placementOpportunities', opportunityId);
  const baseData = {
    opportunityId,
    title,
    company,
    location: (payload.location || 'Remote / India').trim().slice(0, 120),
    domain: (payload.domain || 'All Domains').trim().slice(0, 100),
    opportunityType: payload.opportunityType,
    experienceLevel: (payload.experienceLevel || 'Fresher / Intern').trim().slice(0, 80),
    description,
    applyUrl,
    deadline: payload.deadline.trim().slice(0, 32),
    isActive: Boolean(payload.isActive),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit) {
      const snap = await getDoc(ref);
      await setDoc(ref, {
        ...baseData,
        createdAt: snap.exists() ? snap.data()?.createdAt || serverTimestamp() : serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    await recordAdminLog(
      adminEmail,
      isEdit ? 'UPDATE_PLACEMENT_OPPORTUNITY' : 'CREATE_PLACEMENT_OPPORTUNITY',
      'placement',
      opportunityId,
      `${title} at ${company}`
    );
    return { ...baseData, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `placementOpportunities/${opportunityId}`
    );
  }
}

export async function adminDeletePlacementOpportunity(
  opportunityId: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await deleteDoc(doc(db, 'placementOpportunities', opportunityId));
    await recordAdminLog(
      adminEmail,
      'DELETE_PLACEMENT_OPPORTUNITY',
      'placement',
      opportunityId,
      `Deleted opportunity ${opportunityId}`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `placementOpportunities/${opportunityId}`
    );
  }
}

// ---------------------------------------------------------------------------
// Letter of Recommendation (Student + Admin)
// ---------------------------------------------------------------------------

export async function fetchStudentLor(
  token: string
): Promise<RecommendationLetter | null> {
  const studentId = parseStudentIdFromToken(token);
  try {
    const snap = await getDoc(doc(db, 'recommendationLetters', studentId));
    return snap.exists() ? (snap.data() as RecommendationLetter) : null;
  } catch {
    return null;
  }
}

export async function apiRequestLor(
  token: string,
  student: InternshipStudent,
  payload: { purpose: string; studentNotes: string }
): Promise<RecommendationLetter> {
  const studentId = parseStudentIdFromToken(token);
  if (studentId !== student.studentId) {
    throw new Error('Student session mismatch. Please sign in again.');
  }
  const purpose = payload.purpose.trim().slice(0, 200);
  const studentNotes = payload.studentNotes.trim().slice(0, 600);
  if (purpose.length < 2) {
    throw new Error('Please specify the purpose of your Letter of Recommendation (e.g., Campus Placement, Higher Studies, Job Application).');
  }

  const lorRef = doc(db, 'recommendationLetters', studentId);
  try {
    const existing = await getDoc(lorRef);
    if (existing.exists()) {
      const current = existing.data() as RecommendationLetter;
      if (current.status === 'rejected') {
        await updateDoc(lorRef, {
          purpose,
          studentNotes,
          status: 'requested',
          lorCode: '',
          issuedDate: '',
          updatedAt: serverTimestamp(),
        });
        return {
          ...current,
          purpose,
          studentNotes,
          status: 'requested',
          lorCode: '',
          issuedDate: '',
        };
      }
      return current;
    }

    const record: RecommendationLetter = {
      lorId: studentId,
      lorCode: '',
      studentId,
      studentCode: student.studentCode,
      studentName: student.fullName,
      studentEmail: student.email,
      college: student.college || 'Academic Institution',
      internshipDomain: student.internshipDomain,
      internshipStartDate: student.internshipStartDate,
      internshipEndDate: student.internshipEndDate,
      purpose,
      studentNotes,
      status: 'requested',
      adminRemarks: '',
      performanceSummary: '',
      issuedDate: '',
      reviewedBy: '',
    };

    await setDoc(lorRef, {
      ...record,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    throw formatStudentFirestoreError(
      err,
      'Unable to submit your Letter of Recommendation request. Ensure all 5 assigned tasks are approved.'
    );
  }
}

export async function adminFetchAllLors(): Promise<RecommendationLetter[]> {
  await requireAdminSession();
  try {
    const snap = await getDocs(
      query(collection(db, 'recommendationLetters'), limit(300))
    );
    return snap.docs.map((d) => d.data() as RecommendationLetter);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'recommendationLetters');
  }
}

export async function adminReviewLor(
  lor: RecommendationLetter,
  status: LorStatus,
  adminRemarks: string,
  performanceSummary: string
): Promise<RecommendationLetter> {
  const adminEmail = await requireAdminSession();
  const year = new Date().getFullYear();
  const issuedDate = status === 'approved' ? new Date().toISOString().slice(0, 10) : '';
  const lorCode =
    status === 'approved'
      ? lor.lorCode ||
        `CODEX-LOR-${year}-${lor.studentCode.replace(/^COD-/, '').slice(0, 8)}`
      : '';
  const cleanRemarks = adminRemarks.trim().slice(0, 800);
  const cleanSummary = performanceSummary.trim().slice(0, 1200);

  try {
    await updateDoc(doc(db, 'recommendationLetters', lor.studentId), {
      status,
      lorCode,
      adminRemarks: cleanRemarks,
      performanceSummary: cleanSummary,
      issuedDate,
      reviewedBy: adminEmail,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      status === 'approved' ? 'APPROVE_LOR' : 'REVIEW_LOR',
      'lor',
      lor.studentId,
      `Set LOR for ${lor.studentName} to ${status}${lorCode ? ` (${lorCode})` : ''}`
    );
    return {
      ...lor,
      status,
      lorCode,
      adminRemarks: cleanRemarks,
      performanceSummary: cleanSummary,
      issuedDate,
      reviewedBy: adminEmail,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `recommendationLetters/${lor.studentId}`
    );
  }
}

// ---------------------------------------------------------------------------
// Refer & Earn (Student + Admin)
// ---------------------------------------------------------------------------

export async function fetchReferralSettings(): Promise<ReferralSettings> {
  try {
    const snap = await getDoc(doc(db, 'referralSettings', 'public'));
    if (snap.exists()) {
      return {
        ...DEFAULT_REFERRAL_SETTINGS,
        ...(snap.data() as ReferralSettings),
      };
    }
  } catch {
    // Fallback to honest default
  }
  return DEFAULT_REFERRAL_SETTINGS;
}

export async function fetchStudentReferralData(
  token: string,
  student: InternshipStudent
): Promise<{
  codeIndex: ReferralCodeIndex;
  referrals: ReferralRecord[];
  settings: ReferralSettings;
}> {
  const studentId = parseStudentIdFromToken(token);
  if (studentId !== student.studentId) {
    throw new Error('Student session mismatch.');
  }

  const [settings, idxSnap] = await Promise.all([
    fetchReferralSettings(),
    getDoc(doc(db, 'referralCodeIndex', student.studentCode)).catch(() => null),
  ]);

  let codeIndex: ReferralCodeIndex;
  if (idxSnap && idxSnap.exists()) {
    codeIndex = idxSnap.data() as ReferralCodeIndex;
  } else {
    codeIndex = {
      referralCode: student.studentCode,
      referrerStudentId: studentId,
      referralCount: 0,
      verifiedCount: 0,
      referralIds: [],
    };
    try {
      await setDoc(doc(db, 'referralCodeIndex', student.studentCode), {
        ...codeIndex,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking initialization for legacy students
    }
  }

  const refIds = Array.isArray(codeIndex.referralIds) ? codeIndex.referralIds : [];
  const referralResults = await Promise.all(
    refIds.map(async (refId) => {
      if (!refId || typeof refId !== 'string') return null;
      try {
        const snap = await getDoc(doc(db, 'referrals', refId));
        return snap.exists() ? (snap.data() as ReferralRecord) : null;
      } catch {
        return null;
      }
    })
  );

  return {
    codeIndex,
    referrals: referralResults.filter((r): r is ReferralRecord => r !== null).reverse(),
    settings,
  };
}

export async function adminSaveReferralSettings(
  payload: Omit<ReferralSettings, 'updatedAt'>
): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await setDoc(doc(db, 'referralSettings', 'public'), {
      isEnabled: Boolean(payload.isEnabled),
      programTitle: (payload.programTitle || DEFAULT_REFERRAL_SETTINGS.programTitle)
        .trim()
        .slice(0, 120),
      eligibilityRules: payload.eligibilityRules.trim().slice(0, 1000),
      rewardDescription: payload.rewardDescription.trim().slice(0, 1000),
      terms: payload.terms.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_REFERRAL_SETTINGS',
      'referralSettings',
      'public',
      `Referral program enabled=${payload.isEnabled}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'referralSettings/public');
  }
}

export async function adminFetchAllReferrals(): Promise<ReferralRecord[]> {
  await requireAdminSession();
  try {
    const snap = await getDocs(query(collection(db, 'referrals'), limit(300)));
    return snap.docs.map((d) => d.data() as ReferralRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'referrals');
  }
}

export async function adminUpdateReferralStatus(
  referral: ReferralRecord,
  status: ReferralStatus,
  adminNote: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  try {
    await updateDoc(doc(db, 'referrals', referral.referralId), {
      status,
      adminNote: adminNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    // Sync verifiedCount on referralCodeIndex if transitioning to/from approved
    const idxRef = doc(db, 'referralCodeIndex', referral.referralCode);
    const idxSnap = await getDoc(idxRef);
    if (idxSnap.exists()) {
      const idxData = idxSnap.data() as ReferralCodeIndex;
      const wasApproved = referral.status === 'approved';
      const nowApproved = status === 'approved';
      if (wasApproved !== nowApproved) {
        const nextVerified = Math.max(
          0,
          Number(idxData.verifiedCount || 0) + (nowApproved ? 1 : -1)
        );
        await updateDoc(idxRef, {
          verifiedCount: nextVerified,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await recordAdminLog(
      adminEmail,
      'UPDATE_REFERRAL_STATUS',
      'referral',
      referral.referralId,
      `Set referral ${referral.referralCode} -> ${referral.referredStudentName} to ${status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `referrals/${referral.referralId}`);
  }
}
