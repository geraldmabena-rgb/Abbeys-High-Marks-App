/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SchoolClass, Student, Assessment, GradeRecord, AttendanceRecord } from '../types';

export const INITIAL_CLASSES: SchoolClass[] = [
  {
    id: 'class-1',
    name: 'F2-Alpha',
    subject: 'Mathematics',
    gradeLevel: 'F2',
    program: 'Checkpoint',
  },
  {
    id: 'class-2',
    name: 'F4-Beta',
    subject: 'Physics',
    gradeLevel: 'F4',
    program: 'IGCSE',
  },
  {
    id: 'class-3',
    name: 'F6-Science',
    subject: 'Chemistry',
    gradeLevel: 'F6',
    program: 'A-Level',
  },
];

export const INITIAL_STUDENTS_BY_CLASS: { [classId: string]: Student[] } = {
  'class-1': [
    { id: 'stud-101', name: 'Alexander Smith', studentId: 'STU202601' },
    { id: 'stud-102', name: 'Sophia Johnson', studentId: 'STU202602' },
    { id: 'stud-103', name: 'Oliver Williams', studentId: 'STU202603' },
    { id: 'stud-104', name: 'Emma Brown', studentId: 'STU202604' },
    { id: 'stud-105', name: 'Liam Jones', studentId: 'STU202605' },
    { id: 'stud-106', name: 'Isabella Garcia', studentId: 'STU202606' },
    { id: 'stud-107', name: 'Mason Miller', studentId: 'STU202607' },
    { id: 'stud-108', name: 'Mia Davis', studentId: 'STU202608' },
    { id: 'stud-109', name: 'Lucas Rodriguez', studentId: 'STU202609' },
    { id: 'stud-110', name: 'Charlotte Martinez', studentId: 'STU202610' },
  ],
  'class-2': [
    { id: 'stud-201', name: 'Ethan Anderson', studentId: 'STU202621' },
    { id: 'stud-202', name: 'Ava Taylor', studentId: 'STU202622' },
    { id: 'stud-203', name: 'Noah Thomas', studentId: 'STU202623' },
    { id: 'stud-204', name: 'Amelia Moore', studentId: 'STU202624' },
    { id: 'stud-205', name: 'James Jackson', studentId: 'STU202625' },
    { id: 'stud-206', name: 'Harper Martin', studentId: 'STU202626' },
    { id: 'stud-207', name: 'Benjamin Lee', studentId: 'STU202627' },
    { id: 'stud-208', name: 'Evelyn Perez', studentId: 'STU202628' },
  ],
  'class-3': [
    { id: 'stud-301', name: 'Tinashe Moyo', studentId: 'STU202641' },
    { id: 'stud-302', name: 'Ruvimbo Ndlovu', studentId: 'STU202642' },
    { id: 'stud-303', name: 'Chipo Sibanda', studentId: 'STU202643' },
    { id: 'stud-304', name: 'Farai Ncube', studentId: 'STU202644' },
    { id: 'stud-305', name: 'Thabo Dube', studentId: 'STU202645' },
  ]
};

export const INITIAL_ASSESSMENTS: Assessment[] = [
  {
    id: 'assess-1-1',
    classId: 'class-1',
    name: 'Midterm Examination',
    maxMarks: 100,
    weightage: 40,
    weight: 40,
    date: '2026-04-15',
    type: 'Termly',
    calculationMethod: 'continuous'
  },
  {
    id: 'assess-1-2',
    classId: 'class-1',
    name: 'Algebra Test Quiz',
    maxMarks: 50,
    weightage: 15,
    weight: 15,
    date: '2026-05-10',
    type: 'Monthly',
    calculationMethod: 'averaged'
  },
  {
    id: 'assess-1-3',
    classId: 'class-1',
    name: 'Geometry Project',
    maxMarks: 30,
    weightage: 20,
    weight: 20,
    date: '2026-05-25',
    type: 'Monthly',
    calculationMethod: 'averaged'
  },
  {
    id: 'assess-2-1',
    classId: 'class-2',
    name: 'Mechanics Unit Exam',
    maxMarks: 80,
    weightage: 50,
    weight: 50,
    date: '2026-04-20',
    type: 'Termly',
    calculationMethod: 'continuous'
  },
  {
    id: 'assess-2-2',
    classId: 'class-2',
    name: 'Wave Optics Lab Report',
    maxMarks: 20,
    weightage: 15,
    weight: 15,
    date: '2026-05-18',
    type: 'Monthly',
    calculationMethod: 'averaged'
  },
  {
    id: 'assess-3-1',
    classId: 'class-3',
    name: 'Organic Chemistry Test',
    maxMarks: 100,
    weightage: 50,
    weight: 50,
    date: '2026-05-12',
    type: 'Monthly',
    calculationMethod: 'averaged'
  },
  {
    id: 'assess-3-2',
    classId: 'class-3',
    name: 'Acid-Base Titration Lab',
    maxMarks: 50,
    weightage: 50,
    weight: 50,
    date: '2026-05-28',
    type: 'Monthly',
    calculationMethod: 'averaged'
  }
];

