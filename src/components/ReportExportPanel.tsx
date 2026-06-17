/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FileSpreadsheet, Download, FileText, Settings, Sparkles, Check, 
  ChevronRight, Calendar, Calculator, Info, Landmark, HelpCircle, Search
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SchoolClass, Student, Assessment, GradeRecord } from '../types';
import { getStudentPic } from './StudentManager';

interface ReportExportPanelProps {
  classes: SchoolClass[];
  studentsByClass: { [classId: string]: Student[] };
  assessments: Assessment[];
  grades: GradeRecord[];
}

export default function ReportExportPanel({
  classes,
  studentsByClass,
  assessments,
  grades,
}: ReportExportPanelProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [reportType, setReportType] = useState<'Monthly' | 'Termly' | 'All'>('All');
  const [calcMethod, setCalcMethod] = useState<'averaged' | 'continuous'>('averaged');
  const [termName, setTermName] = useState<string>('Term 2, 2026');

  // Sub tab navigation: 'subject_summary' or 'multi_subject_card'
  const [subTab, setSubTab] = useState<'subject_summary' | 'multi_subject_card'>('subject_summary');

  // Multi-subject report card states
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [selectedStudentKey, setSelectedStudentKey] = useState<string>('');
  const [customPrincipalComment, setCustomPrincipalComment] = useState<string>('Demonstrated high academic rigor and solid work ethic across all target fields. Highly recommended to maintain standard.');
  const [excludedClassIds, setExcludedClassIds] = useState<string[]>([]);

  const toggleClassExclusion = (classId: string) => {
    setExcludedClassIds(prev => 
      prev.includes(classId) ? prev.filter(id => id !== classId) : [...prev, classId]
    );
  };

  const includeAllClasses = (classIds: string[]) => {
    setExcludedClassIds(prev => prev.filter(id => !classIds.includes(id)));
  };

  const excludeAllClasses = (classIds: string[]) => {
    setExcludedClassIds(prev => {
      const filtered = prev.filter(id => !classIds.includes(id));
      return [...filtered, ...classIds];
    });
  };

  // Get all unique students
  const allUniqueStudents: Student[] = [];
  const seenIds = new Set<string>();

  Object.values(studentsByClass).forEach(studentList => {
    studentList.forEach(student => {
      const uniqueKey = student.studentId || student.id;
      if (!seenIds.has(uniqueKey)) {
        seenIds.add(uniqueKey);
        allUniqueStudents.push(student);
      }
    });
  });

  const getStudentEnrollments = (st: Student) => {
    const enrollments: { schoolClass: SchoolClass; studentInClass: Student }[] = [];
    classes.forEach(cls => {
      const classStudentList = studentsByClass[cls.id] || [];
      const foundStudent = classStudentList.find(s => 
        (s.studentId && s.studentId === st.studentId) || s.id === st.id
      );
      if (foundStudent) {
        enrollments.push({ schoolClass: cls, studentInClass: foundStudent });
      }
    });
    return enrollments;
  };

  const computeStudentGradeForClass = (
    st: Student,
    schoolClass: SchoolClass,
    typeFilter: 'All' | 'Monthly' | 'Termly' = 'All',
    methodRule: 'averaged' | 'continuous' = 'averaged'
  ) => {
    const classAssessments = assessments.filter(a => {
      const isClassMatch = a.classId === schoolClass.id;
      if (!isClassMatch) return false;
      if (typeFilter === 'All') return true;
      return a.type === typeFilter || (!a.type && typeFilter === 'Monthly');
    });

    const studentGrades = grades.filter(g => 
      classAssessments.some(a => a.id === g.assessmentId) && 
      (g.studentId === st.id || (g.studentId && st.studentId && g.studentId === st.studentId))
    );

    const paperScores: { [assessmentId: string]: number } = {};
    const paperPercents: { [assessmentId: string]: number } = {};
    
    classAssessments.forEach(ass => {
      const record = studentGrades.find(g => g.assessmentId === ass.id);
      if (record && record.score !== undefined) {
        paperScores[ass.id] = record.score;
        paperPercents[ass.id] = (record.score / ass.maxMarks) * 100;
      }
    });

    let finalPercentage = 0;
    let validCount = 0;

    if (methodRule === 'averaged') {
      let totalPercent = 0;
      classAssessments.forEach(ass => {
        if (paperPercents[ass.id] !== undefined) {
          totalPercent += paperPercents[ass.id];
          validCount++;
        }
      });
      finalPercentage = validCount > 0 ? (totalPercent / validCount) : 0;
    } else {
      let totalWeighted = 0;
      let totalWeight = 0;
      classAssessments.forEach(ass => {
        if (paperPercents[ass.id] !== undefined) {
          const w = ass.weight ?? ass.weightage ?? 20;
          totalWeighted += paperPercents[ass.id] * w;
          totalWeight += w;
        }
      });
      finalPercentage = totalWeight > 0 ? (totalWeighted / totalWeight) : 0;
    }

    let letterGrade = 'U';
    if (finalPercentage >= 80) letterGrade = 'A*';
    else if (finalPercentage >= 70) letterGrade = 'A';
    else if (finalPercentage >= 60) letterGrade = 'B';
    else if (finalPercentage >= 50) letterGrade = 'C';
    else if (finalPercentage >= 40) letterGrade = 'D';

    let recommendation = 'Needs academic consultation.';
    if (finalPercentage >= 75) recommendation = 'Exceptional performance. Keep stretching targets.';
    else if (finalPercentage >= 60) recommendation = 'Consistent worker. Capable of higher tier scores.';
    else if (finalPercentage >= 50) recommendation = 'Passed. Focus on revision.';

    return {
      classAssessments,
      paperScores,
      paperPercents,
      finalPercentage: Math.round(finalPercentage * 10) / 10,
      letterGrade,
      recommendation,
      completedCount: validCount,
      totalCount: classAssessments.length
    };
  };

  const currentStudentKey = selectedStudentKey || (allUniqueStudents[0]?.studentId || allUniqueStudents[0]?.id || '');
  const activeStudent = allUniqueStudents.find(s => (s.studentId || s.id) === currentStudentKey);
  const studentEnrollments = activeStudent ? getStudentEnrollments(activeStudent) : [];

  const studentSubjectScores = studentEnrollments
    .map(enrol => {
      const gradeDetails = computeStudentGradeForClass(activeStudent!, enrol.schoolClass, reportType, calcMethod);
      return {
        schoolClass: enrol.schoolClass,
        ...gradeDetails
      };
    })
    .filter(item => !excludedClassIds.includes(item.schoolClass.id));

  const gradeToGpa = (grade: string): number => {
    switch (grade) {
      case 'A*': return 5.0;
      case 'A': return 4.0;
      case 'B': return 3.0;
      case 'C': return 2.0;
      case 'D': return 1.0;
      default: return 0.0;
    }
  };

  const cumulativeMeanPct = studentSubjectScores.length > 0
    ? studentSubjectScores.reduce((sum, item) => sum + item.finalPercentage, 0) / studentSubjectScores.length
    : 0;

  const cumulativeGpa = studentSubjectScores.length > 0
    ? studentSubjectScores.reduce((sum, item) => sum + gradeToGpa(item.letterGrade), 0) / studentSubjectScores.length
    : 0;

  const filteredStudents = allUniqueStudents.filter(s => {
    const q = studentSearch.toLowerCase();
    return s.name.toLowerCase().includes(q) || (s.studentId && s.studentId.toLowerCase().includes(q));
  });

  const exportMultiSubjectCSV = () => {
    if (!activeStudent || studentSubjectScores.length === 0) return;

    let headers = ['Subject Code', 'Course Domain', 'Classroom Name', 'Milestones Done', 'Avg Score Percent', 'Cambridge Letter Grade', 'Comments'];
    let csvContent = '\uFEFF';
    csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(',') + '\n';

    studentSubjectScores.forEach(scoreItem => {
      const row = [
        `"SUB-${scoreItem.schoolClass.id.toUpperCase()}"`,
        `"${scoreItem.schoolClass.subject.replace(/"/g, '""')}"`,
        `"${scoreItem.schoolClass.name.replace(/"/g, '""')}"`,
        `"${scoreItem.completedCount} of ${scoreItem.totalCount}"`,
        `"${scoreItem.finalPercentage}%"`,
        `"${scoreItem.letterGrade}"`,
        `"${scoreItem.recommendation.replace(/"/g, '""')}"`
      ];
      csvContent += row.join(',') + '\n';
    });

    csvContent += '\n';
    csvContent += `"CUMULATIVE RECORDS"\n`;
    csvContent += `"Subjects Enrolled","${studentSubjectScores.length}"\n`;
    csvContent += `"Cumulative Mean","${Math.round(cumulativeMeanPct * 10) / 10}%"\n`;
    csvContent += `"Overall GPA Index","${Math.round(cumulativeGpa * 100) / 100} / 5.0"\n`;
    csvContent += `"Remarks Comment","${customPrincipalComment.replace(/"/g, '""')}"\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeStudent.name.replace(/\s+/g, '_')}_MultiSubject_ReportCard.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportMultiSubjectPDF = () => {
    if (!activeStudent || studentSubjectScores.length === 0) return;

    const doc = new jsPDF('p', 'mm', 'a4');
    
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, 210, 42, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('ABBEYS HIGH SCHOOL', 15, 20);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('A Legacy of Excellence, Dignity, and Knowledge  •  Grade: Form 1 - 6', 15, 26);
    doc.text(`Official Academic Student Record`, 15, 31);
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    const rightHeaderTitleMulti = reportType === 'Monthly' 
      ? 'MONTHLY PROGRESS REPORT' 
      : reportType === 'Termly' 
        ? 'END OF TERM REPORT CARD' 
        : 'COMPREHENSIVE TERM REPORT';
    doc.text(rightHeaderTitleMulti, 120, 21);
    doc.setFontSize(8);
    doc.setFont('Helvetica', 'normal');
    doc.text(`academic.abbeyshigh.ac`, 120, 27);
    const rightHeaderSubMulti = reportType === 'Monthly' 
      ? 'Continuous Formative Evaluation' 
      : reportType === 'Termly' 
        ? 'Official Summative Evaluation' 
        : 'Formative & Summative Multi-Subject Matrix';
    doc.text(rightHeaderSubMulti, 120, 32);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, 48, 180, 28, 'FD');
    
    doc.setTextColor(30, 41, 59);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    
    doc.text('Student Full Name:', 18, 54);
    doc.setFont('Helvetica', 'normal');
    doc.text(activeStudent.name, 55, 54);
    
    doc.setFont('Helvetica', 'bold');
    doc.text('Student Roll-ID (Roll No):', 18, 61);
    doc.setFont('Helvetica', 'normal');
    doc.text(activeStudent.studentId || activeStudent.id, 55, 61);

    doc.setFont('Helvetica', 'bold');
    doc.text('Enrolled Form Stream:', 18, 68);
    doc.setFont('Helvetica', 'normal');
    const defaultStream = studentEnrollments[0]?.schoolClass.gradeLevel || 'General Stream';
    doc.text(defaultStream, 55, 68);

    doc.setFont('Helvetica', 'bold');
    doc.text('Academic Period:', 115, 54);
    doc.setFont('Helvetica', 'normal');
    doc.text(termName, 145, 54);

    doc.setFont('Helvetica', 'bold');
    doc.text('Report Scope:', 115, 61);
    doc.setFont('Helvetica', 'normal');
    doc.text(reportType === 'All' ? 'Full Session Summary' : `${reportType} Tests`, 145, 61);

    doc.setFont('Helvetica', 'bold');
    doc.text('Formula Rule:', 115, 68);
    doc.setFont('Helvetica', 'normal');
    doc.text(calcMethod === 'averaged' ? 'Averaged Papers' : 'Continuous Weightage', 145, 68);

    doc.setTextColor(79, 70, 229);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('ACADEMIC DOMAIN MATRIX', 15, 83);

    const tableHeaders = [['Subject Code', 'Course Domain', 'Assigned Class Group', 'Assessments Count', 'Grade Avg (%)', 'Cambridge Grade', 'Course Comments']];
    
    const tableRows = studentSubjectScores.map(scoreItem => [
      `SUB-${scoreItem.schoolClass.id.toUpperCase()}`,
      scoreItem.schoolClass.subject,
      scoreItem.schoolClass.name,
      `${scoreItem.completedCount} of ${scoreItem.totalCount}`,
      `${scoreItem.finalPercentage}%`,
      scoreItem.letterGrade,
      scoreItem.recommendation
    ]);

    autoTable(doc, {
      startY: 87,
      head: tableHeaders,
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle'
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 20 },
        1: { fontStyle: 'bold', cellWidth: 28 },
        2: { cellWidth: 26 },
        3: { halign: 'center', cellWidth: 22 },
        4: { fontStyle: 'bold', halign: 'center', cellWidth: 22 },
        5: { fontStyle: 'bold', halign: 'center', cellWidth: 20 },
      },
      styles: {
        fontSize: 8,
        cellPadding: 3
      },
      didParseCell: function (data: any) {
        if (data.section === 'body' && data.column.index === 5) {
          const grade = data.cell.raw;
          if (grade === 'A*' || grade === 'A') {
            data.cell.styles.textColor = [16, 185, 129];
          } else if (grade === 'U') {
            data.cell.styles.textColor = [239, 68, 68];
          }
        }
      }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;
    const finalBoxY = finalY > 240 ? doc.addPage() || 15 : finalY;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, finalBoxY, 180, 25, 'FD');

    doc.setTextColor(30, 41, 59);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('CUMULATIVE SCHOLASTIC STANDING', 20, finalBoxY + 6);

    doc.setFontSize(8.5);
    doc.text(`Enrolled Subjects: ${studentSubjectScores.length}`, 20, finalBoxY + 12);
    doc.text(`GPA Index Range: 5.0 Max`, 20, finalBoxY + 18);

    doc.text(`Cumulative Marks Mean: ${Math.round(cumulativeMeanPct * 10) / 10}%`, 80, finalBoxY + 12);
    doc.text(`Cumulative GPA: ${Math.round(cumulativeGpa * 100) / 100} / 5.0`, 80, finalBoxY + 18);

    doc.setFont('Helvetica', 'bold');
    doc.text('Performance Verdict:', 140, finalBoxY + 12);
    doc.setFont('Helvetica', 'normal');
    let verdict = 'Needs Improvement';
    if (cumulativeGpa >= 4.0) verdict = 'Honors List (First Class)';
    else if (cumulativeGpa >= 3.0) verdict = 'Satisfactory Standing';
    else if (cumulativeGpa >= 1.5) verdict = 'Academic Probation Warn';
    doc.text(verdict, 140, finalBoxY + 18);

    const commentBlockY = finalBoxY + 31;
    doc.setFillColor(254, 254, 254);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, commentBlockY, 180, 22, 'D');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(79, 70, 229);
    doc.text('CLASS TEACHER / PRINCIPAL OVERVIEW REMARKS', 18, commentBlockY + 5);

    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    
    const splitNote = doc.splitTextToSize(customPrincipalComment, 172);
    doc.text(splitNote, 18, commentBlockY + 10);

    const signaturesY = commentBlockY + 36;
    doc.setDrawColor(203, 213, 225);
    doc.line(15, signaturesY, 75, signaturesY);
    doc.line(135, signaturesY, 195, signaturesY);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Form Counselor Endorsement', 24, signaturesY + 4);
    doc.text('Principal Ratification Office & Seal', 140, signaturesY + 4);

    doc.save(`${activeStudent.name.replace(/\s+/g, '_')}_MultiSubject_ReportCard.pdf`);
  };

  const activeClass = classes.find(c => c.id === selectedClassId);
  const classStudents = selectedClassId ? studentsByClass[selectedClassId] || [] : [];
  
  // Filter assessments based on active class and report category
  const classAssessments = assessments.filter(a => {
    const isClassmatch = a.classId === selectedClassId;
    if (!isClassmatch) return false;
    if (reportType === 'All') return true;
    return a.type === reportType || (!a.type && reportType === 'Monthly'); // fallback unsaved as monthly
  });

  // Calculate final marks and construct compiled records
  const compileReportRecords = () => {
    return classStudents.map(student => {
      const studentGrades = grades.filter(g => 
        classAssessments.some(a => a.id === g.assessmentId) && g.studentId === student.id
      );

      const paperScores: { [assessmentId: string]: number } = {};
      const paperPercents: { [assessmentId: string]: number } = {};
      
      classAssessments.forEach(ass => {
        const record = studentGrades.find(g => g.assessmentId === ass.id);
        if (record && record.score !== undefined) {
          paperScores[ass.id] = record.score;
          paperPercents[ass.id] = (record.score / ass.maxMarks) * 100;
        }
      });

      // Compute final aggregated percentage score
      let finalPercentage = 0;
      let validAssessmentCount = 0;

      if (calcMethod === 'averaged') {
        // Equal-weight average of all completed papers
        let totalPercent = 0;
        classAssessments.forEach(ass => {
          if (paperPercents[ass.id] !== undefined) {
            totalPercent += paperPercents[ass.id];
            validAssessmentCount++;
          }
        });
        finalPercentage = validAssessmentCount > 0 ? (totalPercent / validAssessmentCount) : 0;
      } else {
        // Continuous assessment: uses individual weight contributions
        let totalWeighted = 0;
        let totalWeightWeight = 0;
        
        classAssessments.forEach(ass => {
          if (paperPercents[ass.id] !== undefined) {
            const w = ass.weight ?? ass.weightage ?? 20;
            totalWeighted += paperPercents[ass.id] * w;
            totalWeightWeight += w;
          }
        });
        
        finalPercentage = totalWeightWeight > 0 ? (totalWeighted / totalWeightWeight) : 0;
      }

      // Convert percentage score to Cambridge style letter grades (A*, A, B, C, D, E, U)
      let letterGrade = 'U';
      if (finalPercentage >= 80) letterGrade = 'A*';
      else if (finalPercentage >= 70) letterGrade = 'A';
      else if (finalPercentage >= 60) letterGrade = 'B';
      else if (finalPercentage >= 50) letterGrade = 'C';
      else if (finalPercentage >= 40) letterGrade = 'D';
      else letterGrade = 'U';

      // Dynamic remarks
      let recommendation = 'Needs academic consultation.';
      if (finalPercentage >= 75) recommendation = 'Exceptional performance. Keep stretching targets.';
      else if (finalPercentage >= 60) recommendation = 'Consistent worker. Capable of higher tier scores.';
      else if (finalPercentage >= 50) recommendation = 'Passed. Focus on revision and basic formulas.';

      return {
        student,
        paperScores,
        paperPercents,
        finalPercentage: Math.round(finalPercentage * 10) / 10,
        letterGrade,
        recommendation,
      };
    });
  };

  const compiledRecords = compileReportRecords();

  // Class stats computation
  const getOverallStats = () => {
    if (compiledRecords.length === 0) return { avg: 0, highest: 0, lowest: 0, passRate: 0 };
    const percentages = compiledRecords.map(r => r.finalPercentage);
    const sum = percentages.reduce((total, p) => total + p, 0);
    const avg = sum / percentages.length;
    const highest = Math.max(...percentages);
    const lowest = Math.min(...percentages);
    const passing = percentages.filter(p => p >= 50).length;
    const passRate = (passing / percentages.length) * 100;

    return {
      avg: Math.round(avg * 10) / 10,
      highest: Math.round(highest * 10) / 10,
      lowest: Math.round(lowest * 10) / 10,
      passRate: Math.round(passRate),
    };
  };

  const stats = getOverallStats();

  // CSV EXPORTER FUNCTION
  const exportToCSV = () => {
    if (compiledRecords.length === 0) return;
    
    // Construct CSV file string
    let delimiter = ',';
    let headers = ['Student ID (Roll No)', 'Student Full Name'];
    
    classAssessments.forEach(ass => {
      headers.push(`${ass.name} (${ass.maxMarks} pts)`);
    });
    
    headers.push('Consolidated Percentage (%)');
    headers.push('Letter Grade');
    headers.push('Academic Comments');

    let csvContent = '\uFEFF'; // Add UTF-8 BOM
    csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(delimiter) + '\n';

    compiledRecords.forEach(rec => {
      let row = [
        `"${(rec.student.studentId || '').replace(/"/g, '""')}"`,
        `"${rec.student.name.replace(/"/g, '""')}"`
      ];

      classAssessments.forEach(ass => {
        const score = rec.paperScores[ass.id];
        row.push(score !== undefined ? `"${score}"` : '"N/A"');
      });

      row.push(`"${rec.finalPercentage}%"`);
      row.push(`"${rec.letterGrade}"`);
      row.push(`"${rec.recommendation.replace(/"/g, '""')}"`);

      csvContent += row.join(delimiter) + '\n';
    });

    // Stream download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${(activeClass?.name || 'Class')}_Compiled_${reportType}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // PDF EXPORTER FUNCTION USING jspdf & jspdf-autotable
  const exportToPDF = () => {
    if (compiledRecords.length === 0 || !activeClass) return;

    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Colors Definition (Abbeys High Royal Theme)
    const primaryColor = [79, 70, 229]; // Indigo Royal
    const graySecondary = [100, 116, 139]; // Slate Slate
    
    // Header Style: Elegant Crest and Abbeys High Title
    doc.setFillColor(79, 70, 229); // Royal Background fill top
    doc.rect(0, 0, 210, 42, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('ABBEYS HIGH SCHOOL', 15, 20);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('A Legacy of Excellence, Dignity, and Knowledge  •  Grade: Form 1 - 6', 15, 26);
    doc.text(`Report Center ID: ABB-RM-2026`, 15, 31);
    
    // Academic Flag (Right aligned in header box)
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    const rightHeaderTitle = reportType === 'Monthly' 
      ? 'MONTHLY PROGRESS REPORT' 
      : reportType === 'Termly' 
        ? 'END OF TERM REPORT CARD' 
        : 'COMPREHENSIVE TERM REPORT';
    doc.text(rightHeaderTitle, 130, 21);
    doc.setFontSize(8);
    doc.setFont('Helvetica', 'normal');
    doc.text(`academic.abbeyshigh.ac`, 130, 27);
    const rightHeaderSub = reportType === 'Monthly' 
      ? 'Continuous Formative Evaluation' 
      : reportType === 'Termly' 
        ? 'Official Summative Evaluation' 
        : 'All Formative & Summative Marks';
    doc.text(rightHeaderSub, 130, 32);

    // Section 1: Subject, Class, and Period Metadata
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, 48, 180, 28, 'FD');
    
    doc.setTextColor(30, 41, 59);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    
    doc.text('Classroom:', 18, 54);
    doc.setFont('Helvetica', 'normal');
    doc.text(activeClass.name, 45, 54);
    
    doc.setFont('Helvetica', 'bold');
    doc.text('Subject:', 18, 61);
    doc.setFont('Helvetica', 'normal');
    doc.text(activeClass.subject, 45, 61);

    doc.setFont('Helvetica', 'bold');
    doc.text('Form Level:', 18, 68);
    doc.setFont('Helvetica', 'normal');
    doc.text(`${activeClass.gradeLevel} (${activeClass.program || 'Cambridge Assessment'})`, 45, 68);

    doc.setFont('Helvetica', 'bold');
    doc.text('Calendar Period:', 105, 54);
    doc.setFont('Helvetica', 'normal');
    doc.text(termName, 140, 54);

    doc.setFont('Helvetica', 'bold');
    doc.text('Report Type:', 105, 61);
    doc.setFont('Helvetica', 'normal');
    doc.text(reportType === 'All' ? 'Full Session Summary' : `${reportType} Tests Only`, 140, 61);

    doc.setFont('Helvetica', 'bold');
    doc.text('Compilation Rule:', 105, 68);
    doc.setFont('Helvetica', 'normal');
    doc.text(calcMethod === 'averaged' ? 'Averaged Papers' : 'Continuous Assessments', 140, 68);

    // Section 2: Table Header
    doc.setTextColor(79, 70, 229);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('STUDENT MERIT & MARKS DIRECTORY', 15, 83);

    // Generate table content columns dynamically based on selected assessments
    const tableHeaders = [['Roll ID', 'Student Name']];
    classAssessments.forEach(ass => {
      tableHeaders[0].push(`${ass.name}\n(Max ${ass.maxMarks})`);
    });
    tableHeaders[0].push('Avg %');
    tableHeaders[0].push('Grade');
    tableHeaders[0].push('Rapport / Key Review Comments');

    const tableRows: any[] = [];
    compiledRecords.forEach(rec => {
      const row = [rec.student.studentId, rec.student.name];
      classAssessments.forEach(ass => {
        const score = rec.paperScores[ass.id];
        row.push(score !== undefined ? `${score}` : '-');
      });
      row.push(`${rec.finalPercentage}%`);
      row.push(rec.letterGrade);
      row.push(rec.recommendation);
      tableRows.push(row);
    });

    // Auto Table Plugin instantiation
    autoTable(doc, {
      startY: 87,
      head: tableHeaders,
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle'
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 20 },
        1: { fontStyle: 'bold', cellWidth: 32 },
        // Assessments columns are indices 2 -> classAssessments.length + 1
        // Auto scale remaining
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5
      },
      didParseCell: function (data: any) {
        if (data.section === 'body' && (data.column.index === classAssessments.length + 2)) {
          // Average Column bold and centered
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.halign = 'center';
        }
        if (data.section === 'body' && (data.column.index === classAssessments.length + 3)) {
          // Grade column styling
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.halign = 'center';
          const grade = data.cell.raw;
          if (grade === 'A*' || grade === 'A') {
            data.cell.styles.textColor = [16, 185, 129]; // Emerald (Excellent)
          } else if (grade === 'U') {
            data.cell.styles.textColor = [239, 68, 68]; // Red (Critical)
          }
        }
      }
    });

    // Add Stats Section block at the bottom
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    
    // Bounds Check: If too close to page bottom, create a new page
    if (finalY > 240) {
      doc.addPage();
    }
    
    // Statistics Card Block
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, finalY > 240 ? 15 : finalY, 180, 24, 'FD');
    
    doc.setTextColor(30, 41, 59);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('CLASS STATISTICAL SUMMARY', 20, (finalY > 240 ? 15 : finalY) + 6);
    
    doc.setFontSize(8);
    doc.text(`Enrolled Students: ${classStudents.length}`, 20, (finalY > 240 ? 15 : finalY) + 12);
    doc.text(`Compiled Average: ${stats.avg}%`, 20, (finalY > 240 ? 15 : finalY) + 18);
    
    doc.text(`Pass Rate (>=50%): ${stats.passRate}%`, 80, (finalY > 240 ? 15 : finalY) + 12);
    doc.text(`Highest Mark: ${stats.highest}%`, 80, (finalY > 240 ? 15 : finalY) + 18);
    
    doc.text(`Lowest Mark: ${stats.lowest}%`, 140, (finalY > 240 ? 15 : finalY) + 12);
    doc.text(`Security Code: ABBY-MD5-V22`, 140, (finalY > 240 ? 15 : finalY) + 18);

    // Signatures footer row
    const signatureY = (finalY > 245 ? 15 : finalY) + 38;
    doc.setDrawColor(203, 213, 225);
    doc.line(15, signatureY, 75, signatureY); // Teacher line
    doc.line(135, signatureY, 195, signatureY); // Principal line
    
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Class Teacher Signature', 26, signatureY + 4);
    doc.text('Principal Endorsement / Seal', 145, signatureY + 4);

    // Save File
    doc.save(`${(activeClass.name || 'AbbeysHigh_Class')}_Compiled_${reportType}_Report.pdf`);
  };

  return (
    <div className="space-y-6" id="report-exporter-panel">
      
      {/* Tab Switchers: Single Class Report vs. Comprehensive All Subjects Report Card */}
      <div className="flex border-b border-slate-200 gap-4 mb-2">
        <button
          onClick={() => setSubTab('subject_summary')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-3 transition-all cursor-pointer ${
            subTab === 'subject_summary'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
          id="tab-single-subject-summary"
        >
          <FileText className="w-4 h-4" />
          Single-Subject Report Card
        </button>
        <button
          onClick={() => setSubTab('multi_subject_card')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-3 transition-all cursor-pointer ${
            subTab === 'multi_subject_card'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
          id="tab-all-subjects-card"
        >
          <Sparkles className="w-4 h-4 text-indigo-500" />
          All Subjects Report Card
        </button>
      </div>

      {subTab === 'subject_summary' ? (
        <>
          {/* Settings & Parameters Controls Card */}
          <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-105 pb-5 mb-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2 font-display">
                  <span className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600 inline-block font-sans">
                    <Landmark className="w-5 h-5" />
                  </span>
                  Academic Records & Export Engine
                </h2>
                <p className="text-xs text-slate-400 font-semibold mt-1">
                  Filter Monthly or Termly test cards, configure averaging computations, and print official PDFs or CSV rosters.
                </p>
              </div>
            </div>

            {/* Quick Template Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <button
                type="button"
                onClick={() => {
                  setReportType('Monthly');
                  setCalcMethod('averaged');
                }}
                className={`flex flex-col text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  reportType === 'Monthly'
                    ? 'bg-indigo-50/60 border-indigo-300 ring-2 ring-indigo-100'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`p-1.5 border.5 rounded-lg ${reportType === 'Monthly' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Calendar className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-black text-slate-805">Monthly Progress Report</span>
                </div>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">
                  Focuses on formative continuous evaluation and quick progress checks. Automatically averages periodic test papers.
                </p>
                {reportType === 'Monthly' && (
                  <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest mt-2 flex items-center gap-1 font-display">
                    <Check className="w-3 h-3 text-indigo-600 stroke-[3]" /> Active Template Mode
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setReportType('Termly');
                  setCalcMethod('continuous');
                }}
                className={`flex flex-col text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  reportType === 'Termly'
                    ? 'bg-teal-50/60 border-teal-300 ring-2 ring-teal-100'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`p-1.5 border.5 rounded-lg ${reportType === 'Termly' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Landmark className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-black text-slate-805">End of Term Report</span>
                </div>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">
                  Official summative transcript. Assesses final exam papers using weights and cumulative contribution parameters.
                </p>
                {reportType === 'Termly' && (
                  <span className="text-[9px] font-extrabold text-teal-600 uppercase tracking-widest mt-2 flex items-center gap-1 font-display">
                    <Check className="w-3 h-3 text-teal-600 stroke-[3]" /> Active Template Mode
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setReportType('All');
                  setCalcMethod('averaged');
                }}
                className={`flex flex-col text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  reportType === 'All'
                    ? 'bg-slate-50 border-slate-350 ring-2 ring-slate-100'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`p-1.5 border.5 rounded-lg ${reportType === 'All' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <FileText className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-black text-slate-850">Combined Session Summary</span>
                </div>
                <p className="text-[11px] text-slate-405 font-semibold leading-relaxed">
                  Integrates both cumulative termly assessments and monthly formative components into a unified grade sheet.
                </p>
                {reportType === 'All' && (
                  <span className="text-[9px] font-extrabold text-slate-700 uppercase tracking-widest mt-2 flex items-center gap-1 font-display">
                    <Check className="w-3 h-3 text-slate-700 stroke-[3]" /> Active Template Mode
                  </span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Select Target Class</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-3 px-3 rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.subject} ({c.gradeLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Period/Term Title</label>
                <input
                  type="text"
                  value={termName}
                  onChange={(e) => setTermName(e.target.value)}
                  placeholder="e.g. Term 2, 2026"
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-3 px-3 rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Filter Test Session</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as any)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-3 px-3 rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="All">All Tests (Compiles Papers/Continuous)</option>
                  <option value="Monthly">Monthly Progress Reports Only</option>
                  <option value="Termly">End of Term Examinations Only</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Compilation Methodology</label>
                <select
                  value={calcMethod}
                  onChange={(e) => setCalcMethod(e.target.value as any)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-3 px-3 rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="averaged">Averaged Papers (equal percent ratio)</option>
                  <option value="continuous">Continuous Tests (uses weighted % system)</option>
                </select>
              </div>

            </div>

            {/* Calculation Policy Notice */}
            <div className="mt-4 p-3.5 bg-yellow-50/50 border border-yellow-200/55 rounded-2xl text-[11px] flex gap-2 text-slate-600 font-display">
              <Info className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <span className="font-bold text-amber-900 block mb-0.5">Methodology Rule Check:</span>
                {calcMethod === 'averaged' ? (
                  <p>
                    <strong>Averaged Papers</strong> takes all designated tests in this category, converts them to uniform percent scores (0–100%), and computes the simple arithmetic mean. Excellent for multiple final papers with equal diagnostic standing.
                  </p>
                ) : (
                  <p>
                    <strong>Continuous Assessments</strong> computes marks using their parent weightages (e.g., test 1 counts as 20%, exam counts as 50%). Sums together total weighted percentage coefficients for accurate grade records.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Classroom stats overview strips */}
          {compiledRecords.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
              
              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Class Average Mark</p>
                <p className="text-xl font-black text-indigo-600 mt-1 font-mono">{stats.avg}%</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Out of total active students</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Passing Rate</p>
                <p className="text-xl font-black text-emerald-600 mt-1 font-mono">{stats.passRate}%</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Passing bar is &gt;= 50%</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Highest Classroom Mark</p>
                <p className="text-xl font-black text-slate-800 mt-1 font-mono">{stats.highest}%</p>
                <p className="text-[10px] font-medium text-emerald-600 font-bold mt-0.5">Academic Distinction grade</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Assessments Compiled</p>
                <p className="text-xl font-black text-slate-800 mt-1 font-mono">{classAssessments.length}</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Mapped papers for calculation</p>
              </div>

            </div>
          )}

          {/* Interactive compilation sheet & PDF printing trigger */}
          <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm overflow-hidden space-y-4">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 font-display">
                  Live Compilation Sheet Preview ({compiledRecords.length} student records)
                </h3>
                <p className="text-[10px] text-slate-450 font-bold mt-0.5">
                  Assigned subject assessments: {classAssessments.map(t => t.name).join(', ') || 'No mapped test files'}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={exportToCSV}
                  disabled={compiledRecords.length === 0}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-xl text-xs font-bold font-display cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50"
                  id="btn-export-csv-rep"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                  Download CSV
                </button>
                <button
                  onClick={exportToPDF}
                  disabled={compiledRecords.length === 0}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold font-display cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50 shadow-2xs"
                  id="btn-export-pdf-rep"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Print PDF Report
                </button>
              </div>
            </div>

            {compiledRecords.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 border border-slate-100 rounded-2xl">
                <Landmark className="w-10 h-10 text-slate-350 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-slate-700 font-display">No Compiled Records Available</h4>
                <p className="text-xs text-slate-400 font-medium">Add students and grading marks to preview compilation ratios.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-[10px] border-b border-slate-100 font-display">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Roll ID</th>
                      <th className="py-2.5 px-3 text-left">Student</th>
                      {classAssessments.map(ass => (
                        <th key={ass.id} className="py-2.5 px-3 text-center">
                          <p className="truncate max-w-28 font-bold">{ass.name}</p>
                          <span className="text-[8px] text-slate-400">/{ass.maxMarks}</span>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-center">Compiled %</th>
                      <th className="py-2.5 px-3 text-center">Cambridge Grade</th>
                      <th className="py-2.5 px-3 text-left min-w-44">Rapport Feedback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/70 font-display">
                    {compiledRecords.map(rec => (
                      <tr key={rec.student.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-slate-500">{rec.student.studentId}</td>
                        <td className="py-3 px-3 font-extrabold text-slate-805">{rec.student.name}</td>
                        
                        {classAssessments.map(ass => {
                          const score = rec.paperScores[ass.id];
                          return (
                            <td key={ass.id} className="py-3 px-3 text-center font-mono font-bold text-slate-700">
                              {score !== undefined ? score : <span className="text-slate-300">-</span>}
                            </td>
                          );
                        })}

                        <td className="py-3 px-3 text-center font-mono font-extrabold text-indigo-700 bg-indigo-50/20">
                          {rec.finalPercentage}%
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block font-black text-xs px-2 py-0.5 rounded-full ${
                            rec.letterGrade === 'A*' || rec.letterGrade === 'A'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                              : rec.letterGrade === 'U'
                              ? 'bg-red-50 text-red-700 border border-red-150'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-150'
                          }`}>
                            {rec.letterGrade}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-[11px] font-semibold">{rec.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </>
      ) : (
        <div className="space-y-6 animate-fade-in" id="all-subjects-cards-container">
          
          {/* Main Select/Search controls + Principal/Counselor feedback settings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left side: Student search & selection list */}
            <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200/70 p-5 shadow-sm space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 font-display">Select Student</h3>
                <p className="text-[11px] text-slate-400 font-semibold">Search by student name or roll number ID</p>
              </div>

              {/* Search input bar */}
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Query name or STU2026..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-indigo-500 transition-all font-display"
                />
              </div>

              {/* Roster list */}
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 font-semibold">
                    No matching students found.
                  </div>
                ) : (
                  filteredStudents.map(student => {
                    const isSelected = (student.studentId || student.id) === currentStudentKey;
                    const studentEnrols = getStudentEnrollments(student);
                    return (
                      <button
                        key={student.id}
                        onClick={() => {
                          setSelectedStudentKey(student.studentId || student.id);
                          setCustomPrincipalComment(`Demonstrated solid overall capability and dedication inside ${studentEnrols.map(e => e.schoolClass.subject).join(', ') || 'assigned courses'}. Great effort.`);
                        }}
                        className={`w-full text-left p-3 rounded-2xl border text-xs transition-all cursor-pointer flex justify-between items-center gap-2 ${
                          isSelected
                            ? 'gradient-indigo text-white shadow-md border-indigo-700'
                            : 'bg-slate-50/65 hover:bg-slate-50 border-slate-150 text-slate-700'
                        }`}
                        style={{ background: isSelected ? 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)' : undefined }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={student.photoUrl || getStudentPic(student.studentId || student.id, student.name)}
                            alt={student.name}
                            referrerPolicy="no-referrer"
                            className={`w-8 h-8 rounded-full object-cover shrink-0 select-none border ${
                              isSelected ? 'border-indigo-400' : 'border-slate-200'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="font-extrabold truncate">{student.name}</p>
                            <p className={`text-[10px] uppercase font-mono truncate ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                              {student.studentId || "No ID"}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                          isSelected ? 'bg-indigo-800/80 text-indigo-100' : 'bg-slate-200/60 text-slate-600'
                        }`}>
                          {studentEnrols.length} Course{studentEnrols.length !== 1 ? 's' : ''}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right side: Settings & Counselor general summary remarks */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/70 p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 font-display">Report Card Configuration</h3>
                  <p className="text-[11px] text-slate-400 font-semibold">Customize period titles, formula logic, and official seal remarks.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Target Period/Term</label>
                    <input
                      type="text"
                      value={termName}
                      onChange={(e) => setTermName(e.target.value)}
                      className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-2.5 px-3 rounded-xl text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Aggregation System</label>
                    <select
                      value={calcMethod}
                      onChange={(e) => setCalcMethod(e.target.value as any)}
                      className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-2.5 px-2.5 rounded-xl text-slate-800 cursor-pointer"
                    >
                      <option value="averaged">Averaged Papers</option>
                      <option value="continuous">Continuous Assessments</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-display">Scope Level</label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value as any)}
                      className="w-full text-xs font-bold bg-slate-50 border border-slate-200 py-2.5 px-2.5 rounded-xl text-slate-800 cursor-pointer"
                    >
                      <option value="All">All Components combined</option>
                      <option value="Monthly">Monthly Progress reports</option>
                      <option value="Termly">End of Term examinations</option>
                    </select>
                  </div>
                </div>

                {/* Multi-Select Subjects Checkboxes */}
                {activeStudent && (
                  <div className="bg-slate-50/50 rounded-2xl border border-slate-200/50 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider font-display">
                          Include Subjects ({studentEnrollments.length - excludedClassIds.filter(id => studentEnrollments.some(e => e.schoolClass.id === id)).length} of {studentEnrollments.length} selected)
                        </label>
                        <p className="text-[10px] text-slate-400 font-semibold">Choose which courses appear on the student report card.</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => includeAllClasses(studentEnrollments.map(e => e.schoolClass.id))}
                          className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 focus:outline-none cursor-pointer"
                        >
                          Select All
                        </button>
                        <span className="text-[10px] text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => excludeAllClasses(studentEnrollments.map(e => e.schoolClass.id))}
                          className="text-[10px] font-black text-slate-500 hover:text-slate-800 focus:outline-none cursor-pointer"
                        >
                          Deselect All
                        </button>
                      </div>
                    </div>

                    {studentEnrollments.length === 0 ? (
                      <p className="text-xs text-slate-400 font-medium italic">Student is not enrolled in any active classes.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-36 overflow-y-auto">
                        {studentEnrollments.map(enrol => {
                          const cid = enrol.schoolClass.id;
                          const isIncluded = !excludedClassIds.includes(cid);
                          return (
                            <label
                              key={cid}
                              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                                isIncluded
                                  ? 'bg-indigo-50/50 border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isIncluded}
                                onChange={() => toggleClassExclusion(cid)}
                                className="w-3.5 h-3.5 rounded text-indigo-600 border-slate-300 focus:ring-indigo-100 transition-all cursor-pointer"
                              />
                              <span className="truncate select-none">
                                {enrol.schoolClass.subject} ({enrol.schoolClass.name})
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 font-sans">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider font-display">
                    Counselor / Principal Overall Comments
                  </label>
                  <textarea
                    rows={3}
                    value={customPrincipalComment}
                    onChange={(e) => setCustomPrincipalComment(e.target.value)}
                    placeholder="Enter comprehensive review evaluation..."
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500 transition-all leading-relaxed"
                  />
                </div>
              </div>

              {/* Instant action triggers */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  onClick={exportMultiSubjectCSV}
                  disabled={!activeStudent || studentSubjectScores.length === 0}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-xl text-xs font-bold font-display cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50"
                  id="btn-multi-export-csv"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                  Export Card CSV
                </button>
                <button
                  onClick={exportMultiSubjectPDF}
                  disabled={!activeStudent || studentSubjectScores.length === 0}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold font-display cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50 shadow-xs hover:shadow-md"
                  id="btn-multi-export-pdf"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Print Multi-Subject PDF Card
                </button>
              </div>

            </div>

          </div>

          {/* Cumulative student standing stats */}
          {activeStudent && studentSubjectScores.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Subjects Enrolled</p>
                <p className="text-xl font-black text-slate-800 mt-1 font-mono">{studentSubjectScores.length}</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Classes mapped to this student</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Subject Marks Mean</p>
                <p className="text-xl font-black text-indigo-600 mt-1 font-mono">{Math.round(cumulativeMeanPct * 10) / 10}%</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Consolidated average percentage</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 font-display">Cumulative GPA</p>
                <p className="text-xl font-black text-emerald-600 mt-1 font-mono">
                  {Math.round(cumulativeGpa * 100) / 100} <span className="text-xs text-slate-400">/ 5.0</span>
                </p>
                <p className="text-[10px] font-medium text-emerald-600 font-bold mt-0.5">Cambridge 5.0 Weightage Index</p>
              </div>

              <div className="bg-white border border-slate-200/70 p-4 rounded-3xl shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-display">Behavioral Standing</p>
                <p className="text-sm font-black text-slate-800 mt-2 font-display">Honorable / Active</p>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5">Positive council verification</p>
              </div>
            </div>
          )}

          {/* Student Report Card Matrix Preview */}
          <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 font-display">
                Academic Transcript Matrix — {activeStudent?.name || "Student"}
              </h3>
              <p className="text-[10px] text-slate-405 font-bold mt-0.5">
                Evaluated based on custom stream performance and course modules logic
              </p>
            </div>

            {!activeStudent || studentSubjectScores.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 border border-slate-100 rounded-2xl">
                <Landmark className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-slate-700 font-display">No Subject Records Found</h4>
                <p className="text-xs text-slate-400 font-medium">This student does not appear inside any active class registers.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-[10px] border-b border-slate-100 font-display">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Subject Code</th>
                      <th className="py-2.5 px-3 text-left">Course Domain</th>
                      <th className="py-2.5 px-3 text-left">Class Group</th>
                      <th className="py-2.5 px-3 text-center">Milestones Done</th>
                      <th className="py-2.5 px-3 text-center">Subject Average</th>
                      <th className="py-2.5 px-3 text-center">Cambridge Grade</th>
                      <th className="py-2.5 px-3 text-left min-w-44">Subject Comment Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/70 font-display">
                    {studentSubjectScores.map(scoreItem => (
                      <tr key={scoreItem.schoolClass.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-slate-450">
                          SUB-{scoreItem.schoolClass.id.toUpperCase()}
                        </td>
                        <td className="py-3 px-3 font-extrabold text-slate-800">
                          {scoreItem.schoolClass.subject}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium">
                          {scoreItem.schoolClass.name}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">
                          {scoreItem.completedCount} of {scoreItem.totalCount} tests
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-extrabold text-indigo-700 bg-indigo-50/10">
                          {scoreItem.finalPercentage}%
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block font-black text-xs px-2.5 py-0.5 rounded-full ${
                            scoreItem.letterGrade === 'A*' || scoreItem.letterGrade === 'A'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                              : scoreItem.letterGrade === 'U'
                              ? 'bg-red-50 text-red-700 border border-red-150'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-150'
                          }`}>
                            {scoreItem.letterGrade}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-[11px] font-semibold">
                          {scoreItem.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Graphic printable preview mockup */}
          {activeStudent && studentSubjectScores.length > 0 && (
            <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-6 shadow-2xs space-y-4 max-w-4xl mx-auto">
              <div className="border-b border-slate-200 pb-4 text-center">
                <span className="text-[10px] font-bold text-indigo-600 tracking-widest uppercase">Print Layout Preview</span>
                <h4 className="text-md font-bold text-slate-800 font-display">ABBEYS HIGH SCHOOL COOPERATIVE REPORT</h4>
                <p className="text-[10.5px] text-slate-400 font-mono">Dignitas • Scientia • Perfectio</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs font-display">
                <div>
                  <p className="text-slate-400">Student Name: <strong className="text-slate-700">{activeStudent.name}</strong></p>
                  <p className="text-slate-400">Roll Identifier: <strong className="text-slate-700 font-mono">{activeStudent.studentId || activeStudent.id}</strong></p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Session/Term: <strong className="text-slate-700">{termName}</strong></p>
                  <p className="text-slate-400">Total GPA Standing: <strong className="text-emerald-600">{Math.round(cumulativeGpa * 100) / 100} / 5.0</strong></p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <div className="grid grid-cols-4 bg-slate-100 text-[10px] font-bold py-2 px-3 text-slate-500 font-display uppercase">
                  <div>Subject</div>
                  <div className="text-center">Tests Mapped</div>
                  <div className="text-center">Subject Average</div>
                  <div className="text-center">Cambridge Grade</div>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {studentSubjectScores.map(scoreItem => (
                    <div key={scoreItem.schoolClass.id} className="grid grid-cols-4 py-2 px-3 text-slate-700 font-display items-center">
                      <div className="font-bold">{scoreItem.schoolClass.subject}</div>
                      <div className="text-center text-slate-450">{scoreItem.completedCount} / {scoreItem.totalCount} docs</div>
                      <div className="text-center font-mono font-bold text-indigo-700">{scoreItem.finalPercentage}%</div>
                      <div className="text-center font-black text-indigo-900">{scoreItem.letterGrade}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200/50 p-3.5 rounded-xl text-[11px] text-slate-500 italic leading-relaxed">
                <strong className="text-slate-705 block not-italic text-[10.5px] mb-1 font-display font-black">Counselor Verdict Notes:</strong>
                "{customPrincipalComment}"
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
