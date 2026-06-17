/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  GraduationCap,
  TrendingUp,
  Send,
  MessageSquare,
  Search,
  FileText,
  Check,
  Activity,
  Award,
  AlertCircle,
  Calendar,
  Layers,
  Sparkles,
  BookOpen,
  ArrowRight,
  ShieldAlert,
  Sliders,
  CheckSquare
} from 'lucide-react';
import { SchoolClass, Student, Assessment, GradeRecord, AttendanceRecord } from '../types';

// Let's define some mock teachers to pair with class ids for the Admin Progress Tracker
const CLASS_TEACHERS: { [classId: string]: { name: string; avatar: string; email: string; lastActivity: string } } = {
  'class-1': { name: 'Mr. David Finch', avatar: 'DF', email: 'd.finch@abbeyshigh.ac.zw', lastActivity: 'Updated Form 2 Quiz grades 12m ago' },
  'class-2': { name: 'Dr. Evelyn Perez', avatar: 'EP', email: 'e.perez@abbeyshigh.ac.zw', lastActivity: 'Adjusted Wave Optics Lab reports 1h ago' },
  'class-3': { name: 'Mrs. Abigail Moyo', avatar: 'AM', email: 'a.moyo@abbeyshigh.ac.zw', lastActivity: 'Completed Organic Chem Paper 3 marking 30m ago' },
};

function calculateGradeLetter(score: number, maxMarks: number) {
  const pct = (score / maxMarks) * 100;
  if (pct >= 90) return { letter: 'A', bg: 'bg-emerald-50 text-emerald-700 border-emerald-100', text: 'Excellent' };
  if (pct >= 80) return { letter: 'B', bg: 'bg-teal-50 text-teal-700 border-teal-100', text: 'Very Good' };
  if (pct >= 70) return { letter: 'C', bg: 'bg-sky-50 text-sky-700 border-sky-100', text: 'Good Achievement' };
  if (pct >= 60) return { letter: 'D', bg: 'bg-amber-50 text-amber-700 border-amber-100', text: 'Satisfactory' };
  return { letter: 'F', bg: 'bg-rose-50 text-rose-700 border-rose-100', text: 'Requires Remediation' };
}

// ==========================================
// 1. ADMIN DASHBOARD - TEACHER PROGRESS MONITORING
// ==========================================
interface AdminDashboardProps {
  classes: SchoolClass[];
  studentsByClass: { [classId: string]: Student[] };
  assessments: Assessment[];
  grades: GradeRecord[];
  attendance?: AttendanceRecord[];
  onTriggerNotification: (msg: string) => void;
}

