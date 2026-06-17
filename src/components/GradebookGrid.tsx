/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, Plus, Trash2, HelpCircle, AlertCircle, RefreshCw, Sparkles, UserPlus,
  SlidersHorizontal, Palette, Settings2, RotateCcw, X, Check, Eye
} from 'lucide-react';
import { Student, Assessment, GradeRecord } from '../types';

export interface GradeThreshold {
  letter: string;
  minPct: number;
  colorName: 'emerald' | 'teal' | 'indigo' | 'sky' | 'amber' | 'rose' | 'violet';
}

export const DEFAULT_THRESHOLDS: GradeThreshold[] = [
  { letter: 'A', minPct: 90, colorName: 'emerald' },
  { letter: 'B', minPct: 80, colorName: 'teal' },
  { letter: 'C', minPct: 70, colorName: 'sky' },
  { letter: 'D', minPct: 60, colorName: 'amber' },
  { letter: 'F', minPct: 0, colorName: 'rose' }
];

export const colorMappings = {
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-250/60 font-extrabold border-l-4 border-l-emerald-500',
    input: 'bg-emerald-50/20 border-emerald-200 text-emerald-900 focus:bg-white focus:border-emerald-500 focus:ring-emerald-100/50',
    text: 'text-emerald-600',
    bgLight: 'bg-emerald-50/15'
  },
  teal: {
    badge: 'bg-teal-50 text-teal-700 border-teal-250/60 font-semibold border-l-4 border-l-teal-500',
    input: 'bg-teal-50/20 border-teal-200 text-teal-900 focus:bg-white focus:border-teal-500 focus:ring-teal-100/50',
    text: 'text-teal-600',
    bgLight: 'bg-teal-50/15'
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-250/60 font-semibold border-l-4 border-l-indigo-500',
    input: 'bg-indigo-50/20 border-indigo-200 text-indigo-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-100/50',
    text: 'text-indigo-600',
    bgLight: 'bg-indigo-50/15'
  },
  sky: {
    badge: 'bg-sky-50 text-sky-700 border-sky-250/60 font-semibold border-l-4 border-l-sky-500',
    input: 'bg-sky-50/20 border-sky-200 text-sky-900 focus:bg-white focus:border-sky-500 focus:ring-sky-100/50',
    text: 'text-sky-600',
    bgLight: 'bg-sky-50/15'
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 border-amber-250/60 font-semibold border-l-4 border-l-amber-500',
    input: 'bg-amber-50/20 border-amber-200 text-amber-950 focus:bg-white focus:border-amber-500 focus:ring-amber-100/50',
    text: 'text-amber-600',
    bgLight: 'bg-amber-50/15'
  },
  rose: {
    badge: 'bg-rose-50 text-rose-700 border-rose-250/60 font-bold border-l-4 border-l-rose-500',
    input: 'bg-rose-50/20 border-rose-200 text-rose-900 focus:bg-white focus:border-rose-500 focus:ring-rose-100/50',
    text: 'text-rose-600',
    bgLight: 'bg-rose-50/15'
  },
  violet: {
    badge: 'bg-violet-50 text-violet-700 border-violet-250/60 font-semibold border-l-4 border-l-violet-500',
    input: 'bg-violet-50/20 border-violet-200 text-violet-905 focus:bg-white focus:border-violet-500 focus:ring-violet-100/50',
    text: 'text-violet-605',
    bgLight: 'bg-violet-50/15'
  },
  slate: {
    badge: 'bg-slate-50 text-slate-700 border-slate-200 border-l-4 border-l-slate-400',
    input: 'bg-slate-50 border-slate-250 text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-slate-100/50',
    text: 'text-slate-500',
    bgLight: 'bg-slate-50/15'
  }
};

interface GradebookGridProps {
  students: Student[];
  assessment: Assessment;
  grades: GradeRecord[];
  allAssessments?: Assessment[];
  onUpdateGrade: (studentId: string, score: number, remarks?: string, paperScores?: number[]) => void;
  onAddStudent: (name: string, studentId: string) => void;
  onRemoveStudentGrade: (studentId: string) => void;
  onRemoveStudentFromClass: (studentId: string) => void;
  onBulkUpdate: (updatedGrades: GradeRecord[]) => void;
}