export const INITIAL_GRADES: GradeRecord[] = [
  // Class 10-A Midterm
  { studentId: 'stud-101', assessmentId: 'assess-1-1', score: 85, remarks: 'Excellent logical skills' },
  { studentId: 'stud-102', assessmentId: 'assess-1-1', score: 92, remarks: 'Very neat proof presentation' },
  { studentId: 'stud-103', assessmentId: 'assess-1-1', score: 78 },
  { studentId: 'stud-104', assessmentId: 'assess-1-1', score: 45, remarks: 'Needs revision of quadratic formula' },
  { studentId: 'stud-105', assessmentId: 'assess-1-1', score: 62 },
  { studentId: 'stud-106', assessmentId: 'assess-1-1', score: 95, remarks: 'Perfect score in Section B' },
  { studentId: 'stud-107', assessmentId: 'assess-1-1', score: 71 },
  { studentId: 'stud-108', assessmentId: 'assess-1-1', score: 58 },
  { studentId: 'stud-109', assessmentId: 'assess-1-1', score: 83 },
  { studentId: 'stud-110', assessmentId: 'assess-1-1', score: 38, remarks: 'Please schedule extra help' },

  // Class 10-A Quiz
  { studentId: 'stud-101', assessmentId: 'assess-1-2', score: 42 },
  { studentId: 'stud-102', assessmentId: 'assess-1-2', score: 48 },
  { studentId: 'stud-103', assessmentId: 'assess-1-2', score: 39 },
  { studentId: 'stud-104', assessmentId: 'assess-1-2', score: 31 },
  { studentId: 'stud-105', assessmentId: 'assess-1-2', score: 28 },
  { studentId: 'stud-106', assessmentId: 'assess-1-2', score: 50, remarks: 'Flawless quiz' },
  { studentId: 'stud-107', assessmentId: 'assess-1-2', score: 35 },
  { studentId: 'stud-108', assessmentId: 'assess-1-2', score: 24 },
  { studentId: 'stud-109', assessmentId: 'assess-1-2', score: 41 },
  { studentId: 'stud-110', assessmentId: 'assess-1-2', score: 26 },

  // Class 11-B Unit Exam
  { studentId: 'stud-201', assessmentId: 'assess-2-1', score: 72, remarks: 'Good kinematics section' },
  { studentId: 'stud-202', assessmentId: 'assess-2-1', score: 68 },
  { studentId: 'stud-203', assessmentId: 'assess-2-1', score: 55 },
  { studentId: 'stud-204', assessmentId: 'assess-2-1', score: 79, remarks: 'Outstanding friction problems' },
  { studentId: 'stud-205', assessmentId: 'assess-2-1', score: 32, remarks: 'Lacks diagrams, missed 3 questions' },
  { studentId: 'stud-206', assessmentId: 'assess-2-1', score: 61 },
  { studentId: 'stud-207', assessmentId: 'assess-2-1', score: 48 },
  { studentId: 'stud-208', assessmentId: 'assess-2-1', score: 75 },

  // Class 6-Science Chem Exam (assess-3-1) - Max 100
  { studentId: 'stud-301', assessmentId: 'assess-3-1', score: 88, remarks: 'Strong lab work' },
  { studentId: 'stud-302', assessmentId: 'assess-3-1', score: 94, remarks: 'Superb theoretical writeups' },
  { studentId: 'stud-303', assessmentId: 'assess-3-1', score: 76, remarks: 'Excellent precision' },
  { studentId: 'stud-304', assessmentId: 'assess-3-1', score: 58, remarks: 'Needs revision of carbon reactions' },
  { studentId: 'stud-305', assessmentId: 'assess-3-1', score: 81 },

  // Class 6-Science Titration Lab (assess-3-2) - Max 50
  { studentId: 'stud-301', assessmentId: 'assess-3-2', score: 45 },
  { studentId: 'stud-302', assessmentId: 'assess-3-2', score: 48 },
  { studentId: 'stud-303', assessmentId: 'assess-3-2', score: 38 },
  { studentId: 'stud-304', assessmentId: 'assess-3-2', score: 29 },
  { studentId: 'stud-305', assessmentId: 'assess-3-2', score: 42 },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  // class-1: Form 2-Alpha (10 students) - 2026-06-01
  { id: 'att-1-101', classId: 'class-1', studentId: 'stud-101', date: '2026-06-01', status: 'present' },
  { id: 'att-1-102', classId: 'class-1', studentId: 'stud-102', date: '2026-06-01', status: 'present' },
  { id: 'att-1-103', classId: 'class-1', studentId: 'stud-103', date: '2026-06-01', status: 'late', remarks: 'Late due to bus breakdown' },
  { id: 'att-1-104', classId: 'class-1', studentId: 'stud-104', date: '2026-06-01', status: 'present' },
  { id: 'att-1-105', classId: 'class-1', studentId: 'stud-105', date: '2026-06-01', status: 'absent', remarks: 'Sick leave requested' },
  { id: 'att-1-106', classId: 'class-1', studentId: 'stud-106', date: '2026-06-01', status: 'present' },
  { id: 'att-1-107', classId: 'class-1', studentId: 'stud-107', date: '2026-06-01', status: 'present' },
  { id: 'att-1-108', classId: 'class-1', studentId: 'stud-108', date: '2026-06-01', status: 'present' },
  { id: 'att-1-109', classId: 'class-1', studentId: 'stud-109', date: '2026-06-01', status: 'excused', remarks: 'Music competition' },
  { id: 'att-1-110', classId: 'class-1', studentId: 'stud-110', date: '2026-06-01', status: 'present' },

  // class-1: Form 2-Alpha - 2026-05-29
  { id: 'att-1-201', classId: 'class-1', studentId: 'stud-101', date: '2026-05-29', status: 'present' },
  { id: 'att-1-202', classId: 'class-1', studentId: 'stud-102', date: '2026-05-29', status: 'present' },
  { id: 'att-1-203', classId: 'class-1', studentId: 'stud-103', date: '2026-05-29', status: 'present' },
  { id: 'att-1-204', classId: 'class-1', studentId: 'stud-104', date: '2026-05-29', status: 'present' },
  { id: 'att-1-205', classId: 'class-1', studentId: 'stud-105', date: '2026-05-29', status: 'present' },
  { id: 'att-1-206', classId: 'class-1', studentId: 'stud-106', date: '2026-05-29', status: 'present' },
  { id: 'att-1-207', classId: 'class-1', studentId: 'stud-107', date: '2026-05-29', status: 'present' },
  { id: 'att-1-208', classId: 'class-1', studentId: 'stud-108', date: '2026-05-29', status: 'absent', remarks: 'Unwell' },
  { id: 'att-1-209', classId: 'class-1', studentId: 'stud-109', date: '2026-05-29', status: 'present' },
  { id: 'att-1-210', classId: 'class-1', studentId: 'stud-110', date: '2026-05-29', status: 'present' },

  // class-2: Form 4-Beta - 2026-06-01
  { id: 'att-2-101', classId: 'class-2', studentId: 'stud-201', date: '2026-06-01', status: 'present' },
  { id: 'att-2-102', classId: 'class-2', studentId: 'stud-202', date: '2026-06-01', status: 'present' },
  { id: 'att-2-103', classId: 'class-2', studentId: 'stud-203', date: '2026-06-01', status: 'present' },
  { id: 'att-2-104', classId: 'class-2', studentId: 'stud-204', date: '2026-06-01', status: 'present' },
  { id: 'att-2-105', classId: 'class-2', studentId: 'stud-205', date: '2026-06-01', status: 'present' },
  { id: 'att-2-106', classId: 'class-2', studentId: 'stud-206', date: '2026-06-01', status: 'present' },
  { id: 'att-2-107', classId: 'class-2', studentId: 'stud-207', date: '2026-06-01', status: 'late', remarks: 'Overslept' },
  { id: 'att-2-108', classId: 'class-2', studentId: 'stud-208', date: '2026-06-01', status: 'present' },

  // class-3: Form 6-Science - 2026-06-01
  { id: 'att-3-101', classId: 'class-3', studentId: 'stud-301', date: '2026-06-01', status: 'present' },
  { id: 'att-3-102', classId: 'class-3', studentId: 'stud-302', date: '2026-06-01', status: 'present' },
  { id: 'att-3-103', classId: 'class-3', studentId: 'stud-303', date: '2026-06-01', status: 'present' },
  { id: 'att-3-104', classId: 'class-3', studentId: 'stud-304', date: '2026-06-01', status: 'absent', remarks: 'Olympiad prep' },
  { id: 'att-3-105', classId: 'class-3', studentId: 'stud-305', date: '2026-06-01', status: 'present' },
];
