/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Layers, ListTodo, Plus, Calendar, GraduationCap, X } from 'lucide-react';
import { SchoolClass, Assessment } from '../types';

interface ClassSelectorProps {
  classes: SchoolClass[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  onAddClass: (newClass: Omit<SchoolClass, 'id'>) => void;

  assessments: Assessment[];
  selectedAssessmentId: string;
  onSelectAssessment: (id: string) => void;
  onAddAssessment: (newAssessment: Omit<Assessment, 'id'>) => void;
}

export default function ClassSelector({
  classes,
  selectedClassId,
  onSelectClass,
  onAddClass,
  assessments,
  selectedAssessmentId,
  onSelectAssessment,
  onAddAssessment,
}: ClassSelectorProps) {
  const [showClassForm, setShowClassForm] = useState(false);
  const [showAssessForm, setShowAssessForm] = useState(false);

  // New Class Form state
  const [classNameInput, setClassNameInput] = useState('');
  const [classSubjectInput, setClassSubjectInput] = useState('');
  const [classGradeInput, setClassGradeInput] = useState('F1');
  const [classProgramInput, setClassProgramInput] = useState<'Checkpoint' | 'IGCSE' | 'A-Level'>('Checkpoint');

  // New Assessment Form state
  const [assessNameInput, setAssessNameInput] = useState('');
  const [assessMaxMarks, setAssessMaxMarks] = useState(100);
  const [assessWeight, setAssessWeight] = useState(20);
  const [assessDate, setAssessDate] = useState(new Date().toISOString().split('T')[0]);
  const [assessTypeInput, setAssessTypeInput] = useState<'Monthly' | 'Termly'>('Monthly');
  const [assessCalcInput, setAssessCalcInput] = useState<'averaged' | 'continuous'>('averaged');
  const [assessPapersCount, setAssessPapersCount] = useState<number>(1);

  const activeClass = classes.find(c => c.id === selectedClassId);
  const classAssessments = assessments.filter(a => a.classId === selectedClassId);

  const handleClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classNameInput.trim() || !classSubjectInput.trim()) return;

    onAddClass({
      name: classNameInput.trim(),
      subject: classSubjectInput.trim(),
      gradeLevel: classGradeInput,
      program: classProgramInput,
    });

