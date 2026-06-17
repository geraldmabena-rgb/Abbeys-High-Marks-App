/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { UploadCloud, Check, AlertTriangle, FileSpreadsheet, Download, Info } from 'lucide-react';
import { Student, Assessment, GradeRecord, CSVRow } from '../types';

interface CsvUploaderProps {
  students: Student[];
  assessment: Assessment;
  onImportGrades: (importedStudents: { name: string; studentId: string }[], grades: GradeRecord[]) => void;
}

export default function CsvUploader({ students, assessment, onImportGrades }: CsvUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [csvData, setCsvData] = useState<{ headers: string[]; rows: CSVRow[] } | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  
  // Mapping selections
  const [idCol, setIdCol] = useState<string>('');
  const [nameCol, setNameCol] = useState<string>('');
  const [scoreCol, setScoreCol] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetUploader = () => {
    setCsvData(null);
    setFileName('');
    setErrorMsg('');
    setIdCol('');
    setNameCol('');
    setScoreCol('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Minimalist, robust CSV parser supporting quotes
  const parseCSV = (text: string) => {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 0) {
      throw new Error('The CSV file is empty');
    }

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim().replace(/^["']|["']$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim().replace(/^["']|["']$/g, ''));
      return result;
    };

    const headers = parseLine(lines[0]);
    if (headers.length < 2) {
      throw new Error('CSV must have at least 2 columns (e.g. Student ID/Name and Mark)');
    }

    const rows: CSVRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseLine(lines[i]);
      const row: CSVRow = {};
      headers.forEach((header, index) => {
        row[header] = values[index] !== undefined ? values[index] : '';
      });
      rows.push(row);
    }

    return { headers, rows };
  };

  const handleFileProcess = (file: File) => {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      setErrorMsg('Please select a valid CSV or plain text file (.csv, .txt)');
      return;
    }

    setFileName(file.name);
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = parseCSV(text);
        setCsvData(parsed);

        // Autofill simple heuristics
        const lowerHeaders = parsed.headers.map(h => h.toLowerCase());
        
        const idIndex = lowerHeaders.findIndex(h => h.includes('id') || h.includes('roll') || h.includes('number') || h.includes('code'));
        const nameIndex = lowerHeaders.findIndex(h => h.includes('name') || h.includes('student') || h.includes('full'));
        const scoreIndex = lowerHeaders.findIndex(h => h.includes('mark') || h.includes('score') || h.includes('grade') || h.includes('result') || h.includes(assessment.name.toLowerCase()));

        if (idIndex !== -1) setIdCol(parsed.headers[idIndex]);
        if (nameIndex !== -1) setNameCol(parsed.headers[nameIndex]);
        if (scoreIndex !== -1) {
          setScoreCol(parsed.headers[scoreIndex]);
        } else {
          // If no obvious score match, find first numeric looking or unmapped column
          const remaining = parsed.headers.filter((_, idx) => idx !== idIndex && idx !== nameIndex);
          if (remaining.length > 0) setScoreCol(remaining[0]);
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to parse CSV file');
        resetUploader();
      }
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  // Generate mapping preview analytics
  const previewMapped = () => {
    if (!csvData || !scoreCol) return [];
    
    return csvData.rows.map((row, idx) => {
      const csvId = idCol ? row[idCol]?.trim() : '';
      const csvName = nameCol ? row[nameCol]?.trim() : '';
      const csvRawScore = row[scoreCol]?.trim() || '0';
      const parsedScore = parseFloat(csvRawScore);
      
      // Match existing student
      let matchedStudent = students.find(s => 
        (csvId && s.studentId.toLowerCase() === csvId.toLowerCase()) ||
        (csvName && s.name.toLowerCase() === csvName.toLowerCase())
      );

      const isValidScore = !isNaN(parsedScore) && parsedScore >= 0 && parsedScore <= assessment.maxMarks;
      const scoreWarn = isNaN(parsedScore) 
        ? 'Invalid numerical score' 
        : (parsedScore > assessment.maxMarks ? `Exceeds max marks (${assessment.maxMarks})` : parsedScore < 0 ? 'Negative score' : null);

      return {
        originalRowIndex: idx + 2, // 1-based, accounts for header
        csvId,
        csvName,
        rawScore: csvRawScore,
        parsedScore: isNaN(parsedScore) ? 0 : parsedScore,
        matchedStudent,
        isValidScore,
        scoreWarn,
        isNewStudent: !matchedStudent && !!csvName,
      };
    });
  };

  const mappedPreview = previewMapped();
  const validCount = mappedPreview.filter(p => p.isValidScore).length;
  const invalidCount = mappedPreview.length - validCount;
  const newStudentCount = mappedPreview.filter(p => p.isNewStudent).length;

  const handleApplyImport = () => {
    if (!csvData) return;

    const importedStudentsList: { name: string; studentId: string }[] = [];
    const gradeRecordsList: GradeRecord[] = [];

    mappedPreview.forEach(item => {
      let finalStudentId = '';
      if (item.matchedStudent) {
        finalStudentId = item.matchedStudent.id;
      } else if (item.isNewStudent) {
        // Create student info
        const generatedId = `stud-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const rollNum = item.csvId || `STU${Math.floor(100000 + Math.random() * 900000)}`;
        importedStudentsList.push({
          name: item.csvName,
          studentId: rollNum,
        });
        // We resolve actual student mapping downstream or let the parent do it.
        // Let's pass the actual new models to make it fully self-contained.
      } else {
        return; // Skip records with no student and no name
      }

      if (item.isValidScore) {
        gradeRecordsList.push({
          studentId: item.matchedStudent ? item.matchedStudent.id : item.csvName, // Handled in parent state combiner
          assessmentId: assessment.id,
          score: item.parsedScore,
        });
      }
    });

    // We pack them up
    // To make matching flawless, let's pass down a structural package:
    // we want a list of new students (with simulated local temporary IDs) and corresponding marks mapped securely.
    const resolvedNewStudents: Student[] = [];
    const resolvedGrades: GradeRecord[] = [];

    mappedPreview.forEach(item => {
      if (!item.isValidScore) return;

      if (item.matchedStudent) {
        resolvedGrades.push({
          studentId: item.matchedStudent.id,
          assessmentId: assessment.id,
          score: item.parsedScore,
        });
      } else if (item.isNewStudent) {
        const uniqueId = `stud-new-${Math.floor(Math.random() * 1000000)}`;
        const studentObj = {
          id: uniqueId,
          name: item.csvName,
          studentId: item.csvId || `STU${Math.floor(100000 + Math.random() * 900000)}`,
        };
        resolvedNewStudents.push(studentObj);
        resolvedGrades.push({
          studentId: uniqueId,
          assessmentId: assessment.id,
          score: item.parsedScore,
        });
      }
    });

    onImportGrades(resolvedNewStudents, resolvedGrades);
    resetUploader();
  };

  // Download a highly helpful standard template
  const downloadTemplate = () => {
    let csvContent = 'Student ID,Student Name,Mark\n';
    if (students.length > 0) {
      students.forEach(s => {
        csvContent += `"${s.studentId}","${s.name}",\n`;
      });
    } else {
      csvContent += '"STU001","John Doe",\n"STU002","Alice Cooper",\n';
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${assessment.name.replace(/\s+/g, '_')}_grades_template.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md/40 transition-all duration-300 p-6 md:p-8" id="marks-uploader-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
            <span className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600 inline-block">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            Upload Marks via CSV / Excel
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">
            Load grade lists in bulk directly from school spreadsheets or customized templates.
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100/70 py-2 px-4 rounded-full transition-all cursor-pointer font-display shrink-0"
          id="btn-download-template"
        >
          <Download className="w-3.5 h-3.5" />
          Download Template
        </button>
      </div>

      {!csvData ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all duration-300 ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/50'
              : 'border-slate-200 bg-slate-50 hover:bg-slate-50/80 hover:border-indigo-300'
          }`}
          id="csv-drag-drop-area"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileInput}
            accept=".csv,.txt"
            className="hidden"
          />
          <div className="flex flex-col items-center">
            <div className="p-4 bg-white shadow-xs rounded-2xl text-indigo-500 border border-slate-100 mb-4 transition-transform duration-300 hover:scale-105">
              <UploadCloud className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-slate-700 font-display">
              Drag & drop CSV file, or <span className="text-indigo-600 border-b border-indigo-400">browse computer</span>
            </p>
            <p className="text-xs font-semibold text-slate-400 mt-1 pb-1">
              Supports CSV with commas (UTF-8 encoding recommended)
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6" id="csv-mapping-area">
          <div className="flex items-center justify-between bg-slate-50 rounded-2xl py-3 px-5 border border-slate-200/60 font-mono">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-700">{fileName}</span>
            </div>
            <button
              onClick={resetUploader}
              className="text-xs text-red-650 hover:underline font-bold cursor-pointer font-display"
              id="btn-reset-uploader"
            >
              Change File
            </button>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3.5 flex items-center gap-1.5 font-display">
              <Info className="w-4 h-4 text-slate-400" />
              Map CSV Columns to Gradebook Fields
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="mapping-dropdowns">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Student Name Column</label>
                <select
                  value={nameCol}
                  onChange={(e) => setNameCol(e.target.value)}
                  className="w-full text-xs font-bold bg-white rounded-xl border border-slate-200 py-2.5 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all cursor-pointer font-sans"
                >
                  <option value="">-- Ignored / Not in File --</option>
                  {csvData.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Student Roll / ID Column</label>
                <select
                  value={idCol}
                  onChange={(e) => setIdCol(e.target.value)}
                  className="w-full text-xs font-bold bg-white rounded-xl border border-slate-200 py-2.5 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all cursor-pointer font-sans"
                >
                  <option value="">-- Ignored / Not in File --</option>
                  {csvData.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Score Column (Max: {assessment.maxMarks} pts)</label>
                <select
                  value={scoreCol}
                  onChange={(e) => setScoreCol(e.target.value)}
                  className="w-full text-xs font-bold bg-white rounded-xl border border-slate-200 py-2.5 px-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 transition-all cursor-pointer font-sans"
                >
                  <option value="">-- Select Score Column --</option>
                  {csvData.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {scoreCol && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-display">
                  Import Preview ({mappedPreview.length} records parsed)
                </h3>
                <div className="flex flex-wrap gap-2 animate-fade-in font-display">
                  <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {validCount} Ready
                  </span>
                  {newStudentCount > 0 && (
                    <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full">
                      +{newStudentCount} New Students
                    </span>
                  )}
                  {invalidCount > 0 && (
                    <span className="text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      {invalidCount} Invalid Skipped
                    </span>
                  )}
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto border border-slate-200/60 rounded-2xl text-xs shadow-2xs" id="csv-preview-table-container">
                <table className="w-full border-collapse">
                  <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-[10px] border-b border-slate-100 sticky top-0 font-display z-10">
                    <tr>
                      <th className="py-2.5 px-3 text-left w-12 text-center col-row font-mono">Row</th>
                      <th className="py-2.5 px-3 text-left">Matched Student / CSV Record</th>
                      <th className="py-2.5 px-3 text-left">Parsed Roll / ID</th>
                      <th className="py-2.5 px-3 text-center w-24">Uploaded Score</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150/50">
                    {mappedPreview.map((item, idx) => (
                      <tr key={idx} className={item.isValidScore ? 'hover:bg-indigo-50/15 transition-colors' : 'bg-red-50/20 hover:bg-red-50/30 transition-colors'}>
                        <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px] font-bold text-center">{item.originalRowIndex}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">
                            {item.matchedStudent ? item.matchedStudent.name : item.csvName || <span className="italic text-slate-400 font-medium">Anonymous Record</span>}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 font-bold">
                          {item.matchedStudent ? item.matchedStudent.studentId : item.csvId || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="font-mono font-bold text-slate-800">
                            {item.rawScore || '-'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {item.isValidScore ? (
                            <div className="inline-flex items-center gap-1 text-emerald-600 font-bold text-[11px] font-display">
                              <Check className="w-3.5 h-3.5" />
                              {item.isNewStudent ? 'Ready (+New)' : 'Ready'}
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-amber-600 font-bold text-[11px] font-display">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {item.scoreWarn || 'Verification Error'}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-150/60 font-display">
                <button
                  onClick={resetUploader}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                  id="btn-cancel-apply"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApplyImport}
                  disabled={validCount === 0}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:pointer-events-none text-white rounded-xl text-xs font-bold shadow-2xs hover:shadow-sm transition-all cursor-pointer"
                  id="btn-apply-import"
                >
                  Confirm & Import {validCount} Marks
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 p-4 bg-red-50 text-red-750 border border-red-200 rounded-2xl text-xs flex items-start gap-2.5 animate-fade-in font-display" id="csv-error-banner">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <div className="font-bold">{errorMsg}</div>
        </div>
      )}
    </div>
  );
}