export default function GradebookGrid({
  students,
  assessment,
  grades,
  allAssessments = [],
  onUpdateGrade,
  onAddStudent,
  onRemoveStudentGrade,
  onRemoveStudentFromClass,
  onBulkUpdate,
}: GradebookGridProps) {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter assessments that belong to the active class
  const classAssessments = (allAssessments || []).filter(a => a.classId === assessment.classId);

  // Helper to calculate weighted assessment score average percentage for a single student
  const calculateWeightedAverage = (studentId: string) => {
    let weightedPercentSum = 0;
    let totalWeight = 0;
    let gradedCount = 0;

    classAssessments.forEach(ass => {
      const record = grades.find(g => g.studentId === studentId && g.assessmentId === ass.id);
      if (record && record.score !== undefined) {
        // Use weight if available, fallback to weightage or default to 10
        const weightVal = ass.weight ?? ass.weightage ?? 10;
        const percentScore = (record.score / ass.maxMarks) * 100;
        weightedPercentSum += percentScore * weightVal;
        totalWeight += weightVal;
        gradedCount++;
      }
    });

    if (totalWeight === 0) return null;
    return {
      averagePct: Math.round((weightedPercentSum / totalWeight) * 10) / 10,
      gradedCount,
      totalCount: classAssessments.length,
    };
  };

  // States for dynamic customizable grade thresholds
  const [thresholds, setThresholds] = useState<GradeThreshold[]>(() => {
    const saved = localStorage.getItem('tmu_grade_thresholds');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore and fallback
      }
    }
    return DEFAULT_THRESHOLDS;
  });

  const [showConfig, setShowConfig] = useState(false);
  const [showRowTint, setShowRowTint] = useState<boolean>(() => {
    const saved = localStorage.getItem('tmu_grade_show_row_tint');
    return saved !== 'false'; // default is true
  });

  const updateThresholds = (newThresholds: GradeThreshold[]) => {
    setThresholds(newThresholds);
    localStorage.setItem('tmu_grade_thresholds', JSON.stringify(newThresholds));
  };

  const handleRowTintToggle = (checked: boolean) => {
    setShowRowTint(checked);
    localStorage.setItem('tmu_grade_show_row_tint', checked ? 'true' : 'false');
  };
  
  // States for adding a new student inline
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [showAddInline, setShowAddInline] = useState(false);
  const [addingError, setAddingError] = useState('');

  // Local storage of errors for visual hints
  const [validationErrors, setValidationErrors] = useState<{ [stuId: string]: string }>({});

  const handleScoreChange = (studentId: string, valueStr: string) => {
    if (valueStr.trim() === '') {
      // Allow empty or clear
      onRemoveStudentGrade(studentId);
      setValidationErrors(prev => {
        const updated = { ...prev };
        delete updated[studentId];
        return updated;
      });
      return;
    }

    const value = parseFloat(valueStr);
    if (isNaN(value)) {
      setValidationErrors(prev => ({ ...prev, [studentId]: 'Must be a number' }));
      return;
    }

    if (value < 0) {
      setValidationErrors(prev => ({ ...prev, [studentId]: 'Cannot be negative' }));
      return;
    }

    if (value > assessment.maxMarks) {
      setValidationErrors(prev => ({ ...prev, [studentId]: `Max is ${assessment.maxMarks}` }));
      return;
    }

    // Input is fully valid
    setValidationErrors(prev => {
      const updated = { ...prev };
      delete updated[studentId];
      return updated;
    });

    const activeGrade = grades.find(g => g.studentId === studentId && g.assessmentId === assessment.id);
    onUpdateGrade(studentId, value, activeGrade?.remarks, activeGrade?.paperScores);
  };

  const handlePaperScoreChange = (studentId: string, paperIndex: number, valueStr: string) => {
    const record = grades.find(g => g.studentId === studentId && g.assessmentId === assessment.id);
    const numPapers = assessment.papersCount || 1;
    
    // Parse current values
    let currentPaperScores = record?.paperScores ? [...record.paperScores] : [];
    while (currentPaperScores.length < numPapers) {
      currentPaperScores.push(record ? record.score : 0);
    }
    
    // Parse the new paper value
    const value = parseFloat(valueStr);
    if (valueStr.trim() === '') {
      currentPaperScores[paperIndex] = 0;
    } else if (!isNaN(value)) {
      if (value < 0) {
        currentPaperScores[paperIndex] = 0;
      } else if (value > assessment.maxMarks) {
        currentPaperScores[paperIndex] = assessment.maxMarks;
      } else {
        currentPaperScores[paperIndex] = value;
      }
    }

    // Calculate dynamic average
    const sum = currentPaperScores.reduce((a, b) => a + b, 0);
    const avg = Math.round((sum / numPapers) * 10) / 10; // keep 1 decimal place

    onUpdateGrade(studentId, avg, record?.remarks, currentPaperScores);
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    const activeGrade = grades.find(g => g.studentId === studentId && g.assessmentId === assessment.id);
    const scoreVal = activeGrade ? activeGrade.score : 0;
    onUpdateGrade(studentId, scoreVal, remarks, activeGrade?.paperScores);
  };

  const calculateGradeLetter = (score: number) => {
    const pct = (score / assessment.maxMarks) * 100;
    const sorted = [...thresholds].sort((a, b) => b.minPct - a.minPct);
    const matched = sorted.find(t => pct >= t.minPct) || { letter: 'U', colorName: 'slate' as const };
    const styles = colorMappings[matched.colorName] || colorMappings.slate;
    return { letter: matched.letter, bg: styles.badge, colorName: matched.colorName };
  };

  const handleAddNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setAddingError('');

    if (!newStudentName.trim()) {
      setAddingError('Name is required');
      return;
    }

    const idToUse = newStudentId.trim() || `STU${Math.floor(100000 + Math.random() * 900000)}`;
    
    // Check duplication
    if (students.some(s => s.studentId.toLowerCase() === idToUse.toLowerCase())) {
      setAddingError('Student roll/ID already exists in this class');
      return;
    }

    onAddStudent(newStudentName.trim(), idToUse);
    setNewStudentName('');
    setNewStudentId('');
    setShowAddInline(false);
  };

  const fillRandomGrades = () => {
    const newGrades: GradeRecord[] = students.map(s => {
      const existing = grades.find(g => g.studentId === s.id && g.assessmentId === assessment.id);
      return {
        studentId: s.id,
        assessmentId: assessment.id,
        score: Math.floor(Math.random() * (assessment.maxMarks - (assessment.maxMarks * 0.4) + 1)) + Math.floor(assessment.maxMarks * 0.4),
        remarks: existing?.remarks || '',
      };
    });
    onBulkUpdate(newGrades);
  };

  const clearAllGrades = () => {
    if (confirm('Are you sure you want to clear all entered marks for this assessment?')) {
      const emptyGrades = grades.filter(g => g.assessmentId !== assessment.id);
      onBulkUpdate(emptyGrades);
    }
  };

  const filteredStudents = students.filter(s => {
    const searchLower = searchTerm.toLowerCase();
    return s.name.toLowerCase().includes(searchLower) || s.studentId.toLowerCase().includes(searchLower);
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md/40 transition-all p-6 md:p-8" id="gradebook-grid-container">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 border-b border-slate-100 pb-5 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
            Gradebook & Roster Records
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">
            Edit marks directly below, track completions, and add custom appraisal remarks.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3" id="gradebook-controls">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="py-2.5 pl-10 pr-4 w-48 text-xs bg-slate-50 border border-slate-200/80 rounded-xl text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-1 focus:ring-indigo-100/30 transition-all font-semibold font-sans"
              id="student-search-input"
            />
          </div>

          <button
            onClick={() => setShowAddInline(!showAddInline)}
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 py-2.5 px-4 rounded-xl shadow-2xs hover:shadow-sm transition-all cursor-pointer font-display"
            id="btn-toggle-add-student"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Student
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`flex items-center gap-1.5 text-xs font-bold py-2.5 px-3.5 rounded-xl border transition-all cursor-pointer font-display ${
              showConfig 
                ? 'text-indigo-700 bg-indigo-50 border-indigo-200' 
                : 'text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200/80'
            }`}
            id="btn-toggle-config-grades"
            title="Configure grading ranges and custom colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
            Configure Ranges
          </button>

          <button
            onClick={fillRandomGrades}
            className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100/70 border border-amber-200/50 py-2.5 px-3.5 rounded-xl transition-all cursor-pointer font-display"
            id="btn-fill-mock-grades"
            title="Auto-fill with random scores to preview"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Mock Marks
          </button>

          <button
            onClick={clearAllGrades}
            className="flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100/70 border border-red-200/50 py-2.5 px-3.5 rounded-xl transition-all cursor-pointer font-display"
            id="btn-clear-all-grades"
          >
            Clear Grades
          </button>
        </div>
      </div>

      {showConfig && (
        <div className="bg-slate-50/75 rounded-2xl p-5 border border-slate-200/70 mb-6 animate-fade-in" id="grade-thresholds-config-panel">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-4 mb-4">
            <div>
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest font-display flex items-center gap-1.5">
                <Settings2 className="w-4 h-4 text-indigo-600" />
                Custom Grade Ranges & Colors
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                Set minimum score percentages for letter achievements. These update all grades and mark input cards instantly.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-500 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showRowTint}
                  onChange={(e) => handleRowTintToggle(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-100 h-3.5 w-3.5 border-slate-300"
                />
                Heat-Map Row Tinting
              </label>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Reset grade thresholds to standard defaults (A=90, B=80, C=70, D=60, F=0)?')) {
                    updateThresholds(DEFAULT_THRESHOLDS);
                  }
                }}
                className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-550 hover:text-indigo-600 bg-white hover:bg-slate-50 border border-slate-200 py-1 px-2.5 rounded-lg transition-all cursor-pointer"
                title="Reset to defaults"
              >
                <RotateCcw className="w-3 h-3 text-slate-400" />
                Reset Defaults
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
            {thresholds.map((t, idx) => {
              const accent = colorMappings[t.colorName] || colorMappings.slate;
              return (
                <div 
                  key={idx} 
                  className={`relative p-3.5 rounded-xl border shadow-3xs transition-all flex flex-col gap-2.5 ${accent.bgLight} border-slate-200/60`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const updated = thresholds.filter((_, i) => i !== idx);
                      updateThresholds(updated);
                    }}
                    className="absolute top-2.5 right-2 text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded transition-colors cursor-pointer"
                    title="Remove Tier"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>

                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      t.colorName === 'emerald' ? 'bg-emerald-500' : 
                      t.colorName === 'teal' ? 'bg-teal-500' : 
                      t.colorName === 'indigo' ? 'bg-indigo-500' : 
                      t.colorName === 'sky' ? 'bg-sky-500' : 
                      t.colorName === 'amber' ? 'bg-amber-500' : 
                      t.colorName === 'rose' ? 'bg-rose-500' : 'bg-violet-500'
                    }`}></span>
                    <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider font-display">Tier {idx + 1}</span>
                  </div>

                  <div className="flex gap-2">
                    <div className="flex-1">
                      <span className="text-[9px] font-bold text-slate-400 block mb-0.5">Let. Grade</span>
                      <input
                        type="text"
                        value={t.letter}
                        onChange={(e) => {
                          const val = e.target.value.substring(0, 3);
                          const updated = [...thresholds];
                          updated[idx] = { ...t, letter: val || '?' };
                          updateThresholds(updated);
                        }}
                        className="w-full text-center font-black bg-white border border-slate-200 rounded-lg py-1 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                        placeholder="e.g. A"
                      />
                    </div>

                    <div className="flex-1">
                      <span className="text-[9px] font-bold text-slate-400 block mb-0.5">Min Pct (%)</span>
                      <input
                        type="number"
                        value={t.minPct}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                          const updated = [...thresholds];
                          updated[idx] = { ...t, minPct: val };
                          updateThresholds(updated);
                        }}
                        className="w-full text-center font-bold bg-white border border-slate-200 rounded-lg py-1 text-xs text-slate-850 focus:outline-none focus:border-indigo-500 font-mono"
                        min="0"
                        max="100"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block mb-0.5">Color Accent</span>
                    <select
                      value={t.colorName}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        const updated = [...thresholds];
                        updated[idx] = { ...t, colorName: val };
                        updateThresholds(updated);
                      }}
                      className="w-full bg-white border border-slate-200 rounded-lg py-1 px-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="emerald">Emerald Green</option>
                      <option value="teal">Teal Green</option>
                      <option value="sky">Sky Blue</option>
                      <option value="indigo">Indigo Blue</option>
                      <option value="violet">Violet Purple</option>
                      <option value="amber">Amber Orange</option>
                      <option value="rose">Rose Red</option>
                    </select>
                  </div>
                </div>
              );
            })}

            {/* Quick Add block if we want to expand */}
            <div className="border border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 min-h-[120px] bg-white gap-2">
              <span className="text-[10px] font-semibold text-slate-400">Add Achievement</span>
              <button
                type="button"
                onClick={() => {
                  let minP = 50;
                  if (thresholds.length > 0) {
                    const sorted = [...thresholds].sort((a,b) => a.minPct - b.minPct);
                    minP = Math.max(0, sorted[0].minPct - 10);
                  }
                  const letters = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'U'];
                  let existingLetters = thresholds.map(t => t.letter);
                  let nextLetter = letters.find(l => !existingLetters.includes(l)) || 'X';
                  const newT: GradeThreshold = { 
                    letter: nextLetter, 
                    minPct: minP, 
                    colorName: 'indigo' 
                  };
                  updateThresholds([...thresholds, newT]);
                }}
                className="flex items-center gap-1.5 text-[11px] font-black text-indigo-600 hover:text-indigo-800 transition-all uppercase bg-indigo-50/70 hover:bg-indigo-50 p-2.5 border border-dashed border-indigo-200 rounded-xl cursor-pointer font-display leading-none"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Tier
              </button>
            </div>
          </div>
          <p className="text-[9px] text-slate-400 mt-2 font-mono text-right font-semibold tracking-wider uppercase">Saved automatically to device local storage</p>
        </div>
      )}

      {showAddInline && (
        <form onSubmit={handleAddNewStudent} className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 mb-6 flex flex-col sm:flex-row items-end gap-4 animate-fade-in" id="inline-student-add-form">
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 px-1 font-display">Student Full Name</label>
            <input
              type="text"
              placeholder="e.g. Jane Doe"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2.5 px-4 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-semibold font-sans transition-all"
              id="new-student-name-input"
              required
            />
          </div>
          <div className="w-full sm:w-56">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 px-1 font-display">Student Roll / ID (Optional)</label>
            <input
              type="text"
              placeholder="e.g. STU202699"
              value={newStudentId}
              onChange={(e) => setNewStudentId(e.target.value)}
              className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2.5 px-4 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-bold font-mono transition-all"
              id="new-student-id-input"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto shrink-0 justify-end">
            <button
              type="button"
              onClick={() => setShowAddInline(false)}
              className="py-2.5 px-4 border border-slate-201 rounded-xl text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 cursor-pointer transition-all"
              id="btn-cancel-add-student"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-2.5 px-5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-2xs hover:shadow-sm cursor-pointer"
              id="btn-submit-add-student"
            >
              Add Row
            </button>
          </div>
          {addingError && (
            <div className="w-full text-xs text-red-650 font-semibold col-span-full mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {addingError}
            </div>
          )}
        </form>
      )}

      {/* Assessment Weights Summary Ribbon */}
      <div className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200/60 mb-6 flex flex-wrap items-center gap-4 text-xs font-sans">
        <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider font-display shrink-0">Class Assessment Weights (1-100):</span>
        <div className="flex flex-wrap items-center gap-2.5">
          {classAssessments.map(ass => (
            <span 
              key={ass.id} 
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold transition-all ${
                ass.id === assessment.id 
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80 shadow-3xs' 
                  : 'bg-white text-slate-650 border-slate-200'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${ass.id === assessment.id ? 'bg-indigo-500 animate-pulse' : 'bg-slate-400'}`}></span>
              {ass.name}: <strong className="font-mono text-indigo-700 bg-white shadow-3xs border border-indigo-50 px-1.5 py-0.5 rounded text-[10px]">Weight {ass.weight ?? ass.weightage ?? 10}</strong>
            </span>
          ))}
        </div>
      </div>

      {filteredStudents.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200" id="empty-grid-state">
          <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No students found matching filters.</p>
          <p className="text-xs text-slate-400 mt-1">Add students to begin recording assessment grades.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200/60 rounded-2xl shadow-2xs" id="gradebook-table-container">
          <table className="w-full text-left border-collapse" id="gradebook-table">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold tracking-wider uppercase border-b border-slate-100 font-display">
                <th className="py-3.5 px-4 w-12 text-center">No.</th>
                <th className="py-3.5 px-4 w-32">Student ID</th>
                <th className="py-3.5 px-4 font-display">Full Name</th>
                <th className="py-3.5 px-4 font-display">Score / Mark</th>
                <th className="py-3.5 px-4 w-28 text-center font-display">Grade (%)</th>
                <th className="py-3.5 px-4 w-36 text-center font-display">Weighted Avg (All)</th>
                <th className="py-3.5 px-4 min-w-[200px] font-display">Remarks & Comments</th>
                <th className="py-3.5 px-4 w-20 text-center font-display">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/50 text-xs font-sans">
              {filteredStudents.map((s, index) => {
                const record = grades.find(g => g.studentId === s.id && g.assessmentId === assessment.id);
                const scoreValue = record ? record.score.toString() : '';
                const remarksValue = record ? record.remarks || '' : '';
                const hasScore = record !== undefined;
                const scoreNum = record ? record.score : 0;
                const err = validationErrors[s.id];
                const gradeDetails = hasScore ? calculateGradeLetter(scoreNum) : null;

                const matchedThreshold = hasScore ? thresholds.find(t => (scoreNum / assessment.maxMarks) * 100 >= t.minPct) || { letter: 'U', colorName: 'slate' as const } : null;
                const rowBgStyle = showRowTint && matchedThreshold
                  ? (colorMappings[matchedThreshold.colorName] || colorMappings.slate).bgLight
                  : '';

                return (
                  <tr key={s.id} className={`${rowBgStyle || 'hover:bg-indigo-50/20'} transition-all group duration-150`}>
                    {/* Index */}
                    <td className="py-3 px-4 text-center text-slate-400 font-mono text-[11px] font-bold">
                      {index + 1}
                    </td>

                    {/* Student ID Code */}
                    <td className="py-3 px-4 font-mono font-bold text-slate-650">
                      {s.studentId}
                    </td>

                    {/* Name */}
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {s.name}
                    </td>

                    {/* Score Input Row */}
                    <td className="py-3 px-4 relative">
                      {assessment.papersCount && assessment.papersCount > 1 ? (
                        <div className="flex items-center gap-2 flex-wrap animate-fade-in">
                          {Array.from({ length: assessment.papersCount }).map((_, paperIdx) => {
                            let paperScores = record?.paperScores || [];
                            while (paperScores.length < assessment.papersCount!) {
                              paperScores.push(record ? record.score : 0);
                            }
                            const pValue = paperScores[paperIdx] !== undefined ? paperScores[paperIdx].toString() : '';
                            const pScoreNum = paperScores[paperIdx] !== undefined ? paperScores[paperIdx] : 0;
                            const hasPValue = pValue !== '';
                            const pMatchedThreshold = hasPValue ? thresholds.find(t => (pScoreNum / assessment.maxMarks) * 100 >= t.minPct) || { letter: 'U', colorName: 'slate' as const } : null;
                            const pColorClass = pMatchedThreshold 
                              ? (colorMappings[pMatchedThreshold.colorName] || colorMappings.slate).input
                              : 'border-slate-200 bg-slate-50 hover:bg-white focus:bg-white focus:border-indigo-500';
                            return (
                              <div key={paperIdx} className="flex flex-col items-center gap-0.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase">P{paperIdx + 1}</span>
                                <input
                                  type="text"
                                  value={pValue}
                                  onChange={(e) => handlePaperScoreChange(s.id, paperIdx, e.target.value)}
                                  placeholder="0"
                                  className={`w-14 font-mono font-bold text-center border rounded-lg py-1 px-1.5 text-xs text-slate-805 focus:outline-none transition-all ${pColorClass}`}
                                />
                              </div>
                            );
                          })}
                          <div className="flex flex-col items-center gap-0.5 border-l border-slate-200 pl-2">
                            <span className="text-[9px] font-bold text-slate-400 uppercase">Avg</span>
                            <span className={`text-xs font-mono font-extrabold px-2 py-1 rounded-lg border ${
                              matchedThreshold 
                                ? (colorMappings[matchedThreshold.colorName] || colorMappings.slate).badge
                                : 'text-slate-500 bg-slate-50 border-slate-100'
                            }`}>
                              {hasScore ? record.score : '-'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={scoreValue}
                            onChange={(e) => handleScoreChange(s.id, e.target.value)}
                            placeholder="-"
                            className={`w-20 font-mono font-bold text-center border rounded-xl py-1 px-2 text-slate-800 focus:outline-none focus:shadow-xs transition-all ${
                              err
                                ? 'border-red-400 bg-red-50 focus:border-red-500'
                                : matchedThreshold
                                  ? (colorMappings[matchedThreshold.colorName] || colorMappings.slate).input
                                  : 'border-slate-200 bg-slate-50 hover:bg-white focus:bg-white focus:border-indigo-500'
                            }`}
                          />
                          <span className="text-[10px] text-slate-404 font-semibold font-mono">
                            / {assessment.maxMarks}
                          </span>
                        </div>
                      )}
                      {err && (
                        <div className="absolute left-4 top-11 bg-red-900 border border-red-800 text-red-50 font-semibold text-[10px] py-1 px-2.5 rounded-lg shadow-md z-20 flex items-center gap-1 animate-fade-in font-display">
                          <AlertCircle className="w-3 h-3 text-red-300" />
                          {err}
                        </div>
                      )}
                    </td>

                    {/* Letter Grade + Percentage */}
                    <td className="py-3 px-4 text-center">
                      {gradeDetails ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <span className={`${gradeDetails.bg} text-[10px] px-2.5 py-0.5 rounded-full font-extrabold border border-slate-200/50`}>
                            {gradeDetails.letter}
                          </span>
                          <span className="font-mono text-[11px] text-slate-550 font-bold">
                            {Math.round((scoreNum / assessment.maxMarks) * 100)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-300 font-mono italic text-[11px]">No Score</span>
                      )}
                    </td>

                    {/* Weighted Avg (All) Column Cell */}
                    <td className="py-3 px-4 text-center">
                      {(() => {
                        const weightedResult = calculateWeightedAverage(s.id);
                        return weightedResult ? (
                          <div className="flex flex-col items-center justify-center gap-0.5 animate-fade-in">
                            <span className="font-mono text-xs font-black text-indigo-700 bg-indigo-50/70 border border-indigo-150 px-2.5 py-1 rounded-xl shadow-3xs leading-none">
                              {weightedResult.averagePct}%
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold whitespace-nowrap tracking-wide leading-none mt-1">
                              {weightedResult.gradedCount} of {weightedResult.totalCount} tests
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono italic text-[11px]">-</span>
                        );
                      })()}
                    </td>

                    {/* Remarks Comment Input */}
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={remarksValue}
                        onChange={(e) => handleRemarksChange(s.id, e.target.value)}
                        placeholder="Add student appraisal comment..."
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-slate-300 rounded-xl py-1.5 px-3 text-slate-705 placeholder-slate-400 focus:outline-none text-[11px] font-medium transition-all"
                      />
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          if (confirm(`Remove student ${s.name} from class group? This will also wipe their grades across assessments.`)) {
                            onRemoveStudentFromClass(s.id);
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-650 rounded-lg hover:bg-red-50 hover:border-red-100 border border-transparent opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all cursor-pointer"
                        title="Delete student from class list"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
