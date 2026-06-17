/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, AlertCircle, Percent, CheckSquare, Users, BookOpen, AlertTriangle } from 'lucide-react';
import { Student, Assessment, GradeRecord } from '../types';

interface AnalyticsPanelProps {
  students: Student[];
  assessment: Assessment;
  grades: GradeRecord[];
}

export default function AnalyticsPanel({ students, assessment, grades }: AnalyticsPanelProps) {
  // Filter grades for the active assessment
  const activeGrades = grades.filter(g => g.assessmentId === assessment.id);
  const totalStudents = students.length;
  const gradedCount = activeGrades.length;
  
  if (totalStudents === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-8 text-center text-slate-500" id="analytics-no-students">
        No students enrolled. Analytics will generate once roster is updated.
      </div>
    );
  }

  if (gradedCount === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-8 text-center" id="analytics-no-grades">
        <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-600">Waiting for grades...</p>
        <p className="text-xs text-slate-400 mt-1">Upload CSV or enter student marks manually above to view performance analytics.</p>
      </div>
    );
  }

  // Calculate metrics
  const scores = activeGrades.map(g => g.score);
  const highestScore = Math.max(...scores);
  const lowestScore = Math.min(...scores);
  const sum = scores.reduce((acc, curr) => acc + curr, 0);
  const averageScore = sum / gradedCount;
  const averagePercentage = (averageScore / assessment.maxMarks) * 100;
  
  // Find top and at-risk students
  const highestStudents = activeGrades
    .filter(g => g.score === highestScore)
    .map(g => students.find(s => s.id === g.studentId)?.name || 'Unknown Student');

  const lowestStudents = activeGrades
    .filter(g => g.score === lowestScore)
    .map(g => students.find(s => s.id === g.studentId)?.name || 'Unknown Student');

  // Passing criteria (>= 50% percentage)
  const passThreshold = assessment.maxMarks * 0.5;
  const passingGrades = activeGrades.filter(g => g.score >= passThreshold);
  const passRate = (passingGrades.length / gradedCount) * 100;

  // Grade buckets
  let gradeCounts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  activeGrades.forEach(g => {
    const pct = (g.score / assessment.maxMarks) * 100;
    if (pct >= 90) gradeCounts.A++;
    else if (pct >= 80) gradeCounts.B++;
    else if (pct >= 70) gradeCounts.C++;
    else if (pct >= 60) gradeCounts.D++;
    else gradeCounts.F++;
  });

  const topAchievers = activeGrades
    .filter(g => (g.score / assessment.maxMarks) * 100 >= 80)
    .map(g => ({
      name: students.find(s => s.id === g.studentId)?.name || 'Unknown',
      score: g.score,
      percentage: Math.round((g.score / assessment.maxMarks) * 100),
    }))
    .sort((a, b) => b.score - a.score);

  const atRiskStudents = activeGrades
    .filter(g => (g.score / assessment.maxMarks) * 100 < 50)
    .map(g => ({
      name: students.find(s => s.id === g.studentId)?.name || 'Unknown',
      score: g.score,
      percentage: Math.round((g.score / assessment.maxMarks) * 100),
    }))
    .sort((a, b) => a.score - b.score);

  // SVG Chart sizing
  const maxBucketCount = Math.max(...Object.values(gradeCounts), 1);
  const buckets = [
    { label: 'A (90%+)', count: gradeCounts.A, color: 'fill-emerald-500 hover:fill-emerald-600' },
    { label: 'B (80-89%)', count: gradeCounts.B, color: 'fill-teal-500 hover:fill-teal-600' },
    { label: 'C (70-79%)', count: gradeCounts.C, color: 'fill-sky-500 hover:fill-sky-600' },
    { label: 'D (60-69%)', count: gradeCounts.D, color: 'fill-amber-500 hover:fill-amber-600' },
    { label: 'F (<60%)', count: gradeCounts.F, color: 'fill-rose-500 hover:fill-rose-600' },
  ];

  return (
    <div className="space-y-6" id="analytics-panel-root">
      {/* Key Metrics Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" id="analytics-metrics-bento">
        {/* Metric: Average */}
        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Class Avg</span>
            <div className="p-1 px-1.5 bg-indigo-50 text-indigo-700 rounded-md text-[10px] font-bold">
              {Math.round(averagePercentage)}%
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold font-mono text-slate-800">
              {averageScore.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ {assessment.maxMarks}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Overall subject curve</p>
          </div>
        </div>

        {/* Metric: Pass Rate */}
        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Pass Rate</span>
            <Percent className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold font-mono text-slate-800">
              {Math.round(passRate)}%
            </div>
            <p className="text-[10px] text-emerald-500 font-semibold mt-0.5">
              {passingGrades.length} of {gradedCount} passed
            </p>
          </div>
        </div>

        {/* Metric: Completion */}
        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Assessed</span>
            <CheckSquare className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold font-mono text-slate-800">
              {Math.round((gradedCount / totalStudents) * 100)}%
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {gradedCount} of {totalStudents} columns
            </p>
          </div>
        </div>

        {/* Metric: Highest */}
        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Highest</span>
            <Award className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold font-mono text-slate-800">
              {highestScore} <span className="text-xs font-normal text-slate-400">/ {assessment.maxMarks}</span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5" title={highestStudents.join(', ')}>
              {highestStudents[0]} {highestStudents.length > 1 ? `(+${highestStudents.length - 1} more)` : ''}
            </p>
          </div>
        </div>

        {/* Metric: Lowest */}
        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-2xs col-span-2 lg:col-span-1 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-tight">Lowest</span>
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold font-mono text-slate-800">
              {lowestScore} <span className="text-xs font-normal text-slate-400">/ {assessment.maxMarks}</span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5" title={lowestStudents.join(', ')}>
              {lowestStudents[0]} {lowestStudents.length > 1 ? `(+${lowestStudents.length - 1} more)` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="analytics-visuals-row">
        {/* Grade Distribution Chart */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-5 lg:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
            Marks Grade Distribution Curve
          </h3>
          
          <div className="h-60 flex flex-col justify-between" id="distribution-chart-wrapper">
            <div className="flex-1 flex items-end gap-6 md:gap-10 border-b border-slate-150 pb-2 px-4 relative">
              {/* Y Axis Grid lines */}
              <div className="absolute left-0 right-0 bottom-1/4 border-b border-dashed border-slate-100 w-full pointer-events-none"></div>
              <div className="absolute left-0 right-0 bottom-2/4 border-b border-dashed border-slate-100 w-full pointer-events-none"></div>
              <div className="absolute left-0 right-0 bottom-3/4 border-b border-dashed border-slate-100 w-full pointer-events-none"></div>

              {buckets.map((b, idx) => {
                const heightPct = (b.count / maxBucketCount) * 100;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center group relative z-10">
                    {/* Tooltip on hover */}
                    <div className="absolute -top-10 opacity-0 group-hover:opacity-100 bg-slate-800 text-white font-mono text-[10px] py-1 px-1.5 rounded transition-all pointer-events-none whitespace-nowrap shadow-sm">
                      {b.count} student{b.count !== 1 ? 's' : ''} ({Math.round((b.count / gradedCount) * 100)}%)
                    </div>
                    {/* Visual Bar */}
                    <div 
                      style={{ height: `${heightPct}%`, minHeight: b.count > 0 ? '8px' : '2px' }}
                      className={`w-full rounded-t-md transition-all duration-500 ${b.color} cursor-pointer shadow-2xs`}
                    ></div>
                    {/* Value Badge inside count */}
                    {b.count > 0 && (
                      <span className="text-[10px] font-bold text-slate-600 mt-1.5 font-mono">
                        {b.count}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            
            {/* X Axis Labels */}
            <div className="flex justify-between items-center px-4 pt-2">
              {buckets.map((b, idx) => (
                <div key={idx} className="flex-1 text-center">
                  <span className="text-[10px] font-bold text-slate-700 tracking-tight">
                    {b.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Lists: At Risk & Top Performers */}
        <div className="grid grid-cols-1 gap-6">
          {/* Top Achievers List */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-5 flex flex-col">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-3 flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              High Achievers (80% & Above)
            </h3>
            <div className="flex-1 overflow-y-auto max-h-[160px] divide-y divide-slate-50 pr-1">
              {topAchievers.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4">No students currently in higher band.</p>
              ) : (
                topAchievers.map((s, idx) => (
                  <div key={idx} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700">{s.name}</span>
                    <span className="font-mono bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-1.5 py-0.5 rounded">
                      {s.score}pts ({s.percentage}%)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* At Risk List */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-5 flex flex-col">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-600 mb-3 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Requires Support (Below 50%)
            </h3>
            <div className="flex-1 overflow-y-auto max-h-[160px] divide-y divide-slate-50 pr-1">
              {atRiskStudents.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4">All students performing above passing threshold.</p>
              ) : (
                atRiskStudents.map((s, idx) => (
                  <div key={idx} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700">{s.name}</span>
                    <span className="font-mono bg-rose-50 text-rose-700 border border-rose-100 font-bold px-1.5 py-0.5 rounded">
                      {s.score}pts ({s.percentage}%)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
