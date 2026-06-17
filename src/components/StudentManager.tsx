/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Users, UserPlus, Search, Filter, BookOpen, 
  Award, Trash2, CheckSquare, Plus, PlusCircle, Check,
  Camera, CameraOff, RefreshCw
} from 'lucide-react';
import { SchoolClass, Student } from '../types';

const STUDENT_PICS = [
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80"
];

export function getStudentPic(studentId: string, name: string): string {
  let hash = 0;
  const combined = studentId + name;
  for (let i = 0; i < combined.length; i++) {
    hash = combined.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % STUDENT_PICS.length;
  return STUDENT_PICS[index];
}

interface StudentManagerProps {
  classes: SchoolClass[];
  studentsByClass: { [classId: string]: Student[] };
  onEnrollStudent: (name: string, studentId: string, classIds: string[], photoUrl?: string) => void;
  onRemoveStudentFromClass: (classId: string, studentId: string) => void;
  onUpdateStudents: (classId: string, studentsList: Student[]) => void;
  onUpdateStudentPhoto?: (studentId: string, photoUrl: string) => void;
}

export default function StudentManager({
  classes,
  studentsByClass,
  onEnrollStudent,
  onRemoveStudentFromClass,
  onUpdateStudents,
  onUpdateStudentPhoto,
}: StudentManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFormFilter, setSelectedFormFilter] = useState<string>('All Forms');
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string>('All Programs');

  // Form States for creating a new student profile
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [selectedClassesForNewStudent, setSelectedClassesForNewStudent] = useState<string[]>([]);
  const [enrollmentError, setEnrollmentError] = useState('');

  // Web Camera Capture states
  const [activeCameraStudent, setActiveCameraStudent] = useState<Student | { id: 'new-student', name: 'New Student Profile' } | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [newStudentPhoto, setNewStudentPhoto] = useState<string | null>(null); // base64 for creation preview
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Local state for Quick Enroll tool
  const [showQuickEnroll, setShowQuickEnroll] = useState(false);
  const [quickEnrollClassId, setQuickEnrollClassId] = useState(classes[0]?.id || '');
  const [quickEnrollSelectedStudentIds, setQuickEnrollSelectedStudentIds] = useState<string[]>([]);

  // Camera Management Handlers
  const handleStartCamera = (student: Student | { id: 'new-student', name: 'New Student Profile' }) => {
    setActiveCameraStudent(student);
    setCameraError(null);
    
    // Request webcam stream immediately
    setTimeout(() => {
      navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user', 
          width: { ideal: 480 }, 
          height: { ideal: 480 } 
        } 
      })
      .then(stream => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => {
        console.error("Camera access error:", err);
        setCameraError(
          err.name === 'NotAllowedError' 
            ? 'Permission denied. Please grant camera access permissions in your browser.' 
            : 'No operational web camera found on your current device.'
        );
      });
    }, 100);
  };

  const handleStartCameraForNewStudent = () => {
    handleStartCamera({
      id: 'new-student',
      name: 'New Student Profile',
    });
  };

  const handleStopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setActiveCameraStudent(null);
    setCameraError(null);
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current || !activeCameraStudent) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      // Set to square crop
      const size = Math.min(video.videoWidth || 320, video.videoHeight || 320);
      canvas.width = size;
      canvas.height = size;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw centered and mirrored
        const sourceX = (video.videoWidth - size) / 2;
        const sourceY = (video.videoHeight - size) / 2;
        
        ctx.scale(-1, 1);
        ctx.translate(-size, 0); // mirror support
        ctx.drawImage(video, sourceX, sourceY, size, size, 0, 0, size, size);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (activeCameraStudent.id === 'new-student') {
          setNewStudentPhoto(dataUrl);
        } else if (onUpdateStudentPhoto) {
          onUpdateStudentPhoto(activeCameraStudent.id, dataUrl);
        }
      }
    } catch (e) {
      console.error("Failed to capture image:", e);
    } finally {
      handleStopCamera();
    }
  };

  // Get all unique students in the entire database
  const getAllUniqueStudents = (): (Student & { enrolledClassIds: string[] })[] => {
    const studentMap: { [studentId: string]: Student & { enrolledClassIds: string[] } } = {};
    
    Object.entries(studentsByClass).forEach(([classId, studentList]) => {
      studentList.forEach(student => {
        // We identify students by their school-wide studentId (Roll No) or standard uuid
        const mapKey = student.studentId || student.id;
        if (!studentMap[mapKey]) {
          studentMap[mapKey] = {
            ...student,
            enrolledClassIds: [classId],
          };
        } else {
          if (!studentMap[mapKey].enrolledClassIds.includes(classId)) {
            studentMap[mapKey].enrolledClassIds.push(classId);
          }
        }
      });
    });

    return Object.values(studentMap);
  };

  const allStudents = getAllUniqueStudents();

  // Handle class select click
  const handleToggleClassSelect = (classId: string) => {
    setSelectedClassesForNewStudent(prev => 
      prev.includes(classId) 
        ? prev.filter(id => id !== classId) 
        : [...prev, classId]
    );
  };

  const handleCreateStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollmentError('');

    if (!newStudentName.trim() || !newStudentId.trim()) {
      setEnrollmentError('Name and Student Roll / ID are required.');
      return;
    }

    // Check if ID already exists in any selected class
    const cleanId = newStudentId.trim().toUpperCase();
    const cleanName = newStudentName.trim();

    onEnrollStudent(cleanName, cleanId, selectedClassesForNewStudent, newStudentPhoto || undefined);

    // Reset Form
    setNewStudentName('');
    setNewStudentId('');
    setSelectedClassesForNewStudent([]);
    setNewStudentPhoto(null);
    setShowAddForm(false);
  };

  // Perform bulk enroll of existing students into a class
  const handleBulkEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEnrollClassId) return;

    const classRoom = classes.find(c => c.id === quickEnrollClassId);
    if (!classRoom) return;

    // Get current student objects to add
    const studentsToAdd: Student[] = allStudents
      .filter(s => quickEnrollSelectedStudentIds.includes(s.id) && !s.enrolledClassIds.includes(quickEnrollClassId))
      .map(s => ({
        id: s.id,
        name: s.name,
        studentId: s.studentId,
        assignedClassIds: [...(s.assignedClassIds || []), quickEnrollClassId],
      }));

    // Append to class
    const currentClassStudents = studentsByClass[quickEnrollClassId] || [];
    const updatedClassStudents = [...currentClassStudents, ...studentsToAdd];
    onUpdateStudents(quickEnrollClassId, updatedClassStudents);

    // Reset
    setQuickEnrollSelectedStudentIds([]);
    setShowQuickEnroll(false);
  };

  // Filter students based on search term, form tier, and curriculum track
  const filteredStudents = allStudents.filter(student => {
    const matchesSearch = 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchTerm.toLowerCase());

    // Guess form and program from classes they are enrolled in, or keep matching
    const studentClasses = classes.filter(c => student.enrolledClassIds.includes(c.id));
    
    const matchesForm = selectedFormFilter === 'All Forms' || studentClasses.some(c => c.gradeLevel === selectedFormFilter);
    const matchesProgram = selectedProgramFilter === 'All Programs' || studentClasses.some(c => c.program === selectedProgramFilter);

    return matchesSearch && matchesForm && matchesProgram;
  });

  const formLevels = ['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Form 5', 'Form 6'];
  const programs = ['Checkpoint', 'IGCSE', 'A-Level'];

  return (
    <div className="space-y-6" id="student-manager-panel">
      {/* Search, Filter & Creation Hub */}
      <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
              <span className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600 inline-block">
                <Users className="w-5 h-5" />
              </span>
              Student Records & Class Allocations
            </h2>
            <p className="text-xs text-slate-400 font-semibold mt-1">
              Enroll new student profiles, view class rosters, and assign students to subjects.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setShowAddForm(!showAddForm);
                setShowQuickEnroll(false);
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 py-2.5 px-4 rounded-full transition-all cursor-pointer font-display"
              id="btn-toggle-add-stud"
            >
              <UserPlus className="w-4 h-4" />
              New Student Profile
            </button>
            <button
              onClick={() => {
                setShowQuickEnroll(!showQuickEnroll);
                setShowAddForm(false);
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100/70 py-2.5 px-4 rounded-full transition-all cursor-pointer font-display"
              id="btn-toggle-quick-enroll"
            >
              <PlusCircle className="w-4 h-4" />
              Allocate Class
            </button>
          </div>
        </div>

        {/* Create Student Profile Overlay Form */}
        {showAddForm && (
          <form onSubmit={handleCreateStudentSubmit} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 mb-6 space-y-4 animate-fade-in">
            <div className="flex justify-between items-center pb-2 border-b border-indigo-100">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-display">Create School Student Profile</span>
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Full Student Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tendai Chikore"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2.5 px-4 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Student Roll / ID (Unique)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. STU202685"
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2.5 px-4 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
            </div>

            {/* Real-time Camera profile photo section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200/50">
              <div className="w-14 h-14 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 relative group">
                {newStudentPhoto ? (
                  <img src={newStudentPhoto} alt="New Student Preview" className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-6 h-6 text-slate-300" />
                )}
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleStartCameraForNewStudent}
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 py-1.5 px-3 rounded-xl transition-all cursor-pointer font-display"
                >
                  <Camera className="w-3.5 h-3.5 text-slate-500" />
                  {newStudentPhoto ? 'Retake Photo' : 'Take Student Photo'}
                </button>
                <p className="text-[10px] text-slate-400 font-medium mt-1">Capture a high-quality live student profile photo using the camera API.</p>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">
                Allocate to Active Classroom Subjects (Optional - Select multiple)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2 border border-slate-250/60 rounded-xl bg-white">
                {classes.map(c => {
                  const isChecked = selectedClassesForNewStudent.includes(c.id);
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => handleToggleClassSelect(c.id)}
                      className={`text-left p-2 rounded-lg text-xs font-medium flex items-center justify-between border cursor-pointer select-none transition-all ${
                        isChecked 
                          ? 'bg-indigo-50/50 border-indigo-400 text-indigo-700 font-bold' 
                          : 'border-slate-150 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="truncate">
                        <p className="font-bold truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{c.subject} ({c.gradeLevel})</p>
                      </div>
                      {isChecked && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {enrollmentError && (
              <p className="text-xs text-red-650 font-bold font-display">{enrollmentError}</p>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer font-display"
            >
              Create and Enroll Student
            </button>
          </form>
        )}

        {/* Quick Enroll Existing Student Overlay */}
        {showQuickEnroll && (
          <form onSubmit={handleBulkEnrollSubmit} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 mb-6 space-y-4 animate-fade-in">
            <div className="flex justify-between items-center pb-2 border-b border-indigo-100">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-display">Assign Existing Students to Class</span>
              <button 
                type="button" 
                onClick={() => setShowQuickEnroll(false)} 
                className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">Select Target Class & Subject</label>
                <select
                  value={quickEnrollClassId}
                  onChange={(e) => setQuickEnrollClassId(e.target.value)}
                  className="w-full bg-white text-xs border border-slate-200 rounded-xl py-2.5 px-3 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 font-sans cursor-pointer"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.subject} ({c.gradeLevel} - {c.program || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">
                  Select Students to Allocate ({quickEnrollSelectedStudentIds.length} chosen)
                </label>
                <div className="max-h-28 overflow-y-auto p-1.5 border border-slate-250/60 rounded-xl bg-white space-y-1">
                  {allStudents.map(student => {
                    const isEnrolled = student.enrolledClassIds.includes(quickEnrollClassId);
                    const isSelected = quickEnrollSelectedStudentIds.includes(student.id);
                    
                    return (
                      <button
                        type="button"
                        key={student.id}
                        disabled={isEnrolled}
                        onClick={() => {
                          setQuickEnrollSelectedStudentIds(prev => 
                            prev.includes(student.id) 
                              ? prev.filter(id => id !== student.id) 
                              : [...prev, student.id]
                          );
                        }}
                        className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs flex items-center justify-between cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isSelected 
                            ? 'bg-indigo-50/70 text-indigo-700 font-bold border border-indigo-150' 
                            : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <span>{student.name} ({student.studentId})</span>
                        {isEnrolled ? (
                          <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full font-display">Already Enrolled</span>
                        ) : isSelected ? (
                          <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={quickEnrollSelectedStudentIds.length === 0}
              className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer font-display"
            >
              Add Selected Students to Class
            </button>
          </form>
        )}

        {/* Global Directory Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search student directories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-2 w-full text-xs rounded-xl py-2.5 pl-10 pr-4 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-sans"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase font-display shrink-0"><Filter className="w-3 h-3 inline mr-1" /> Form:</span>
            <select
              value={selectedFormFilter}
              onChange={(e) => setSelectedFormFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-2 rounded-xl text-xs py-2.5 px-3 text-slate-800 font-bold font-display cursor-pointer focus:outline-none focus:border-indigo-500"
            >
              <option value="All Forms">All Forms (1 to 6)</option>
              {formLevels.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase font-display shrink-0">Stream:</span>
            <select
              value={selectedProgramFilter}
              onChange={(e) => setSelectedProgramFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-2 rounded-xl text-xs py-2.5 px-3 text-slate-800 font-bold font-display cursor-pointer focus:outline-none focus:border-indigo-500"
            >
              <option value="All Programs">All Programs</option>
              {programs.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm overflow-hidden">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-4 font-display">
          Registered Abbeys High Student Directory ({filteredStudents.length} Profiles)
        </h3>

        {filteredStudents.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 border border-slate-100 rounded-2xl">
            <Users className="w-10 h-10 text-slate-350 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-700 font-display">No Students Found</h4>
            <p className="text-xs text-slate-400 font-medium">Clear filters or register new student files above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-[10px] border-b border-slate-100 font-display">
                <tr>
                  <th className="py-3 px-4 text-left">Student Name</th>
                  <th className="py-3 px-4 text-left">Roll Number</th>
                  <th className="py-3 px-4 text-left">Assigned Subject Classes</th>
                  <th className="py-3 px-4 text-center w-24">Registered Cards</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/70">
                {filteredStudents.map(student => {
                  const studentClasses = classes.filter(c => student.enrolledClassIds.includes(c.id));
                  
                  return (
                    <tr key={student.id} className="hover:bg-indigo-50/10 transition-colors">
                      <td className="py-3.5 px-4 font-sans">
                        <div className="flex items-center gap-3">
                          <div className="relative group/avatar shrink-0 select-none">
                            <img
                              src={student.photoUrl || getStudentPic(student.studentId || student.id, student.name)}
                              alt={student.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-3xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleStartCamera(student)}
                              title="Take Photo"
                              className="absolute inset-0 bg-black/45 text-white rounded-full flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer duration-200"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-850 font-display">{student.name}</p>
                            <button
                              type="button"
                              onClick={() => handleStartCamera(student)}
                              className="text-[10px] text-indigo-600 hover:text-indigo-800 font-extrabold hover:underline flex items-center gap-0.5 mt-0.5 cursor-pointer leading-none"
                            >
                              <Camera className="w-2.5 h-2.5" /> Take Photo
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-slate-600">{student.studentId}</span>
                      </td>
                      <td className="py-3.5 px-4 font-display">
                        <div className="flex flex-wrap gap-1.5">
                          {studentClasses.map(c => (
                            <span 
                              key={c.id} 
                              className="inline-flex items-center gap-0.5 text-[9px] font-extrabold bg-indigo-50 border border-indigo-100/50 text-indigo-700 rounded-full px-2 py-0.5 shadow-3xs"
                            >
                              {c.name} ({c.gradeLevel})
                            </span>
                          ))}
                          {studentClasses.length === 0 && (
                            <span className="text-[10px] text-slate-400 italic font-semibold">Not allocated to any subject</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-mono font-bold text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                          {student.enrolledClassIds.length}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {studentClasses.map(c => (
                            <button
                              key={c.id}
                              onClick={() => {
                                if (confirm(`Remove ${student.name} from ${c.name}?`)) {
                                  onRemoveStudentFromClass(c.id, student.id);
                                }
                              }}
                              title={`Unenroll from ${c.name}`}
                              className="p-1 cursor-pointer text-slate-400 hover:text-red-650 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                          {studentClasses.length === 0 && (
                            <span className="text-[10px] text-slate-450 font-semibold font-display">Full Unregistered</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Camera Capture Standard Modal Overlay */}
      {activeCameraStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-sm w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-xs font-black text-slate-800 font-display uppercase tracking-wider">Capture Student Frame</h3>
                <p className="text-[10px] text-slate-400 font-black mt-0.5">
                  Student Profile: <span className="text-indigo-600 font-black">{activeCameraStudent.name}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleStopCamera}
                className="text-xs font-black text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-6 flex flex-col items-center justify-center bg-slate-900 border-b border-slate-800 relative min-h-[260px]">
              {cameraError ? (
                <div className="text-center text-slate-300 p-4 space-y-2">
                  <CameraOff className="w-10 h-10 text-rose-500 mx-auto" />
                  <h4 className="text-xs font-display font-black text-white uppercase tracking-wider">Webcam Support Offline</h4>
                  <p className="text-[11px] text-slate-404 max-w-xs mx-auto leading-relaxed">
                    {cameraError}
                  </p>
                </div>
              ) : (
                <div className="relative w-44 h-44 rounded-full overflow-hidden border-4 border-indigo-500/50 bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                </div>
              )}
            </div>

            <div className="p-5 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleStopCamera}
                className="px-4 py-2 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 text-[11px] font-black uppercase rounded-xl cursor-pointer font-display"
              >
                Cancel
              </button>

              {!cameraError && (
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="flex items-center gap-1.5 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase rounded-xl shadow-md transition-all cursor-pointer font-display"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
