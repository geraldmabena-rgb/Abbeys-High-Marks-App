/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  HelpCircle,
  Users,
  Search,
  CheckSquare,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  FileText,
  Bookmark,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { SchoolClass, Student, AttendanceRecord, AttendanceStatus } from '../types';
import { getStudentPic } from './StudentManager';

interface AttendanceRegisterProps {
  classes: SchoolClass[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  students: Student[];
  attendance: AttendanceRecord[];
  onUpdateAttendance: (date: string, studentId: string, status: AttendanceStatus, remarks?: string) => void;
  onBulkUpdateAttendance: (date: string, status: AttendanceStatus) => void;
}

export default function AttendanceRegister({
  classes,
  selectedClassId,
  onSelectClass,
  students,
  attendance,
  onUpdateAttendance,
  onBulkUpdateAttendance,
}: AttendanceRegisterProps) {
  const [selectedDate, setSelectedDate] = useState<string>('2026-06-01');
  const [searchText, setSearchText] = useState('');

  const activeClass = classes.find(c => c.id === selectedClassId);

  // Filter students based on search string
  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchText.toLowerCase()) ||
    s.studentId.toLowerCase().includes(searchText.toLowerCase())
  );

  // Grab the attendance records for the selected class and date
  const classAttendanceForDate = attendance.filter(
    r => r.classId === selectedClassId && r.date === selectedDate
  );

  // Calculate stats for today/the selected date
  const totalStudents = students.length;
  const presentCount = classAttendanceForDate.filter(r => r.status === 'present').length;
  const lateCount = classAttendanceForDate.filter(r => r.status === 'late').length;
  const absentCount = classAttendanceForDate.filter(r => r.status === 'absent').length;
  const excusedCount = classAttendanceForDate.filter(r => r.status === 'excused').length;
  const markedCount = classAttendanceForDate.length;

  const attendanceRate = totalStudents > 0 
    ? Math.round(((presentCount + lateCount + excusedCount) / totalStudents) * 100)
    : 100;

  // Let's compute individual historical statistics for each student in this class
  // across all logged dates to find at-risk students
  const classDates = Array.from(
    new Set(attendance.filter(r => r.classId === selectedClassId).map(r => r.date))
  );

  const studentStats = students.map(s => {
    const records = attendance.filter(r => r.classId === selectedClassId && r.studentId === s.id);
    const totalDays = records.length;
    const daysAttended = records.filter(r => r.status === 'present' || r.status === 'late' || r.status === 'excused').length;
    const rate = totalDays > 0 ? Math.round((daysAttended / totalDays) * 100) : 100;
    const absentDaysCount = records.filter(r => r.status === 'absent').length;

    return {
      student: s,
      rate,
      totalDays,
      absentDaysCount,
    };
  });

  const atRiskStudents = studentStats.filter(s => s.rate < 85 && s.totalDays > 0);

  // Handle status update
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    const existing = classAttendanceForDate.find(r => r.studentId === studentId);
    onUpdateAttendance(selectedDate, studentId, status, existing?.remarks || '');
  };

  // Handle remarks update
  const handleRemarksChange = (studentId: string, remarks: string) => {
    const existing = classAttendanceForDate.find(r => r.studentId === studentId);
    const status = existing ? existing.status : 'present'; // Default to present if they types remark first
    onUpdateAttendance(selectedDate, studentId, status, remarks);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="attendance-register-component">
      {/* Top Controls Grid */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-md font-bold text-slate-800 flex items-center gap-1.5 font-display">
              <UserCheck className="w-5 h-5 text-indigo-600" />
              Abbeys Roll Call Register
            </h2>
            <p className="text-xs text-slate-400 font-semibold">
              Daily syllabus check-in, tracking present rates and keeping guard notes synchronized.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Classroom Select */}
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest pl-1 mb-1">Target Class</span>
              <select
                value={selectedClassId}
                onChange={(e) => onSelectClass(e.target.value)}
                className="text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl py-2 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.subject})
                  </option>
                ))}
              </select>
            </div>

            {/* Date Select */}
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest pl-1 mb-1">Log Date</span>
              <div className="relative">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl py-1.5 px-3 text-slate-800 focus:outline-none transition-all cursor-pointer font-sans pl-8"
                />
                <Calendar className="w-3.5 h-3.5 absolute left-2.5 top-3 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics and Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="attendance-stats">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Attendance Rate</p>
            <h3 className={`text-2xl font-black ${attendanceRate >= 90 ? 'text-emerald-700' : 'text-amber-700'}`}>
              {attendanceRate}%
            </h3>
            <p className="text-[10px] text-slate-400 font-semibold">{presentCount} of {totalStudents} present</p>
          </div>
          <div className={`p-3 rounded-xl ${attendanceRate >= 90 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Absent / Excused</p>
            <h3 className="text-2xl font-black text-rose-700">{absentCount} <span className="text-xs text-slate-400 font-bold">absent</span> / <span className="text-slate-800">{excusedCount}</span></h3>
            <p className="text-[10px] text-slate-400 font-semibold">{lateCount} late markers recorded</p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-2xs col-span-1 md:col-span-2">
          <div className="space-y-2.5 w-full">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Bulk Register Tools</p>
            <div className="flex gap-2">
              <button
                onClick={() => onBulkUpdateAttendance(selectedDate, 'present')}
                className="flex-1 py-1.5 px-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/50 rounded-xl text-[10px] font-black tracking-tight transition-all cursor-pointer text-center"
              >
                Mark All Present ✓
              </button>
              <button
                onClick={() => onBulkUpdateAttendance(selectedDate, 'absent')}
                className="flex-1 py-1.5 px-3 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/50 rounded-xl text-[10px] font-black tracking-tight transition-all cursor-pointer text-center"
              >
                Mark All Absent ✗
              </button>
              <button
                onClick={() => onBulkUpdateAttendance(selectedDate, 'excused')}
                className="flex-1 py-1.5 px-3 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/50 rounded-xl text-[10px] font-black tracking-tight transition-all cursor-pointer text-center"
              >
                Mark All Excused
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left main grid list: Student Roll Register list */}
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 font-display">Roster Attendance Roll</h3>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5">Please check boxes to mark students for: {selectedDate}</p>
            </div>
            {/* Search Input */}
            <div className="relative w-full sm:w-60">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search by student or ID..."
                className="w-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 rounded-xl py-1.5 pl-8 pr-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-505 transition-all"
              />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-150 text-[10px] uppercase font-black text-slate-400 tracking-wider">
                  <th className="py-2.5 px-3 w-12 text-center">No.</th>
                  <th className="py-2.5 px-3">Student Profile</th>
                  <th className="py-2.5 px-3 w-72 text-center">Attendance Status</th>
                  <th className="py-2.5 px-3 min-w-[150px]">Remarks / Excuse Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredStudents.map((stud, idx) => {
                  const record = classAttendanceForDate.find(r => r.studentId === stud.id);
                  const status = record ? record.status : 'present'; // Default fallback internally
                  const remarks = record?.remarks || '';

                  return (
                    <tr key={stud.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Class index */}
                      <td className="py-3 px-3 text-center text-[10px] font-bold text-slate-400 font-mono">
                        {idx + 1}
                      </td>

                      {/* Name profile */}
                      <td className="py-3 px-3 font-sans">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={stud.photoUrl || getStudentPic(stud.studentId || stud.id, stud.name)}
                            alt={stud.name}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-3xs shrink-0 select-none"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block text-xs leading-none">{stud.name}</span>
                            <span className="text-[9px] text-slate-400 font-bold font-mono mt-1 block uppercase">{stud.studentId}</span>
                          </div>
                        </div>
                      </td>

                      {/* Visual status toggle pills */}
                      <td className="py-3 px-3">
                        <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-100 w-full justify-between gap-1 max-w-sm mx-auto">
                          {([
                            { id: 'present', label: 'Present', color: 'bg-emerald-100 text-emerald-800 border-emerald-200/40 shadow-xs' },
                            { id: 'late', label: 'Late', color: 'bg-amber-100 text-amber-800 border-amber-200/45 shadow-xs' },
                            { id: 'absent', label: 'Absent', color: 'bg-rose-100 text-rose-800 border-rose-200/40 shadow-xs' },
                            { id: 'excused', label: 'Excused', color: 'bg-blue-100 text-blue-800 border-blue-200/40 shadow-xs' }
                          ] as const).map(pill => {
                            const isSelected = status === pill.id;
                            return (
                              <button
                                key={pill.id}
                                onClick={() => handleStatusChange(stud.id, pill.id)}
                                className={`flex-1 text-[10px] font-black tracking-tight py-1 px-2 rounded-lg transition-all cursor-pointer ${
                                  isSelected 
                                    ? `${pill.color} font-black scale-[1.03]` 
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {pill.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      {/* Inline remarks field */}
                      <td className="py-3 px-3">
                        <input
                          type="text"
                          value={remarks}
                          onChange={(e) => handleRemarksChange(stud.id, e.target.value)}
                          placeholder="No commentary..."
                          className="w-full text-[11px] font-semibold bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 rounded-lg py-1 px-2 text-slate-800 focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-300"
                        />
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 italic font-medium">
                      No matching student name or identifier found in class directory.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column: Class Analytics & At Risk list */}
        <div className="space-y-6">
          
          {/* Risk alerts panel */}
          <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-4 shadow-sm">
            <div>
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 font-display">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                At-risk Attendance Alarm (&lt; 85%)
              </h3>
              <p className="text-[10px] text-slate-450 mt-1 font-semibold">Continuous evaluation compliance threshold audit.</p>
            </div>

            <div className="space-y-2.5">
              {atRiskStudents.map((rs, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-rose-50/50 border border-rose-100 rounded-2xl">
                  <div>
                    <span className="font-extrabold text-slate-800 text-xs block leading-none">{rs.student.name}</span>
                    <span className="text-[9px] text-slate-405 font-mono mt-1 block font-bold">{rs.student.studentId}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-rose-700 font-mono block leading-none">{rs.rate}%</span>
                    <span className="text-[8px] text-rose-500 font-bold mt-1 block">{rs.absentDaysCount} absences</span>
                  </div>
                </div>
              ))}
              {atRiskStudents.length === 0 && (
                <div className="text-center py-6 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-[11px] text-slate-450 italic font-semibold">
                  All active rosters maintain excellent attendance records!
                </div>
              )}
            </div>
          </div>

          {/* Quick class log calendar index */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-850 text-white p-5 rounded-3xl space-y-4 shadow-md">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-indigo-200 flex items-center gap-1.5 uppercase tracking-widest leading-none">
                <Bookmark className="w-4 h-4 text-emerald-400" />
                Syllabus Log Calendar
              </h4>
              <p className="text-[10px] text-slate-300 font-semibold">Logged checkpoints for the active subject stream.</p>
            </div>

            <div className="space-y-2 text-xs">
              {classDates.map((dateStr, idx) => {
                const dayRecs = attendance.filter(r => r.classId === selectedClassId && r.date === dateStr);
                const activeAbs = dayRecs.filter(r => r.status === 'absent').length;
                const activePres = dayRecs.filter(r => r.status === 'present').length;
                const activeLate = dayRecs.filter(r => r.status === 'late').length;

                return (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedDate(dateStr)}
                    className="flex items-center justify-between p-2.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl cursor-transition select-pointer select-none transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-300" />
                      <span className="font-extrabold font-mono text-slate-100">{dateStr}</span>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono text-[9px] font-black text-slate-200">
                      <span className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-500/10">P:{activePres + activeLate}</span>
                      <span className="bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded border border-rose-500/10">A:{activeAbs}</span>
                    </div>
                  </div>
                );
              })}
              {classDates.length === 0 && (
                <p className="text-[10px] text-indigo-200 italic">No attendance records documented yet.</p>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
