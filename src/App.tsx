/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GraduationCap, RotateCcw, LayoutDashboard, FileSpreadsheet, BarChart3, BookOpen, UserCheck, Heart, Users, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { SchoolClass, Student, Assessment, GradeRecord, AttendanceRecord, AttendanceStatus } from './types';
import {
  INITIAL_CLASSES,
  INITIAL_STUDENTS_BY_CLASS,
  INITIAL_ASSESSMENTS,
  INITIAL_GRADES,
  INITIAL_ATTENDANCE,
} from './data/initialData';

import ClassSelector from './components/ClassSelector';
import GradebookGrid from './components/GradebookGrid';
import CsvUploader from './components/CsvUploader';
import AnalyticsPanel from './components/AnalyticsPanel';
import StudentManager from './components/StudentManager';
import ReportExportPanel from './components/ReportExportPanel';
import AttendanceRegister from './components/AttendanceRegister';
import { AdminDashboard, StudentPortal, ParentHub } from './components/RoleDashboards';
import CalendarSyncHub from './components/CalendarSyncHub';

export default function App() {
  // State from LocalStorage with clean fallbacks
  const [classes, setClasses] = useState<SchoolClass[]>(() => {
    const saved = localStorage.getItem('tmu_classes');
    return saved ? JSON.parse(saved) : INITIAL_CLASSES;
  });

  const [studentsByClass, setStudentsByClass] = useState<{ [classId: string]: Student[] }>(() => {
    const saved = localStorage.getItem('tmu_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS_BY_CLASS;
  });

  const [assessments, setAssessments] = useState<Assessment[]>(() => {
    const saved = localStorage.getItem('tmu_assessments');
    return saved ? JSON.parse(saved) : INITIAL_ASSESSMENTS;
  });

  const [grades, setGrades] = useState<GradeRecord[]>(() => {
    const saved = localStorage.getItem('tmu_grades');
    return saved ? JSON.parse(saved) : INITIAL_GRADES;
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('tmu_attendance');
    return saved ? JSON.parse(saved) : INITIAL_ATTENDANCE;
  });

  // Active Selections
  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    return classes[0]?.id || '';
  });

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(() => {
    const classAssess = assessments.filter(a => a.classId === classes[0]?.id);
    return classAssess[0]?.id || '';
  });

  // Action Mode tabs inside work view
  const [activeTab, setActiveTab] = useState<'gradebook' | 'upload_csv'>('gradebook');

  // Master navigation tabs switcher
  const [navigationTab, setNavigationTab] = useState<'gradebook' | 'students' | 'attendance' | 'calendar' | 'reports'>('gradebook');

  // Master Simulation Roles Switcher: 'admin' | 'teacher' | 'parent' | 'student'
  const [userRole, setUserRole] = useState<'admin' | 'teacher' | 'parent' | 'student'>('teacher');

  // Success Notification state
  const [notification, setNotification] = useState<string | null>(null);

  // Sync to localStorage on raw changes
  useEffect(() => {
    localStorage.setItem('tmu_classes', JSON.stringify(classes));
  }, [classes]);

  useEffect(() => {
    localStorage.setItem('tmu_students', JSON.stringify(studentsByClass));
  }, [studentsByClass]);

  useEffect(() => {
    localStorage.setItem('tmu_assessments', JSON.stringify(assessments));
  }, [assessments]);

  useEffect(() => {
    localStorage.setItem('tmu_grades', JSON.stringify(grades));
  }, [grades]);

  useEffect(() => {
    localStorage.setItem('tmu_attendance', JSON.stringify(attendance));
  }, [attendance]);

  // Show a temporary banner notification
  const triggerNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Helper selectors
  const activeClass = classes.find(c => c.id === selectedClassId);
  const activeAssessment = assessments.find(a => a.id === selectedAssessmentId);
  const activeStudents = selectedClassId ? studentsByClass[selectedClassId] || [] : [];
  const activeGrades = grades.filter(g => g.assessmentId === selectedAssessmentId);

  // Class selection handler
  const handleSelectClass = (classId: string) => {
    setSelectedClassId(classId);
    // Auto-select first assessment in this class
    const classAssess = assessments.filter(a => a.classId === classId);
    if (classAssess.length > 0) {
      setSelectedAssessmentId(classAssess[0].id);
    } else {
      setSelectedAssessmentId('');
    }
  };

  // Adding classroom
  const handleAddClass = (newClassData: Omit<SchoolClass, 'id'>) => {
    const generatedId = `class-${Date.now()}`;
    const newClassObj: SchoolClass = {
      id: generatedId,
      ...newClassData,
    };
    setClasses(prev => [...prev, newClassObj]);
    setStudentsByClass(prev => ({
      ...prev,
      [generatedId]: [],
    }));
    setSelectedClassId(generatedId);
    setSelectedAssessmentId('');
    triggerNotification(`Created Class "${newClassData.name}" successfully.`);
  };

  // Adding assessment
  const handleAddAssessment = (newAssessData: Omit<Assessment, 'id'>) => {
    const generatedId = `assess-${Date.now()}`;
    const newAssessObj: Assessment = {
      id: generatedId,
      ...newAssessData,
    };
    setAssessments(prev => [...prev, newAssessObj]);
    setSelectedAssessmentId(generatedId);
    triggerNotification(`Created Assessment "${newAssessData.name}" successful.`);
  };

  // Adding student inline to active class
  const handleAddStudent = (name: string, studentRollNumber: string) => {
    if (!selectedClassId) return;

    const generatedStudentId = `stud-${Date.now()}`;
    const newStudentObj: Student = {
      id: generatedStudentId,
      name,
      studentId: studentRollNumber,
    };

    setStudentsByClass(prev => ({
      ...prev,
      [selectedClassId]: [...(prev[selectedClassId] || []), newStudentObj],
    }));

    triggerNotification(`Enrolled student "${name}" inside ${activeClass?.name}.`);
  };

  // Master allocation enrollment
  const handleEnrollStudent = (name: string, studentRollNumber: string, classIds: string[], photoUrl?: string) => {
    const generatedStudentId = `stud-${Date.now()}`;
    const newStudentObj: Student = {
      id: generatedStudentId,
      name,
      studentId: studentRollNumber,
      photoUrl,
    };

    setStudentsByClass(prev => {
      const next = { ...prev };
      classIds.forEach(classId => {
        if (!next[classId]) next[classId] = [];
        if (!next[classId].some(s => s.studentId === studentRollNumber)) {
          next[classId] = [...next[classId], newStudentObj];
        }
      });
      return next;
    });

    triggerNotification(`Created and enrolled student profile "${name}" successfully.`);
  };

  // Removing student from a specific class
  const handleRemoveStudentFromClassId = (classId: string, studentId: string) => {
    setStudentsByClass(prev => ({
      ...prev,
      [classId]: (prev[classId] || []).filter(s => s.id !== studentId),
    }));
    triggerNotification('Unallocated student from classroom roster.');
  };

  // Bulk overwrite students inside a specific class
  const handleUpdateStudentsInClass = (classId: string, updatedList: Student[]) => {
    setStudentsByClass(prev => ({
      ...prev,
      [classId]: updatedList,
    }));
    triggerNotification('Roster allocations saved.');
  };

  // Update a single student's photo across all allocated classes
  const handleUpdateStudentPhoto = (studentId: string, photoUrl: string) => {
    setStudentsByClass(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(classId => {
        next[classId] = next[classId].map(student => {
          if (student.id === studentId || student.studentId === studentId) {
            return { ...student, photoUrl };
          }
          return student;
        });
      });
      return next;
    });
    triggerNotification('Student profile photo updated successfully.');
  };

  // Updating/upserting active grade
  const handleUpdateGrade = (studentId: string, score: number, remarks?: string, paperScores?: number[]) => {
    if (!selectedAssessmentId) return;

    setGrades(prev => {
      const idx = prev.findIndex(g => g.studentId === studentId && g.assessmentId === selectedAssessmentId);
      if (idx !== -1) {
        // Update
        const updated = [...prev];
        updated[idx] = { ...updated[idx], score, remarks, paperScores };
        return updated;
      } else {
        // Create new
        return [...prev, { studentId, assessmentId: selectedAssessmentId, score, remarks, paperScores }];
      }
    });
  };

  // Removing specific student grade
  const handleRemoveStudentGrade = (studentId: string) => {
    setGrades(prev => prev.filter(g => !(g.studentId === studentId && g.assessmentId === selectedAssessmentId)));
  };

  // Removing student from classroom group entirely
  const handleRemoveStudentFromClass = (studentId: string) => {
    if (!selectedClassId) return;

    // Delete student roster record
    setStudentsByClass(prev => ({
      ...prev,
      [selectedClassId]: prev[selectedClassId].filter(s => s.id !== studentId),
    }));

    // Cascade delete any grade records for this student
    setGrades(prev => prev.filter(g => g.studentId !== studentId));

    triggerNotification('Removed student and related grades.');
  };

  // CSV importer merge logic
  const handleCSVImportGrades = (newStudents: Student[], importedGrades: GradeRecord[]) => {
    if (!selectedClassId || !selectedAssessmentId) return;

    // Save and merge new students that didn't exist
    if (newStudents.length > 0) {
      setStudentsByClass(prev => ({
        ...prev,
        [selectedClassId]: [...(prev[selectedClassId] || []), ...newStudents],
      }));
    }

    // Merge grades: replace if matching studentId + assessmentId exist, else append
    setGrades(prev => {
      const filteredPrev = prev.filter(g => 
        !importedGrades.some(ig => ig.studentId === g.studentId && ig.assessmentId === selectedAssessmentId)
      );
      return [...filteredPrev, ...importedGrades];
    });

    triggerNotification(`Bulk imported ${importedGrades.length} marks for assessment!`);
    setActiveTab('gradebook'); // Swap back to main grid
  };

  // Bulk overwrite from mocks or reset
  const handleBulkUpdate = (updatedGrades: GradeRecord[]) => {
    setGrades(updatedGrades);
  };

  // Updating parent/individual attendance status
  const handleUpdateAttendance = (date: string, studentId: string, status: AttendanceStatus, remarks?: string) => {
    setAttendance(prev => {
      const idx = prev.findIndex(r => r.classId === selectedClassId && r.studentId === studentId && r.date === date);
      if (idx !== -1) {
        // Update existing record
        const next = [...prev];
        next[idx] = { ...next[idx], status, remarks };
        return next;
      } else {
        // Create new record
        const newRecord: AttendanceRecord = {
          id: `att-${Date.now()}-${studentId}`,
          classId: selectedClassId,
          studentId,
          date,
          status,
          remarks,
        };
        return [...prev, newRecord];
      }
    });
  };

  // Bulk update all students in class on date
  const handleBulkUpdateAttendance = (date: string, status: AttendanceStatus) => {
    const activeStudentsList = studentsByClass[selectedClassId] || [];
    setAttendance(prev => {
      // Filter out all previous entries for this class and date
      const filtered = prev.filter(r => !(r.classId === selectedClassId && r.date === date));
      // Create fresh entries
      const fresh = activeStudentsList.map((s, idx) => ({
        id: `att-bulk-${Date.now()}-${idx}-${s.id}`,
        classId: selectedClassId,
        studentId: s.id,
        date,
        status,
        remarks: '',
      }));
      return [...filtered, ...fresh];
    });
    triggerNotification(`Marked all students as ${status}!`);
  };

  // Hard Reset to initial demo dataset
  const resetToDemoDataset = () => {
    if (confirm('Revert all changes to original teacher demo data? Your custom sessions will be overwritten.')) {
      setClasses(INITIAL_CLASSES);
      setStudentsByClass(INITIAL_STUDENTS_BY_CLASS);
      setAssessments(INITIAL_ASSESSMENTS);
      setGrades(INITIAL_GRADES);
      setAttendance(INITIAL_ATTENDANCE);
      setSelectedClassId(INITIAL_CLASSES[0].id);
      setSelectedAssessmentId(INITIAL_ASSESSMENTS[0].id);
      triggerNotification('Reverted to demo marks dataset.');
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 flex flex-col font-sans" id="applet-root">
      {/* Simulation Mode Top Role Switcher Bar */}
      <div className="bg-slate-900 text-slate-350 py-2.5 border-b border-slate-800" id="role-selector-bar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 font-black tracking-wider uppercase text-white font-display">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Abbeys Portal Simulation Mode:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold text-slate-405">Current Dashboard:</span>
            <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700 shadow-inner">
              {([
                { id: 'teacher', label: 'Teacher Panel', color: 'hover:text-indigo-300' },
                { id: 'admin', label: 'Admin (Progress Log)', color: 'hover:text-emerald-300' },
                { id: 'student', label: 'Student Viewer', color: 'hover:text-sky-300' },
                { id: 'parent', label: 'Parent Hub', color: 'hover:text-amber-300' }
              ] as const).map(role => {
                const active = userRole === role.id;
                return (
                  <button
                    key={role.id}
                    onClick={() => {
                      setUserRole(role.id);
                      triggerNotification(`Loaded Abbeys High web portal as: ${role.label}`);
                    }}
                    className={`py-1 px-3 rounded-lg text-[11px] font-black tracking-tight transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-650 text-white shadow-xs'
                        : `text-slate-400 ${role.color}`
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Top Professional Banner Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-xs" id="header-navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-md shadow-indigo-150">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
                Abbeys High Report App
                <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-2 py-0.5 tracking-normal font-sans">
                  Forms 1 - 6
                </span>
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400">Checkpoint, IGCSE & A-Level Marksheets & Reports</p>
            </div>
          </div>

          {/* Master Section Tabs Switcher */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200" id="master-nav-bar">
            {([
              { id: 'gradebook', label: 'Marks Gradebook', icon: <GraduationCap className="w-3.5 h-3.5" /> },
              { id: 'students', label: 'Roster Allocation', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'attendance', label: 'Roll Register', icon: <UserCheck className="w-3.5 h-3.5" /> },
              { id: 'calendar', label: 'Calendar Sync', icon: <Calendar className="w-3.5 h-3.5" /> },
              { id: 'reports', label: 'Export Reports', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> }
            ] as const).map(tab => {
              const active = navigationTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setNavigationTab(tab.id)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    active ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-850 hover:bg-slate-50'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={resetToDemoDataset}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50/50 hover:border-red-200 border border-slate-200 py-1.5 px-3 rounded-lg transition-all cursor-pointer"
              id="btn-revert-demo"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>
      </header>

      {/* Main Single-View Page Content Area */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        
        {/* Banner Announcement Notifications */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-emerald-900 border border-emerald-800 text-emerald-100 rounded-lg p-3.5 text-xs font-semibold shadow-md flex items-center gap-2"
              id="top-notification-banner"
            >
              <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{notification}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Role-Based Dashboard Redirection */}
        {userRole === 'admin' && (
          <AdminDashboard
            classes={classes}
            studentsByClass={studentsByClass}
            assessments={assessments}
            grades={grades}
            attendance={attendance}
            onTriggerNotification={triggerNotification}
          />
        )}

        {userRole === 'student' && (
          <StudentPortal
            classes={classes}
            studentsByClass={studentsByClass}
            assessments={assessments}
            grades={grades}
            attendance={attendance}
          />
        )}

        {userRole === 'parent' && (
          <ParentHub
            classes={classes}
            studentsByClass={studentsByClass}
            assessments={assessments}
            grades={grades}
            attendance={attendance}
            onTriggerNotification={triggerNotification}
          />
        )}

        {/* Standard Teacher Dashboard - Rendered if Simulate Role is 'teacher' */}
        {userRole === 'teacher' && (
          <>
            {navigationTab === 'gradebook' && (
              <div className="space-y-6">
                {/* Top Section: Active Class / Assessment selectors */}
                <ClassSelector
                  classes={classes}
                  selectedClassId={selectedClassId}
                  onSelectClass={handleSelectClass}
                  onAddClass={handleAddClass}
                  assessments={assessments}
                  selectedAssessmentId={selectedAssessmentId}
                  onSelectAssessment={setSelectedAssessmentId}
                  onAddAssessment={handleAddAssessment}
                />

                {/* Active Class State Status Grid */}
                {!selectedAssessmentId ? (
                  <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-8 text-center" id="no-assessment-warning">
                    <BookOpen className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
                    <h3 className="text-md font-bold text-slate-800">No Assessment Selected</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1.5">
                      Select or generate a specific exam or homework assignment above in this classroom group to begin uploads and marks analysis.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Work Switch tabs to fulfill both Manual Gradebook Roster AND bulk CSV Upload */}
                    <div className="flex bg-white p-1 rounded-lg border border-slate-200 max-w-xs" id="gradebook-upload-tabs">
                      <button
                        onClick={() => setActiveTab('gradebook')}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          activeTab === 'gradebook'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                        id="tab-gradebook-man"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        Sheet Gradebook
                      </button>
                      <button
                        onClick={() => setActiveTab('upload_csv')}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          activeTab === 'upload_csv'
                            ? 'bg-indigo-650 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                        id="tab-upload-csv"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        CSV Upload
                      </button>
                    </div>

                    {/* Render selected Work View panel with smooth animation support */}
                    <div id="work-canvas">
                      {activeTab === 'gradebook' && (
                        <div className="animate-fade-in">
                          <GradebookGrid
                            students={activeStudents}
                            assessment={activeAssessment!}
                            grades={grades}
                            allAssessments={assessments}
                            onUpdateGrade={handleUpdateGrade}
                            onAddStudent={handleAddStudent}
                            onRemoveStudentGrade={handleRemoveStudentGrade}
                            onRemoveStudentFromClass={handleRemoveStudentFromClass}
                            onBulkUpdate={handleBulkUpdate}
                          />
                        </div>
                      )}

                      {activeTab === 'upload_csv' && (
                        <div className="animate-fade-in">
                          <CsvUploader
                            students={activeStudents}
                            assessment={activeAssessment!}
                            onImportGrades={handleCSVImportGrades}
                          />
                        </div>
                      )}
                    </div>

                    {/* Interactive Statistics bottom section */}
                    <div id="bottom-analytics-section" className="border-t border-slate-200 pt-6">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-4 h-4 text-slate-500" />
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Performance Curves & Insights
                        </h3>
                      </div>
                      <AnalyticsPanel
                        students={activeStudents}
                        assessment={activeAssessment!}
                        grades={grades}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Student Directories Manager Panel */}
            {navigationTab === 'students' && (
              <StudentManager
                classes={classes}
                studentsByClass={studentsByClass}
                onEnrollStudent={handleEnrollStudent}
                onRemoveStudentFromClass={handleRemoveStudentFromClassId}
                onUpdateStudents={handleUpdateStudentsInClass}
                onUpdateStudentPhoto={handleUpdateStudentPhoto}
              />
            )}

            {/* Attendance Register Tab UI */}
            {navigationTab === 'attendance' && (
              <AttendanceRegister
                classes={classes}
                selectedClassId={selectedClassId}
                onSelectClass={handleSelectClass}
                students={activeStudents}
                attendance={attendance}
                onUpdateAttendance={handleUpdateAttendance}
                onBulkUpdateAttendance={handleBulkUpdateAttendance}
              />
            )}

            {/* Calendar Sync Tab UI */}
            {navigationTab === 'calendar' && (
              <CalendarSyncHub
                classes={classes}
                assessments={assessments}
                onTriggerNotification={triggerNotification}
              />
            )}

            {/* Dynamic Multi-format Reports & PDF Exporter Tool */}
            {navigationTab === 'reports' && (
              <ReportExportPanel
                classes={classes}
                studentsByClass={studentsByClass}
                assessments={assessments}
                grades={grades}
              />
            )}
          </>
        )}
      </main>

      {/* Humble Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12 text-center text-xs text-slate-400" id="footer-section">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Teacher Marks Uploader. Crafted with precision for educators.</p>
          <p className="flex items-center gap-1">
            Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for academic excellence
          </p>
        </div>
      </footer>
    </div>
  );
}
