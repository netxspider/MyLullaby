import { db } from '../firebase/config';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  serverTimestamp,
  updateDoc,
  doc,
  where 
} from 'firebase/firestore';

export interface SessionRecord {
  id: string;
  userId: string;
  conversationId: string;
  therapistName: string;
  therapistId: string;
  sessionName: string;
  language: string;
  startTime: any; // Firestore Timestamp
  endTime?: any; // Firestore Timestamp
  duration?: string;
  status: 'ongoing' | 'completed' | 'ended';
  conversationUrl?: string;
  notes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface CreateSessionParams {
  userId: string;
  conversationId: string;
  therapistName: string;
  therapistId: string;
  sessionName: string;
  language: string;
  conversationUrl?: string;
}

// Create a new session record
export async function createSessionRecord(params: CreateSessionParams): Promise<string> {
  try {
    // Use subcollection under users/{userId}/session_history
    const sessionHistoryRef = collection(db, 'users', params.userId, 'session_history');
    
    const docRef = await addDoc(sessionHistoryRef, {
      conversationId: params.conversationId,
      therapistName: params.therapistName,
      therapistId: params.therapistId,
      sessionName: params.sessionName,
      language: params.language,
      conversationUrl: params.conversationUrl || '',
      startTime: serverTimestamp(),
      status: 'ongoing',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    console.log('Session record created:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating session record:', error);
    throw new Error('Failed to create session record');
  }
}

// Update session status and end time
export async function updateSessionRecord(
  userId: string, 
  sessionId: string, 
  updates: {
    status?: 'ongoing' | 'completed' | 'ended';
    endTime?: any;
    duration?: string;
    notes?: string;
  }
): Promise<void> {
  try {
    const sessionRef = doc(db, 'users', userId, 'session_history', sessionId);
    
    await updateDoc(sessionRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    console.log('Session record updated:', sessionId);
  } catch (error) {
    console.error('Error updating session record:', error);
    throw new Error('Failed to update session record');
  }
}

// End a session and calculate duration
export async function endSession(userId: string, sessionId: string, notes?: string): Promise<void> {
  try {
    const endTime = new Date();
    
    // Get the session to calculate duration
    const sessions = await getUserSessionHistory(userId);
    const session = sessions.find(s => s.id === sessionId);
    
    let duration = 'Unknown';
    if (session && session.startTime) {
      const startTime = session.startTime.toDate();
      const durationMs = endTime.getTime() - startTime.getTime();
      const durationMinutes = Math.round(durationMs / (1000 * 60));
      duration = `${durationMinutes} min`;
    }

    await updateSessionRecord(userId, sessionId, {
      status: 'completed',
      endTime: serverTimestamp(),
      duration,
      notes: notes || ''
    });

    console.log('Session ended successfully:', sessionId);
  } catch (error) {
    console.error('Error ending session:', error);
    throw new Error('Failed to end session');
  }
}

// Get all session history for a user
export async function getUserSessionHistory(userId: string): Promise<SessionRecord[]> {
  try {
    // Use subcollection under users/{userId}/session_history
    const sessionHistoryRef = collection(db, 'users', userId, 'session_history');
    const q = query(
      sessionHistoryRef, 
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const sessions: SessionRecord[] = [];
    
    querySnapshot.forEach((doc) => {
      sessions.push({
        id: doc.id,
        userId, // Add userId since it's not stored in the document
        ...doc.data()
      } as SessionRecord);
    });
    
    console.log(`Retrieved ${sessions.length} sessions for user ${userId}`);
    return sessions;
  } catch (error) {
    console.error('Error getting user session history:', error);
    throw new Error('Failed to get session history');
  }
}

// Get session by conversation ID
export async function getSessionByConversationId(userId: string, conversationId: string): Promise<SessionRecord | null> {
  try {
    const sessionHistoryRef = collection(db, 'users', userId, 'session_history');
    const q = query(
      sessionHistoryRef, 
      where('conversationId', '==', conversationId)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        userId,
        ...doc.data()
      } as SessionRecord;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting session by conversation ID:', error);
    return null;
  }
}

// Format session duration for display
export function formatSessionDuration(startTime: any, endTime?: any): string {
  if (!startTime) return 'Unknown';
  
  const start = startTime.toDate();
  const end = endTime ? endTime.toDate() : new Date();
  
  const durationMs = end.getTime() - start.getTime();
  const durationMinutes = Math.round(durationMs / (1000 * 60));
  
  if (durationMinutes < 1) {
    return '< 1 min';
  } else if (durationMinutes < 60) {
    return `${durationMinutes} min`;
  } else {
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return `${hours}h ${minutes}m`;
  }
}

// Format session date for display
export function formatSessionDate(timestamp: any): string {
  if (!timestamp) return 'Unknown';
  
  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}

// Get session statistics
export async function getSessionStats(userId: string): Promise<{
  totalSessions: number;
  totalDuration: string;
  averageDuration: string;
  recentSessions: SessionRecord[];
}> {
  try {
    const sessions = await getUserSessionHistory(userId);
    
    const completedSessions = sessions.filter(s => s.status === 'completed' && s.startTime && s.endTime);
    
    let totalDurationMs = 0;
    completedSessions.forEach(session => {
      if (session.startTime && session.endTime) {
        const start = session.startTime.toDate();
        const end = session.endTime.toDate();
        totalDurationMs += end.getTime() - start.getTime();
      }
    });
    
    const totalDurationMinutes = Math.round(totalDurationMs / (1000 * 60));
    const averageDurationMinutes = completedSessions.length > 0 
      ? Math.round(totalDurationMinutes / completedSessions.length) 
      : 0;
    
    const formatDuration = (minutes: number): string => {
      if (minutes < 60) {
        return `${minutes} min`;
      } else {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
      }
    };
    
    return {
      totalSessions: sessions.length,
      totalDuration: formatDuration(totalDurationMinutes),
      averageDuration: formatDuration(averageDurationMinutes),
      recentSessions: sessions.slice(0, 5) // Last 5 sessions
    };
  } catch (error) {
    console.error('Error getting session stats:', error);
    return {
      totalSessions: 0,
      totalDuration: '0 min',
      averageDuration: '0 min',
      recentSessions: []
    };
  }
}