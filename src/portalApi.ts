import {
  collection,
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
  loadStudentSessionById,
  parseStudentIdFromToken,
} from './firebase';
import type {
  CareerReward,
  InternshipStudent,
  PlacementOpportunity,
  RecommendationLetter,
  ReferralCodeIndex,
  ReferralRecord,
  RewardRedemption,
  StudentSessionData,
  SupportMessage,
  SupportTicket,
  WorkshopRegistration,
  WorkshopSession,
} from './types';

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
      throw new Error(
        'This ticket is resolved. Please create a new support ticket for further assistance.'
      );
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
// Workshops & Live Classes (Student Read & Registration)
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
      .sort((a, b) =>
        (a.scheduledDate || '').localeCompare(b.scheduledDate || '')
      );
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
        // Ignore missing registration record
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

// ---------------------------------------------------------------------------
// Career Rewards & Redemptions (Student Read & Redemption Tracking)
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
        // Ignore missing record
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

// ---------------------------------------------------------------------------
// Placement Opportunities (Student Read)
// ---------------------------------------------------------------------------

export async function fetchActivePlacementOpportunities(): Promise<
  PlacementOpportunity[]
> {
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

// ---------------------------------------------------------------------------
// Letter of Recommendation (Student Request & Status Tracking)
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
    throw new Error(
      'Please specify the purpose of your Letter of Recommendation (e.g., Campus Placement, Higher Studies, Job Application).'
    );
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

// ---------------------------------------------------------------------------
// Refer & Earn (Student Code Index & Real Firestore Tracking)
// ---------------------------------------------------------------------------

export async function fetchStudentReferralData(
  token: string,
  student: InternshipStudent
): Promise<{
  codeIndex: ReferralCodeIndex;
  referrals: ReferralRecord[];
}> {
  const studentId = parseStudentIdFromToken(token);
  if (studentId !== student.studentId) {
    throw new Error('Student session mismatch.');
  }

  const idxSnap = await getDoc(
    doc(db, 'referralCodeIndex', student.studentCode)
  ).catch(() => null);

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

  const refIds = Array.isArray(codeIndex.referralIds)
    ? codeIndex.referralIds
    : [];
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
    referrals: referralResults
      .filter((r): r is ReferralRecord => r !== null)
      .reverse(),
  };
}