export function AdminDashboard({
  classes,
  studentsByClass,
  assessments,
  grades,
  attendance = [],
  onTriggerNotification,
}: AdminDashboardProps) {
  const [selectedReviewClass, setSelectedReviewClass] = useState<string | null>(null);
  const [approvedAssessments, setApprovedAssessments] = useState<string[]>([]);
  const [activitySearch, setActivitySearch] = useState('');

  // Timeline logs simulation
  const adminLogs = [
    { time: '10:52 AM', tag: 'Mrs. Abigail Moyo', details: 'Averaged 3 papers for Form 6 Chemistry unit', type: 'grade' },
    { time: '10:15 AM', tag: 'Mr. David Finch', details: 'Created geometry trial check assessment', type: 'assess' },
    { time: '09:44 AM', tag: 'System Roster', details: 'Synchronized student enrollment directory (23 students)', type: 'system' },
    { time: 'System Log', tag: 'Roll Call Register', details: 'Real-time daily roster summary calculated and locked', type: 'system' },
  ];

  const overallAttendancePct = (() => {
    const list = attendance || [];
    if (list.length === 0) return 96;
    const attended = list.filter(r => r.status === 'present' || r.status === 'late' || r.status === 'excused').length;
    return Math.round((attended / list.length) * 100);
  })();

  return (
    <div className="space-y-6 animate-fade-in" id="admin-dashboard-container">
      {/* Admin Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="admin-stats-grid">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Classrooms</p>
            <h3 className="text-2xl font-black text-slate-800">{classes.length}</h3>
            <p className="text-[10px] text-slate-400 font-semibold">Registered Academic Streams</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Graded Assessments</p>
            <h3 className="text-2xl font-black text-emerald-700">{assessments.length}</h3>
            <p className="text-[10px] text-slate-405 font-semibold">Checkpoint & IGCSE & A-Level</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Teacher Progress State</p>
            <h3 className="text-2xl font-black text-amber-700">92% Average</h3>
            <p className="text-[10px] text-amber-500 font-semibold">Marksheets filled & synchronized</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Overall Attendance Rate</p>
            <h3 className="text-2xl font-black text-blue-700">{overallAttendancePct}%</h3>
            <p className="text-[10px] text-slate-400 font-semibold">Checks & excuses synchronized</p>
          </div>
          <div className="p-3 bg-blue-50 text-indigo-600 rounded-xl">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Section split: Teachers list (70%) and timeline logs (30%) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Teachers Progress List */}
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
                <Sliders className="w-4 h-4 text-indigo-600" />
                Teacher Progress Tracker
              </h2>
              <p className="text-xs text-slate-450 font-semibold mt-1">
                Auditing active marks entry completion, test weightages, and multi-paper test structures by teacher.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {classes.map((cls) => {
              const teacher = CLASS_TEACHERS[cls.id] || {
                name: 'Substitute Teacher',
                avatar: 'Sub',
                email: 'substitute@abbeyshigh.ac.zw',
                lastActivity: 'No recent updates',
              };

              const clsAssessments = assessments.filter(a => a.classId === cls.id);
              const clsStudents = studentsByClass[cls.id] || [];
              const totalPossibleGradesCount = clsStudents.length * clsAssessments.length;

              // Calculate how many grades are filled in
              let filledGradesCount = 0;
              clsAssessments.forEach(assess => {
                clsStudents.forEach(stu => {
                  const hasGrade = grades.some(g => g.studentId === stu.id && g.assessmentId === assess.id);
                  if (hasGrade) filledGradesCount++;
                });
              });

              const completionPct = totalPossibleGradesCount > 0 
                ? Math.round((filledGradesCount / totalPossibleGradesCount) * 100) 
                : 0;

              return (
                <div 
                  key={cls.id} 
                  className="p-5 border border-slate-100 hover:border-slate-250 bg-slate-50/50 rounded-2xl transition-all space-y-4 group"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Teacher profile summary */}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                        {teacher.avatar}
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-855 flex items-center gap-1.5 leading-none">
                          {teacher.name}
                          <span className="text-[9px] font-bold bg-indigo-50 text-indigo-750 border border-indigo-100 rounded px-1.5 py-0.2">
                            {cls.subject} {cls.gradeLevel}
                          </span>
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 font-semibold">{teacher.email}</p>
                      </div>
                    </div>

                    {/* Completion rate badge */}
                    <div className="text-right sm:text-right shrink-0">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-bold">Grading Status:</span>
                        <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                          completionPct >= 100 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                            : completionPct > 50 
                              ? 'bg-amber-50 text-amber-700 border-amber-100' 
                              : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {completionPct}% Complete
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1 font-semibold italic">{teacher.lastActivity}</p>
                    </div>
                  </div>

                  {/* Visual Completion bar */}
                  <div className="space-y-1">
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                      <div 
                        className={`h-full transition-all duration-500 rounded-full ${
                          completionPct >= 100 
                            ? 'bg-emerald-500' 
                            : completionPct > 50 
                              ? 'bg-amber-500' 
                              : 'bg-rose-500'
                        }`} 
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                      <span>{filledGradesCount} of {totalPossibleGradesCount} cells recorded</span>
                      <span>{clsAssessments.length} Active Assessments</span>
                    </div>
                  </div>

                  {/* Assessments and paper averaging highlight */}
                  <div className="bg-white border border-slate-150/70 rounded-xl p-3 space-y-2.5">
                    <p className="text-[10px] uppercase font-black tracking-wider text-slate-450">Tracked Test Modules</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {clsAssessments.map(ass => {
                        const isApproved = approvedAssessments.includes(ass.id);
                        return (
                          <div key={ass.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs">
                            <div className="font-semibold text-slate-705 truncate pr-2">
                              <span>{ass.name}</span>
                              <div className="text-[9px] text-slate-400 flex items-center gap-1 font-semibold mt-0.5">
                                <span className="bg-indigo-50 text-indigo-700 px-1 rounded font-bold">
                                  {ass.type || 'Monthly'}
                                </span>
                                <span>• {ass.papersCount || 1} {ass.papersCount && ass.papersCount > 1 ? 'Papers (Averaged)' : 'Paper'}</span>
                              </div>
                            </div>

                            <button 
                              onClick={() => {
                                if (isApproved) {
                                  setApprovedAssessments(prev => prev.filter(id => id !== ass.id));
                                  onTriggerNotification(`Reopened marksheet portfolio for ${ass.name}.`);
                                } else {
                                  setApprovedAssessments(prev => [...prev, ass.id]);
                                  onTriggerNotification(`Formally LOCKED and APPROVED ${ass.name} markbook.`);
                                }
                              }}
                              className={`py-1 px-2 rounded-md font-bold text-[10px] transition-all cursor-pointer ${
                                isApproved 
                                  ? 'bg-emerald-600 text-white shadow-xs' 
                                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100'
                              }`}
                            >
                              {isApproved ? 'Approved ✓' : 'Approve Marks'}
                            </button>
                          </div>
                        );
                      })}
                      {clsAssessments.length === 0 && (
                        <p className="text-[10px] text-slate-450 italic col-span-2">No active tests built for this stream yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: Campus Activity Logs */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-display">
              <Activity className="w-4 h-4 text-emerald-600" />
              Live Audit Trails
            </h3>
            <p className="text-[11px] text-slate-450 mt-1 font-semibold">Real-time simulation of grading entries across Abbeys High academic streams.</p>
          </div>

          <div className="space-y-3.5">
            {adminLogs.map((log, index) => (
              <div key={index} className="flex gap-3 text-xs leading-relaxed border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0 animate-ping"></div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-800">{log.tag}</span>
                    <span className="text-[9px] text-slate-400 font-mono">{log.time}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">{log.details}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/60 space-y-2">
            <h4 className="text-xs font-bold text-indigo-805 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Admin Memo
            </h4>
            <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
              Ensure all Form 4 Checkpoint and A-Level monthly paperwork records are finalized for parental dispatch prior to high-school coordination assembly. Let teachers double-check averaged formulas for multi-paper exams.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. STUDENT PORTAL - INDIVIDUAL PERFORMANCE PROFILE VIEW
// ==========================================
interface StudentPortalProps {
  classes: SchoolClass[];
  studentsByClass: { [classId: string]: Student[] };
  assessments: Assessment[];
  grades: GradeRecord[];
  attendance?: AttendanceRecord[];
}

export function StudentPortal({
  classes,
  studentsByClass,
  assessments,
  grades,
  attendance = [],
}: StudentPortalProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // Collect all students from all classes and deduplicate them
  const allStudentsList: { student: Student; assocClasses: SchoolClass[] }[] = [];
  classes.forEach(cls => {
    const roster = studentsByClass[cls.id] || [];
    roster.forEach(stu => {
      const idx = allStudentsList.findIndex(e => e.student.studentId === stu.studentId);
      if (idx !== -1) {
        if (!allStudentsList[idx].assocClasses.some(c => c.id === cls.id)) {
          allStudentsList[idx].assocClasses.push(cls);
        }
      } else {
        allStudentsList.push({
          student: stu,
          assocClasses: [cls]
        });
      }
    });
  });

  const activeStudentProfile = allStudentsList.find(e => e.student.id === selectedStudentId);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 shadow-sm animate-fade-in" id="student-portal-container">
      
      {/* Student selection header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
            <GraduationCap className="w-5 h-5 text-indigo-650" />
            Abbeys Student Performance Terminal
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">
            Access secure personal portfolios, marks cards, and teacher remarks.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label className="block text-[10px] font-bold text-indigo-650 uppercase tracking-wider mb-1 font-display">Select Student Profile To Simulate</label>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full text-xs font-bold bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer"
          >
            <option value="">-- Click to Select Student Profile --</option>
            {allStudentsList.map(e => (
              <option key={e.student.id} value={e.student.id}>
                {e.student.name} ({e.student.studentId} - {e.assocClasses.map(c => c.name).join(', ')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeStudentProfile ? (
        <div className="space-y-6">
          
          {/* Student Profile Card Header */}
          <div className="bg-indigo-600 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md shadow-indigo-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/10 text-white flex items-center justify-center text-xl font-black">
                {activeStudentProfile.student.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-md font-bold leading-none">{activeStudentProfile.student.name}</h3>
                <p className="text-xs text-indigo-150 mt-1 font-semibold">Student ID: {activeStudentProfile.student.studentId}</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="bg-white/10 px-3.5 py-1.5 rounded-xl text-center">
                <span className="block text-[9px] uppercase tracking-wider text-indigo-200">Forms Enrolled</span>
                <span className="font-bold text-xs">
                  {activeStudentProfile.assocClasses.map(c => c.gradeLevel).join(', ')}
                </span>
              </div>
              <div className="bg-white/10 px-3.5 py-1.5 rounded-xl text-center">
                <span className="block text-[9px] uppercase tracking-wider text-indigo-200">Target Stream</span>
                <span className="font-bold text-xs">
                  {activeStudentProfile.assocClasses.map(c => c.program || 'IGCSE').join(' | ')}
                </span>
              </div>
            </div>
          </div>

          {/* Attendance Overview Card */}
          {(() => {
            const list = attendance || [];
            const studentRecs = list.filter(r => r.studentId === activeStudentProfile.student.id);
            const totalDays = studentRecs.length;
            const presentDays = studentRecs.filter(r => r.status === 'present').length;
            const lateDays = studentRecs.filter(r => r.status === 'late').length;
            const excusedDays = studentRecs.filter(r => r.status === 'excused').length;
            const absentDays = studentRecs.filter(r => r.status === 'absent').length;

            const rate = totalDays > 0 ? Math.round(((presentDays + lateDays + excusedDays) / totalDays) * 100) : 100;

            return (
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center gap-4">
                  <div className={`p-4 rounded-2xl ${rate >= 90 ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 border border-rose-100 text-rose-800'} text-center w-20 shrink-0`}>
                    <span className="block text-[9px] uppercase font-black text-slate-500 leading-none mb-1">Rate</span>
                    <span className="text-xl font-black">{rate}%</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 font-display">Attendance Standing</h4>
                    <p className="text-[11px] text-slate-550 font-semibold">{presentDays + lateDays + excusedDays} out of {totalDays} logged days attended.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 justify-between border-y md:border-y-0 md:border-x border-slate-250 px-0 md:px-6 py-4 md:py-0">
                  <div className="text-center flex-1">
                    <span className="block text-[9px] uppercase font-bold text-slate-400 font-display">Present</span>
                    <span className="text-sm font-black text-emerald-700">{presentDays}</span>
                  </div>
                  <div className="text-center flex-1">
                    <span className="block text-[9px] uppercase font-bold text-slate-400 font-display">Late</span>
                    <span className="text-sm font-black text-amber-705">{lateDays}</span>
                  </div>
                  <div className="text-center flex-1">
                    <span className="block text-[9px] uppercase font-bold text-slate-400 font-display">Excused</span>
                    <span className="text-sm font-black text-blue-750">{excusedDays}</span>
                  </div>
                  <div className="text-center flex-1">
                    <span className="block text-[9px] uppercase font-bold text-slate-400 font-display">Absent</span>
                    <span className="text-sm font-black text-rose-705">{absentDays}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-display">Recent Roll Logs</h5>
                  <div className="max-h-24 overflow-y-auto space-y-1 pr-1 text-[11px]">
                    {studentRecs.map((rec, rIdx) => {
                      const cls = classes.find(c => c.id === rec.classId);
                      return (
                        <div key={rec.id || rIdx} className="flex justify-between items-center bg-white border border-slate-100 p-1.5 rounded-lg shadow-2xs">
                          <span className="font-bold text-slate-600 font-mono">{rec.date} <span className="text-[9px] font-sans text-slate-400 font-bold">({cls?.name})</span></span>
                          <span className={`px-1.5 py-0.2 rounded font-extrabold text-[9px] capitalize ${
                            rec.status === 'present' ? 'bg-emerald-50 text-emerald-700' :
                            rec.status === 'late' ? 'bg-amber-50 text-amber-700' :
                            rec.status === 'excused' ? 'bg-blue-50 text-blue-700' :
                            'bg-rose-50 text-rose-700'
                          }`}>
                            {rec.status}
                          </span>
                        </div>
                      );
                    })}
                    {studentRecs.length === 0 && (
                      <p className="text-slate-400 text-[10px] font-medium italic">No attendance records registered yet.</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Subject-Wise Marks Sheets cards list */}
          <div className="space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">My Classes & Monthly Test Breakdowns</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeStudentProfile.assocClasses.map(cls => {
                const clsAssessments = assessments.filter(a => a.classId === cls.id);
                const teacher = CLASS_TEACHERS[cls.id] || { name: 'Faculty Instructor' };

                return (
                  <div key={cls.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 hover:shadow-xs transition-all flex flex-col justify-between">
                    <div>
                      {/* Class Info Header */}
                      <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{cls.subject}</h4>
                          <span className="font-bold text-slate-800 text-sm">{cls.name}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-450 italic">Instructor: {teacher.name}</span>
                      </div>

                      {/* Assessments & Multi-paper configurations */}
                      <div className="space-y-3">
                        {clsAssessments.map(assess => {
                          const grade = grades.find(g => g.studentId === activeStudentProfile.student.id && g.assessmentId === assess.id);
                          const hasGrade = grade !== undefined;
                          const letterDetails = hasGrade ? calculateGradeLetter(grade.score, assess.maxMarks) : null;

                          return (
                            <div key={assess.id} className="p-3 bg-slate-50 border border-slate-100/60 rounded-xl space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700">{assess.name}</span>
                                <span className={`text-[10px] font-black tracking-normal px-2 py-0.5 rounded ${
                                  assess.type === 'Monthly' ? 'bg-indigo-50 text-indigo-700' : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {assess.type || 'Monthly'}
                                </span>
                              </div>

                              {/* Multi Paper averaging explanation */}
                              {assess.papersCount && assess.papersCount > 1 ? (
                                <div className="space-y-2 pt-1 border-t border-slate-100/40">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {Array.from({ length: assess.papersCount }).map((_, paperIdx) => {
                                      const pScores = grade?.paperScores || [];
                                      const pVal = pScores[paperIdx] !== undefined ? pScores[paperIdx] : '-';
                                      return (
                                        <div key={paperIdx} className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-center font-mono">
                                          <span className="block text-[8px] uppercase font-bold text-slate-400">Paper {paperIdx + 1}</span>
                                          <span className="text-xs font-black text-slate-700">{pVal}</span>
                                        </div>
                                      );
                                    })}
                                    <div className="ml-auto flex items-center gap-1">
                                      <span className="text-[10px] text-indigo-650 font-bold">Computed Average:</span>
                                      <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100 font-mono">
                                        {hasGrade ? grade.score : '-'} / {assess.maxMarks}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-end justify-between leading-none pt-1">
                                  <span className="text-[10px] text-slate-400 font-semibold font-mono">
                                    Received: <span className="font-bold text-slate-700 text-xs">{hasGrade ? grade.score : '-'}</span> / {assess.maxMarks} pts
                                  </span>
                                </div>
                              )}

                              {/* Grade Letter + Comment Remark */}
                              {hasGrade && (
                                <div className="pt-2 border-t border-slate-150/40 flex items-center justify-between gap-3 flex-wrap">
                                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                                    <Award className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Result:</span>
                                    <span className={`${letterDetails?.bg} font-black px-2 py-0.2 rounded border`}>
                                      Grade {letterDetails?.letter} — {letterDetails?.text}
                                    </span>
                                  </div>
                                  
                                  {grade.remarks ? (
                                    <p className="text-[10px] text-slate-500 italic max-w-xs shrink-0 font-medium">
                                      "{grade.remarks}"
                                    </p>
                                  ) : (
                                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">No formal remark</p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {clsAssessments.length === 0 && (
                          <div className="text-center py-6 text-slate-400 italic">No exams graded yet for this classroom group.</div>
                        )}
                      </div>
                    </div>

                    {/* Simple summary comparison for student confidence */}
                    {clsAssessments.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-150/50 bg-indigo-50/20 p-2.5 rounded-xl border border-indigo-100/30">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                          <span>Syllabus Target</span>
                          <span className="text-indigo-700">Course Average: 84.5%</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-md font-bold text-slate-600">Select Profile in Finder</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
            Please pick a student name in the roll list above to securely fetch and decrypt their current Form marks index.
          </p>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. PARENT HUB - MONITOR CHILD GRADES & CONSULTATION FEEDBACK
// ==========================================
interface ParentHubProps {
  classes: SchoolClass[];
  studentsByClass: { [classId: string]: Student[] };
  assessments: Assessment[];
  grades: GradeRecord[];
  attendance?: AttendanceRecord[];
  onTriggerNotification: (msg: string) => void;
}

export function ParentHub({
  classes,
  studentsByClass,
  assessments,
  grades,
  attendance = [],
  onTriggerNotification,
}: ParentHubProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [feedbackText, setFeedbackText] = useState('');
  const [activeTeacherToMessage, setActiveTeacherToMessage] = useState<string>('');
  const [signedDeclaration, setSignedDeclaration] = useState(false);

  // Group students lists for parent picker
  const allStudentsList: { student: Student; assocClasses: SchoolClass[] }[] = [];
  classes.forEach(cls => {
    const roster = studentsByClass[cls.id] || [];
    roster.forEach(stu => {
      const idx = allStudentsList.findIndex(e => e.student.studentId === stu.studentId);
      if (idx !== -1) {
        if (!allStudentsList[idx].assocClasses.some(c => c.id === cls.id)) {
          allStudentsList[idx].assocClasses.push(cls);
        }
      } else {
        allStudentsList.push({
          student: stu,
          assocClasses: [cls]
        });
      }
    });
  });

  const activeStudentProfile = allStudentsList.find(e => e.student.id === selectedStudentId);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim() || !activeTeacherToMessage) {
      alert('Please write a feedback note and select class instructor.');
      return;
    }
    onTriggerNotification(`Message successfully dispatched to Abbeys High system server. Feedback logged!`);
    setFeedbackText('');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 shadow-sm animate-fade-in" id="parent-hub-container">
      
      {/* Parent selection header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
            <MessageSquare className="w-5 h-5 text-amber-550" />
            Abbeys Parent Guardian Consultation Portal
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">
            Official monthly mark sheet review, teacher direct feedback channels, and academic sign-off.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label className="block text-[10px] font-bold text-amber-650 uppercase tracking-wider mb-1 font-display">Select Your Child's Name</label>
          <select
            value={selectedStudentId}
            onChange={(e) => {
              setSelectedStudentId(e.target.value);
              // Default to first teacher in student's classes
              const matched = allStudentsList.find(s => s.student.id === e.target.value);
              if (matched && matched.assocClasses.length > 0) {
                setActiveTeacherToMessage(matched.assocClasses[0].id);
              }
            }}
            className="w-full text-xs font-bold bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer"
          >
            <option value="">-- Choose Child Profile --</option>
            {allStudentsList.map(e => (
              <option key={e.student.id} value={e.student.id}>
                {e.student.name} ({e.student.studentId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeStudentProfile ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* Left 2 Cols: Comprehensive Student Report Detail */}
          <div className="xl:col-span-2 space-y-6">
            
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/60 shadow-2xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Reviewing Record for</h4>
                  <p className="text-md font-black text-slate-800">{activeStudentProfile.student.name}</p>
                </div>
                <div className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-3 py-1 rounded-full border border-amber-200/50">
                  Form Class stream: {activeStudentProfile.assocClasses.map(c => c.name).join(', ')}
                </div>
              </div>

              {/* Progress declaration signing tool */}
              <div className="bg-amber-50/50 border border-amber-200/40 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h5 className="text-[11px] font-bold text-amber-900 uppercase">Monthly Sign-off Verification</h5>
                  <p className="text-[10px] text-slate-500 font-medium">Verify your child's multi-paper averaged results for the past examination cycle.</p>
                </div>

                <button
                  onClick={() => {
                    setSignedDeclaration(!signedDeclaration);
                    onTriggerNotification(
                      !signedDeclaration 
                        ? 'Guardian academic signature logged! Thank you.' 
                        : 'Cleared report signature.'
                    );
                  }}
                  className={`py-2 px-4 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex items-center gap-1.5 ${
                    signedDeclaration 
                      ? 'bg-emerald-600 text-white' 
                      : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  {signedDeclaration ? 'Academic Sign-off complete ✓' : 'Sign and Submit Review'}
                </button>
              </div>

              {/* Child's Attendance Standing block */}
              {(() => {
                const list = attendance || [];
                const childRecs = list.filter(r => r.studentId === activeStudentProfile.student.id);
                const total = childRecs.length;
                const presents = childRecs.filter(r => r.status === 'present').length;
                const lates = childRecs.filter(r => r.status === 'late').length;
                const excused = childRecs.filter(r => r.status === 'excused').length;
                const absents = childRecs.filter(r => r.status === 'absent').length;

                const rate = total > 0 ? Math.round(((presents + lates + excused) / total) * 100) : 100;

                return (
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-150 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center text-xs font-black border ${
                        rate >= 90 ? 'bg-emerald-50 text-emerald-800 border-emerald-100' : 'bg-rose-50 border border-rose-100 text-rose-800'
                      }`}>
                        {rate}%
                      </div>
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 uppercase leading-none font-display">Attendance standing</h5>
                        <p className="text-[10px] text-slate-500 mt-1 font-semibold">{absents} unexplained absences in past academic logs.</p>
                      </div>
                    </div>

                    <div className="flex gap-4 text-center text-[10px] font-semibold text-slate-500">
                      <div>
                        <span className="block text-slate-405 text-[8px] uppercase">Attended</span>
                        <span className="text-slate-800 font-extrabold font-mono">{presents + lates + excused}</span>
                      </div>
                      <div>
                        <span className="block text-slate-405 text-[8px] uppercase font-display">Absent</span>
                        <span className="text-rose-600 font-extrabold font-mono">{absents}</span>
                      </div>
                      <div>
                        <span className="block text-slate-405 text-[8px] uppercase font-display">Excused</span>
                        <span className="text-blue-600 font-extrabold font-mono">{excused}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Class Papers lists specifically showcasing monthly averaged detail */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Official Graded Courses with Papers Breakdown</h3>

              <div className="space-y-4 font-sans">
                {activeStudentProfile.assocClasses.map(cls => {
                  const clsAssessments = assessments.filter(a => a.classId === cls.id);
                  return (
                    <div key={cls.id} className="bg-white border border-slate-150 rounded-2xl p-5 space-y-3.5 hover:border-slate-250 transition-colors">
                      <div className="flex justify-between items-center pb-2 border-b border-indigo-50">
                        <div>
                          <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">{cls.subject}</span>
                          <span className="font-bold text-slate-800 text-sm">{cls.name}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-450">Active syllabus ({cls.program})</span>
                      </div>

                      <div className="space-y-3">
                        {clsAssessments.map(ass => {
                          const grade = grades.find(g => g.studentId === activeStudentProfile.student.id && g.assessmentId === ass.id);
                          const hasGrade = grade !== undefined;
                          const letterDetails = hasGrade ? calculateGradeLetter(grade.score, ass.maxMarks) : null;

                          return (
                            <div key={ass.id} className="p-3 bg-slate-50/50 border border-slate-100 rounded-xl space-y-2">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-bold text-slate-750">{ass.name}</span>
                                <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-black font-mono">
                                  Term weight: {ass.weightage}%
                                </span>
                              </div>

                              {/* Showcase monthly paper averaging explicitly */}
                              {ass.papersCount && ass.papersCount > 1 ? (
                                <div className="p-2.5 bg-white border border-slate-150 rounded-lg">
                                  <div className="text-[10px] font-bold text-indigo-700 mb-1.5 flex items-center gap-1">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    This monthly test contains {ass.papersCount} papers averaged by the system:
                                  </div>
                                  <div className="flex gap-2 flex-wrap items-center">
                                    {Array.from({ length: ass.papersCount }).map((_, paperIdx) => {
                                      const pScores = grade?.paperScores || [];
                                      const val = pScores[paperIdx] !== undefined ? pScores[paperIdx] : '-';
                                      return (
                                        <div key={paperIdx} className="bg-slate-50 border border-slate-200 px-3 py-1 rounded text-center">
                                          <span className="block text-[8px] uppercase font-bold text-slate-400">Paper {paperIdx + 1}</span>
                                          <span className="text-xs font-bold text-slate-800 font-mono">{val}</span>
                                        </div>
                                      );
                                    })}
                                    <div className="ml-auto bg-indigo-50 border border-indigo-150 px-2.5 py-1 rounded text-right">
                                      <span className="block text-[8px] uppercase tracking-wider font-extrabold text-indigo-700">Calculated Average Mark</span>
                                      <span className="text-xs font-black text-indigo-900 font-mono">{hasGrade ? grade.score : '-'} / {ass.maxMarks}</span>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-500 font-medium font-mono">
                                  Standard Assessment: <span className="font-bold text-slate-700">{hasGrade ? grade.score : '-'}</span> / {ass.maxMarks} pt
                                </div>
                              )}

                              {hasGrade && (
                                <div className="pt-2 border-t border-slate-100 flex justify-between items-center gap-3 flex-wrap text-[10px]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-slate-450 font-bold">Grade Appraisal:</span>
                                    <span className={`${letterDetails?.bg} font-black border uppercase px-2 py-0.2 rounded-full`}>
                                      {letterDetails?.letter} — {letterDetails?.text}
                                    </span>
                                  </div>
                                  {grade.remarks && (
                                    <span className="text-slate-500 italic">Teacher log: "{grade.remarks}"</span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 1 Col: Parental Direct Consultation Message Box */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-2xs space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1 font-display">
                  <Send className="w-4 h-4 text-amber-550" />
                  Direct Consultation Message
                </h4>
                <p className="text-[10px] text-slate-405 font-bold">Initiate direct consultations regarding paper breakdowns or homework milestones.</p>
              </div>

              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Target Classroom Teacher</label>
                  <select
                    value={activeTeacherToMessage}
                    onChange={(e) => setActiveTeacherToMessage(e.target.value)}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer font-bold"
                  >
                    {activeStudentProfile.assocClasses.map(cls => {
                      const teacher = CLASS_TEACHERS[cls.id] || { name: 'Substitution Staff' };
                      return (
                        <option key={cls.id} value={cls.id}>
                          {cls.subject} — {teacher.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Consultation Feedback Note</label>
                  <textarea
                    rows={4}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    required
                    placeholder="Dear Instructor, I noticed a slight dip in Paper 2 results. We are working on coordinates at home, could you please supply extra geometry references? Thank you."
                    className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-indigo-500 transition-all font-semibold font-sans"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-sm hover:shadow-md transition-all cursor-pointer font-display"
                >
                  Send Consultation Note
                </button>
              </form>
            </div>

            {/* Submit Absence Excuse Note */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-2xs space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1 font-display">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  Submit Absence Excuse Note
                </h4>
                <p className="text-[10px] text-slate-405 font-bold">Provide official reasons for medical leaves or sporting absences.</p>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const excuseDate = data.get('excuseDate') as string;
                const excuseReason = data.get('excuseReason') as string;
                if (!excuseDate || !excuseReason) return;
                onTriggerNotification(`Dispatched absence justification for ${activeStudentProfile.student.name} on ${excuseDate}!`);
                e.currentTarget.reset();
              }} className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Absence Date</label>
                  <input
                    type="date"
                    name="excuseDate"
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Reason for Absence</label>
                  <input
                    type="text"
                    name="excuseReason"
                    required
                    placeholder="Medical leave - dental appointment"
                    className="w-full text-xs border border-slate-200 rounded-xl py-2.5 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 transition-all font-semibold font-sans"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-sm hover:shadow-md transition-all cursor-pointer font-display"
                >
                  Submit Official Excuse
                </button>
              </form>
            </div>

            <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/60 text-[10px] text-slate-505 leading-relaxed font-semibold">
              <h5 className="font-bold text-indigo-805 mb-1 flex items-center gap-1 uppercase">
                <AlertCircle className="w-3.5 h-3.5 text-indigo-500" />
                Monthly Assessment Rules
              </h5>
              Under Abbeys High academic handbook code of conduct, Monthly Test scores are strictly processed as equal-weight averages of Papers 1, 2, or 3. This guarantees continuous evaluation indicators remain safe, fair and transparent.
            </div>
          </div>

        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-md font-bold text-slate-600">Enter Student Account Name</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed animate-pulse">
            Please pick a child profile card from the selection dropdown above to access consultation schedules.
          </p>
        </div>
      )}
    </div>
  );
}
