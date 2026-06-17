/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SchoolClass {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string; // 'Form 1' to 'Form 6'
  program?: 'Checkpoint' | 'IGCSE' | 'A-Level';
}

export interface Student {
  id: string;
  name: string;
  studentId: string; // Unique school identifier or roll number
  assignedClassIds?: string[]; // Classes this student is enrolled in
  photoUrl?: string; // Base64 captured photo or custom image URL
}

export interface Assessment {
  id: string;
  classId: string;
  name: string;
  maxMarks: number;
  weightage: number; // Percentage contribution of this assessment to final grade (e.g., 20 = 20%)
  weight: number; // Weight field (1-100) for calculating weighted student performance
  date: string;
  type?: 'Monthly' | 'Termly'; // Monthly or Termly test type
  calculationMethod?: 'averaged' | 'continuous'; // Average Paper vs. Continuous Assessment
  papersCount?: number; // Number of papers to average: 1, 2 or 3
}

export interface GradeRecord {
  studentId: string;
  assessmentId: string;
  score: number; // Actual marks achieved, up to maxMarks or overall average
  remarks?: string;
  paperScores?: number[]; // Scores for Paper 1, Paper 2, and Paper 3
}

export interface CSVColumnMapping {
  studentNameKey: string;
  studentIdKey: string;
  scoreKey: string;
}

export interface CSVRow {
  [key: string]: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  date: string; // 'YYYY-MM-DD'
  status: AttendanceStatus;
  remarks?: string;
}