    setClassNameInput('');
    setClassSubjectInput('');
    setShowClassForm(false);
  };

  const handleAssessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessNameInput.trim() || !selectedClassId) return;

    onAddAssessment({
      classId: selectedClassId,
      name: assessNameInput.trim(),
      maxMarks: assessMaxMarks,
      weightage: assessWeight,
      weight: assessWeight,
      date: assessDate,
      type: assessTypeInput,
      calculationMethod: assessCalcInput,
      papersCount: assessPapersCount,
    });

    setAssessNameInput('');
    setAssessMaxMarks(100);
    setAssessWeight(20);
    setAssessPapersCount(1);
    setShowAssessForm(false);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md/40 transition-all duration-300 p-6 md:p-8" id="class-selector-container">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8" id="selector-grid">
        {/* Class Selection Portion */}
        <div className="space-y-4 relative">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 font-display">
              <span className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                <GraduationCap className="w-4 h-4" />
              </span>
              Active Classroom / Group
            </label>
            <button
              onClick={() => {
                setShowClassForm(!showClassForm);
                setShowAssessForm(false);
              }}
              className="text-[11px] font-bold tracking-tight text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100/70 py-1.5 px-3 rounded-full transition-colors cursor-pointer flex items-center gap-1 font-display"
              id="btn-add-class-toggle"
            >
              <Plus className="w-3.5 h-3.5" />
              New Classroom
            </button>
          </div>

          {showClassForm ? (
            <form onSubmit={handleClassSubmit} className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 space-y-4 animate-fade-in relative z-20">
              <div className="flex justify-between items-center pb-1 border-b border-slate-100 font-display">
                <span className="text-xs font-bold text-slate-800">Add New Classroom Group</span>
                <button type="button" onClick={() => setShowClassForm(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Group Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Class 10-A"
                    value={classNameInput}
                    onChange={(e) => setClassNameInput(e.target.value)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans animate-pulse-once"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Biology"
                    value={classSubjectInput}
                    onChange={(e) => setClassSubjectInput(e.target.value)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Grade Level (Form)</label>
                  <select
                    value={classGradeInput}
                    onChange={(e) => setClassGradeInput(e.target.value)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans cursor-pointer"
                  >
                    {['F1', 'F2', 'F3', 'F4', 'F5', 'F6'].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">System Stream</label>
                  <select
                    value={classProgramInput}
                    onChange={(e) => setClassProgramInput(e.target.value as any)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans cursor-pointer"
                  >
                    {['Checkpoint', 'IGCSE', 'A-Level'].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer font-display"
              >
                Create Classroom
              </button>
            </form>
          ) : (
            <select
              value={selectedClassId}
              onChange={(e) => onSelectClass(e.target.value)}
              className="w-full text-xs sm:text-sm font-bold bg-slate-50 hover:bg-slate-100/85 rounded-2xl border border-slate-200/80 py-3.5 px-4 text-slate-850 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all cursor-pointer shadow-2xs font-display"
              id="class-selector-dropdown"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.subject} ({c.gradeLevel} - {c.program || 'General'})
                </option>
              ))}
            </select>
          )}

          {activeClass && !showClassForm && (
            <p className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5 px-1 font-display">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Roster Connected: <span className="text-slate-600 font-bold">Active classroom group live.</span>
            </p>
          )}
        </div>

        {/* Assessment Selection Portion */}
        <div className="space-y-4 relative">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 font-display">
              <span className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                <ListTodo className="w-4 h-4" />
              </span>
              Active Assessment / Test
            </label>
            <button
              onClick={() => {
                setShowAssessForm(!showAssessForm);
                setShowClassForm(false);
              }}
              className="text-[11px] font-bold tracking-tight text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100/70 py-1.5 px-3 rounded-full transition-colors cursor-pointer flex items-center gap-1 font-display"
              id="btn-add-assessment-toggle"
            >
              <Plus className="w-3.5 h-3.5" />
              New Assessment
            </button>
          </div>

          {showAssessForm ? (
            <form onSubmit={handleAssessSubmit} className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 space-y-4 animate-fade-in relative z-20">
              <div className="flex justify-between items-center pb-1 border-b border-slate-100 font-display">
                <span className="text-xs font-bold text-slate-800">Add New Assessment Type</span>
                <button type="button" onClick={() => setShowAssessForm(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Assessment Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unit Quiz 2, Term Project"
                  value={assessNameInput}
                  onChange={(e) => setAssessNameInput(e.target.value)}
                  className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Maximum Marks</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={assessMaxMarks}
                    onChange={(e) => setAssessMaxMarks(parseInt(e.target.value) || 100)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Weight (1-100)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={assessWeight}
                    onChange={(e) => setAssessWeight(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Test Interval</label>
                  <select
                    value={assessTypeInput}
                    onChange={(e) => {
                      const val = e.target.value as 'Monthly' | 'Termly';
                      setAssessTypeInput(val);
                      if (val === 'Monthly' && assessPapersCount === 1) {
                        setAssessPapersCount(3); // default to 3 papers for monthly multi-paper demo
                      }
                    }}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-850 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans cursor-pointer"
                  >
                    <option value="Monthly">Monthly Test</option>
                    <option value="Termly">Termly Test</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Calc Weight System</label>
                  <select
                    value={assessCalcInput}
                    onChange={(e) => setAssessCalcInput(e.target.value as any)}
                    className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-850 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-sans cursor-pointer"
                  >
                    <option value="averaged">Averaged Papers</option>
                    <option value="continuous">Continuous Marks</option>
                  </select>
                </div>
              </div>

              {assessTypeInput === 'Monthly' && (
                <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/60 animate-fade-in space-y-1">
                  <label className="block text-[10px] font-bold text-indigo-750 uppercase tracking-wider font-display">
                    Monthly Test Papers to Average (1, 2 or 3)
                  </label>
                  <div className="flex gap-2 pt-1">
                    {[1, 2, 3].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setAssessPapersCount(num)}
                        className={`flex-1 py-1 px-3 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                          assessPapersCount === num
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {num} {num === 1 ? 'Paper' : 'Papers'}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 font-semibold pt-1">
                    System will automatically compute the arithmetic average of all {assessPapersCount} paper scores.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Date of Exam</label>
                <input
                  type="date"
                  required
                  value={assessDate}
                  onChange={(e) => setAssessDate(e.target.value)}
                  className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all font-semibold font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer font-display"
              >
                Create Assessment
              </button>
            </form>
          ) : (
            <select
              value={selectedAssessmentId}
              onChange={(e) => onSelectAssessment(e.target.value)}
              className="w-full text-xs sm:text-sm font-bold bg-slate-50 hover:bg-slate-100/85 rounded-2xl border border-slate-200/80 py-3.5 px-4 text-slate-850 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all cursor-pointer shadow-2xs font-display"
              id="assessment-selector-dropdown"
            >
              {classAssessments.length === 0 ? (
                <option value="" disabled>-- No Assessments Created Yet --</option>
              ) : (
                classAssessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.type || 'Monthly'} | Max: {a.maxMarks}pt | Calc: {a.calculationMethod || 'averaged'})
                  </option>
                ))
              )}
            </select>
          )}

          {!showAssessForm && (
            <p className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5 px-1 font-display">
              <Calendar className="w-3.5 h-3.5 text-indigo-500 font-bold" />
              Due/Recorded Date:{' '}
              <span className="text-slate-600 font-bold font-mono">
                {assessments.find(a => a.id === selectedAssessmentId)?.date || 'N/A'}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
