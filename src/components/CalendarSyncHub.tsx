/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Calendar, Check, Download, Info, AlertCircle, RefreshCw, 
  LogIn, LogOut, CheckCircle2, Trash2, CalendarDays, UploadCloud, Dumbbell, BookOpen, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SchoolClass, Assessment } from '../types';
import { googleSignIn, googleSignInRedirect, checkRedirectResult, logout, initAuth, getAccessToken } from '../lib/firebaseAuth';
import { User } from 'firebase/auth';

interface CalendarSyncHubProps {
  classes: SchoolClass[];
  assessments: Assessment[];
  onTriggerNotification: (msg: string) => void;
}

export default function CalendarSyncHub({
  classes,
  assessments,
  onTriggerNotification,
}: CalendarSyncHubProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Track synced Google Event IDs: { [assessmentId: string]: string }
  const [syncedEvents, setSyncedEvents] = useState<{ [key: string]: string }>(() => {
    try {
      const saved = localStorage.getItem('abbeys_synced_calendar_events');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Track processing statuses
  const [syncingIds, setSyncingIds] = useState<{ [key: string]: boolean }>({});
  const [isBulkSyncing, setIsBulkSyncing] = useState<boolean>(false);
  const [syncFilter, setSyncFilter] = useState<'all' | 'synced' | 'unsynced'>('all');

  // Load and listen to authorization state on mount
  useEffect(() => {
    const confirmRedirect = async () => {
      try {
        const res = await checkRedirectResult();
        if (res) {
          setUser(res.user);
          setToken(res.accessToken);
          setIsAuthenticated(true);
          onTriggerNotification(`Successfully authenticated via Google redirect sync!`);
        }
      } catch (err) {
        console.error('Redirect confirmation check failed:', err);
      }
    };
    confirmRedirect();

    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setIsAuthenticated(true);
        setAuthError(null);
      },
      () => {
        // Fallback check on localStorage in active sessions
        const cachedEmail = localStorage.getItem('abbeys_google_user_email');
        const cachedTok = localStorage.getItem('abbeys_google_access_token');
        if (cachedTok) {
          setToken(cachedTok);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setToken(null);
          setIsAuthenticated(false);
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Update localStorage when syncedEvents state is modified
  useEffect(() => {
    localStorage.setItem('abbeys_synced_calendar_events', JSON.stringify(syncedEvents));
  }, [syncedEvents]);

  const activeClass = classes.find(c => c.id === selectedClassId);
  const classAssessments = assessments.filter(a => a.classId === selectedClassId);

  // Trigger google popup auth
  const handleSignIn = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setIsAuthenticated(true);
        onTriggerNotification(`Successfully connected ${res.user.displayName || 'Google Account'} for calendar synchronization!`);
      }
    } catch (err: any) {
      console.error('Sign-in failed', err);
      const isPopupClosed = err.message?.includes('popup-closed-by-user') || err.code?.includes('popup-closed-by-user');
      setAuthError(isPopupClosed ? 'popup-closed' : err.message || 'Unknown error');
      onTriggerNotification(`Authentication failed: ${isPopupClosed ? 'Popup blocked or closed by user.' : err.message || 'Unknown error'}`);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Trigger Google Redirect Auth
  const handleSignInWithRedirect = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      await googleSignInRedirect();
    } catch (err: any) {
      console.error('Redirect failed', err);
      setAuthError(err.message || 'Redirect failed');
      onTriggerNotification(`Redirect failed: ${err.message || 'Unknown error'}`);
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setUser(null);
      setToken(null);
      setIsAuthenticated(false);
      setAuthError(null);
      onTriggerNotification('Google Drive and Calendar disconnected.');
    } catch (err: any) {
      console.error('Sign out failed', err);
    }
  };

  // Safe timezone calculation for Google Calendar single-day duration limits
  const getEndOfDayDateStr = (dateStr: string): string => {
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      d.setDate(d.getDate() + 1);
      const endYear = d.getFullYear();
      const endMonth = String(d.getMonth() + 1).padStart(2, '0');
      const endDate = String(d.getDate()).padStart(2, '0');
      return `${endYear}-${endMonth}-${endDate}`;
    } catch {
      return dateStr;
    }
  };

  // Base individual sync logic
  const syncSingleAssessment = async (assessment: Assessment, cls: SchoolClass, customToken?: string): Promise<string | null> => {
    const currentToken = customToken || token || (await getAccessToken());
    if (!currentToken) {
      throw new Error('Google oauth authentication required.');
    }

    const eventId = syncedEvents[assessment.id];
    const isUpdate = !!eventId;
    
    const endFormatted = getEndOfDayDateStr(assessment.date);
    const summary = `[Abbeys High] Class Assessment: ${assessment.name}`;
    const description = `This is an official assessment date synced automatically from your Abbeys High teacher portal.\n\n` + 
      `📝 Assessment Name: ${assessment.name}\n` +
      `🏫 Classroom Group: ${cls.name}\n` +
      `📚 Subject Domain: ${cls.subject}\n` +
      `💯 Weight / Contribution: ${assessment.weight ?? assessment.weightage} (1-100)\n` +
      `🎯 Maximum Score Marks: ${assessment.maxMarks} marks\n` +
      `📅 Category: ${assessment.type || 'Monthly Examination'}\n` +
      `🧮 Class Average Calculation: ${assessment.calculationMethod || 'averaged'}\n\n` +
      `Please ensure all grade sheets are completed by this date.`;

    const payload = {
      summary,
      description,
      start: {
        date: assessment.date,
      },
      end: {
        date: endFormatted,
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 1440 }, // 1 day before
          { method: 'email', minutes: 1440 }
        ]
      }
    };

    let url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    let method = 'POST';

    if (isUpdate) {
      url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`;
      method = 'PUT';
    }

    setSyncingIds(prev => ({ ...prev, [assessment.id]: true }));

    try {
      let response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      // If updating a previously synced event but it was deleted on Google Calendar natively, fall back to POST
      if (isUpdate && response.status === 404) {
        url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${currentToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `HTTP ${response.status}`);
      }

      const responseData = await response.json();
      const returnedEventId = responseData.id;

      setSyncedEvents(prev => ({
        ...prev,
        [assessment.id]: returnedEventId
      }));

      return returnedEventId;
    } catch (err: any) {
      console.error(`Sync error for assessment ${assessment.name}:`, err);
      throw err;
    } finally {
      setSyncingIds(prev => ({ ...prev, [assessment.id]: false }));
    }
  };

  const handleSyncClick = async (assessment: Assessment) => {
    if (!activeClass) return;
    try {
      const eventId = await syncSingleAssessment(assessment, activeClass);
      if (eventId) {
        const isUpdate = !!syncedEvents[assessment.id];
        onTriggerNotification(`Successfully ${isUpdate ? 'updated' : 'created'} event on Google Calendar for "${assessment.name}"!`);
      }
    } catch (err: any) {
      onTriggerNotification(`Google Calendar Sync Error: ${err.message || 'Forbidden'}`);
    }
  };

  // Safe Google Calendar Event Deletion
  const handleDeleteSync = async (assessment: Assessment) => {
    const eventId = syncedEvents[assessment.id];
    if (!eventId) return;

    const confirmed = window.confirm(`Remove this assessment event from your Google Calendar?`);
    if (!confirmed) return;

    setSyncingIds(prev => ({ ...prev, [assessment.id]: true }));
    try {
      const currentToken = token || (await getAccessToken());
      if (!currentToken) {
        throw new Error('Google authorization token not active.');
      }

      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentToken}`
        }
      });

      // 204 No Content is normal for successful DELETE
      if (res.ok || res.status === 404) {
        setSyncedEvents(prev => {
          const updated = { ...prev };
          delete updated[assessment.id];
          return updated;
        });
        onTriggerNotification(`Deleted "${assessment.name}" event from your Google Calendar.`);
      } else {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `HTTP ${res.status}`);
      }
    } catch (err: any) {
      onTriggerNotification(`Delete Calendar Event Error: ${err.message || 'Failed'}`);
    } finally {
      setSyncingIds(prev => ({ ...prev, [assessment.id]: false }));
    }
  };

  // Bulk Classroom Synchronization
  const handleBulkSyncClassroom = async () => {
    if (!activeClass || classAssessments.length === 0) return;
    
    const activeToken = token || (await getAccessToken());
    if (!activeToken) {
      onTriggerNotification('Please authorize Google Connection before running batch classroom updates.');
      return;
    }

    setIsBulkSyncing(true);
    let successCount = 0;
    let failCount = 0;

    for (const assessment of classAssessments) {
      try {
        await syncSingleAssessment(assessment, activeClass, activeToken);
        successCount++;
        // Add artificial gap between requests to avoid exceeding rate limits (300ms)
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (err) {
        failCount++;
        console.error(`Bulk failure on ${assessment.name}`, err);
      }
    }

    setIsBulkSyncing(false);
    onTriggerNotification(`Bulk sync completed for ${activeClass.name}: ${successCount} successful, ${failCount} failed.`);
  };

  // General RFC 5545 iCal Generator & Downloader (Super offline support)
  const handleDownloadICalFile = () => {
    if (!activeClass || classAssessments.length === 0) {
      onTriggerNotification('No assessments exist to bundle into an iCal file.');
      return;
    }

    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Abbeys High School//Report Portal//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    classAssessments.forEach(ass => {
      // Format DTSTAMP
      const now = new Date();
      const dtStamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      
      // Clean dates for all-day events (VALUE=DATE wants YYYYMMDD)
      const dateNoDash = ass.date.replace(/-/g, '');
      const endDateNoDash = getEndOfDayDateStr(ass.date).replace(/-/g, '');

      // Sanitize description
      const desc = `Class: ${activeClass.name} | Subject: ${activeClass.subject} | Weight: ${ass.weight ?? ass.weightage} (1-105) | Max Marks: ${ass.maxMarks} marks. Generated via Abbeys High Portal.`.replace(/,/g, '\\,');

      icsContent.push('BEGIN:VEVENT');
      icsContent.push(`UID:assess-${ass.id}-class-${activeClass.id}@abbeys-high.school`);
      icsContent.push(`DTSTAMP:${dtStamp}`);
      icsContent.push(`DTSTART;VALUE=DATE:${dateNoDash}`);
      icsContent.push(`DTEND;VALUE=DATE:${endDateNoDash}`);
      icsContent.push(`SUMMARY:[Abbeys High] ${ass.name} (${activeClass.name})`);
      icsContent.push(`DESCRIPTION:${desc}`);
      icsContent.push('END:VEVENT');
    });

    icsContent.push('END:VCALENDAR');

    const combinedString = icsContent.join('\r\n');
    const blob = new Blob([combinedString], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `abbeys_assessments_${activeClass.name.toLowerCase().replace(/\s+/g, '_')}.ics`;
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    onTriggerNotification(`Successfully generated offline iCal file for ${activeClass.name}!`);
  };

  // Filter list based on toggle
  const filteredAssessments = classAssessments.filter(ass => {
    const isSynced = !!syncedEvents[ass.id];
    if (syncFilter === 'synced') return isSynced;
    if (syncFilter === 'unsynced') return !isSynced;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in" id="calendar-sync-canvas">
      {/* Overview Intro Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-md font-extrabold text-slate-800 flex items-center gap-2 font-display">
              <Calendar className="w-5 h-5 text-indigo-600" />
              Calendar Sync & iCal Export Engine
            </h3>
            <p className="text-xs text-slate-500 max-w-2xl font-medium leading-relaxed">
              Export and synchronize teacher evaluation deadlines. Sync exam milestones to your Google Calendar in real-time or download cross-platform `.ics` files for Apple Calendar, Outlook, or Thunderbird.
            </p>
          </div>

          <div className="flex items-center gap-2 self-stretch md:self-auto">
            {isAuthenticated ? (
              <div className="bg-emerald-50 border border-emerald-150 rounded-2xl px-3 py-2 flex items-center gap-2 w-full md:w-auto">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="w-6 h-6 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold">
                    {user?.displayName ? user.displayName.slice(0, 1) : 'G'}
                  </div>
                )}
                <div className="text-left shrink-0">
                  <p className="text-[10px] font-black text-emerald-800 leading-none">{user?.displayName || 'Google Account'}</p>
                  <p className="text-[9px] text-emerald-600 font-semibold mt-0.5 max-w-[140px] truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Disconnect Google"
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
                <button
                  onClick={handleSignIn}
                  disabled={isAuthenticating}
                  className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all hover:shadow-md"
                  title="Sign in using a Google popup window"
                >
                  {isAuthenticating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  Google Popup Log In
                </button>

                <button
                  onClick={handleSignInWithRedirect}
                  disabled={isAuthenticating}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 border border-slate-200 disabled:opacity-50 text-slate-700 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all hover:shadow-sm animate-pulse-subtle"
                  title="Redirect instead of popup"
                >
                  {isAuthenticating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5" />
                  )}
                  Use Google Redirect
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Informative advice banner based on status */}
        {!isAuthenticated && (
          <div className="space-y-3">
            {authError && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex gap-3 text-xs text-amber-900">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-extrabold block">Google Authentication Popup Blocked or Closed</span>
                  <p className="text-amber-800 leading-relaxed text-[11px] font-semibold">
                    The auth popup was closed or blocked by browser/sandbox restrictions (highly common within nested developer preview frames).
                    To connect seamlessly:
                  </p>
                  <ul className="list-disc pl-4 space-y-1.5 mt-2 text-[10.5px] font-semibold text-amber-700">
                    <li>Click the <strong className="text-amber-800">"Use Google Redirect"</strong> button above, which redirects the current page instead of opening temporary popups.</li>
                    <li>Or, click <strong className="text-amber-800">"Open App in New Tab"</strong> in the top-right corner of the AI Studio toolbar to authorize in an independent window. Successful authentication there automatically logs you in here too!</li>
                    <li>Alternatively, skip online Google sync entirely and download offline <strong className="text-amber-800">iCal (.ics)</strong> calendar feeds on the left.</li>
                  </ul>
                </div>
              </div>
            )}

            <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 flex gap-3 text-xs text-indigo-850">
              <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-extrabold block">Google Calendar OAuth is Authorized</span>
                <p className="text-indigo-700 leading-relaxed text-[11px] font-semibold">
                  You have approved calendar access permissions. Connect your account using the buttons above to sync evaluation events securely with consent.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Classroom Selection & Action Control Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Selector & Bulk Actions Panel */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-4 h-fit">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Active Classroom Group</label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSyncFilter('all');
              }}
              className="w-full text-xs font-bold font-sans bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 cursor-pointer focus:outline-none focus:border-indigo-500 hover:bg-slate-100 transition-all"
            >
              <option value="" disabled>Select Classroom Stream</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} — {cls.subject} ({cls.program || 'Primary'})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Sync & Backup Operations</h4>
            
            <button
              onClick={handleBulkSyncClassroom}
              disabled={isBulkSyncing || !isAuthenticated || classAssessments.length === 0}
              className="w-full py-2.5 px-4 bg-indigo-650 hover:bg-indigo-750 disabled:opacity-50 disabled:hover:scale-100 font-black text-white text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs cursor-pointer hover:-translate-y-0.5 active:translate-y-0 transition-all font-display"
            >
              {isBulkSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              {isBulkSyncing ? 'Batching Calendar Events...' : 'Sync Class to Google Calendar'}
            </button>

            <button
              onClick={handleDownloadICalFile}
              disabled={classAssessments.length === 0}
              className="w-full py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              <Download className="w-3.5 h-3.5 text-indigo-505" />
              Download iCal (.ics) File
            </button>
            
            <div className="text-[10px] text-slate-400 font-semibold leading-relaxed p-2 text-center bg-slate-50 rounded-xl">
              Currently bundle has <span className="font-bold text-slate-700">{classAssessments.length}</span> evaluation point(s).
            </div>
          </div>
        </div>

        {/* Main Schedule List */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest font-display">Evaluation milestones</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Listing all assessments created within this classroom roster.</p>
            </div>

            {/* Filter buttons */}
            <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 font-sans text-[11px] font-bold">
              <button
                onClick={() => setSyncFilter('all')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  syncFilter === 'all' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All ({classAssessments.length})
              </button>
              <button
                onClick={() => setSyncFilter('synced')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  syncFilter === 'synced' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Synced ({classAssessments.filter(a => !!syncedEvents[a.id]).length})
              </button>
              <button
                onClick={() => setSyncFilter('unsynced')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  syncFilter === 'unsynced' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Unsynced ({classAssessments.filter(a => !syncedEvents[a.id]).length})
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
            {filteredAssessments.map((ass) => {
              const isEventSynced = !!syncedEvents[ass.id];
              const isCurrentlyProcessing = !!syncingIds[ass.id];

              return (
                <div
                  key={ass.id}
                  className="bg-slate-50 border border-slate-150 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:border-slate-300 transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-800 font-display">{ass.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold rounded-md">
                        Weight: {ass.weight ?? ass.weightage}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-450 font-semibold font-mono">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                        {ass.date}
                      </span>
                      <span>•</span>
                      <span>Max marks: {ass.maxMarks}</span>
                      <span>•</span>
                      <span className="capitalize">{ass.type || 'Monthly'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    {/* Status Pill */}
                    {isEventSynced ? (
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-800 font-extrabold text-[9px] uppercase border border-emerald-100 rounded-lg flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Synced
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-slate-100 text-slate-450 font-extrabold text-[9px] uppercase border border-slate-200 rounded-lg">
                        Not Synced
                      </span>
                    )}

                    {/* Action buttons */}
                    <button
                      onClick={() => handleSyncClick(ass)}
                      disabled={!isAuthenticated || isCurrentlyProcessing || isBulkSyncing}
                      className={`p-2 text-xs font-extrabold rounded-xl flex items-center gap-1 transition-all cursor-pointer ${
                        isEventSynced
                          ? 'bg-amber-50 hover:bg-amber-100 border border-amber-250 text-amber-800'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      } disabled:opacity-40`}
                      title={isEventSynced ? 'Re-sync Update event details' : 'Sync this evaluation detail'}
                    >
                      {isCurrentlyProcessing ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : isEventSynced ? (
                        <RefreshCw className="w-3.5 h-3.5" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span className="text-[10px]">{isEventSynced ? 'Update' : 'Sync'}</span>
                    </button>

                    {isEventSynced && (
                      <button
                        onClick={() => handleDeleteSync(ass)}
                        disabled={isCurrentlyProcessing || isBulkSyncing}
                        className="p-2 bg-rose-50 border border-rose-150 text-rose-700 hover:bg-rose-100 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                        title="Remove Google event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredAssessments.length === 0 && (
              <div className="py-12 border border-dashed border-slate-200 rounded-2xl text-center bg-slate-50">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <h5 className="text-xs font-bold text-slate-600">No Assessments Matches Found</h5>
                <p className="text-[10px] text-slate-400 mt-1">There are no evaluation milestones matching this view.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
