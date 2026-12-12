import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  getPortalData,
  savePortalData,
  syncBillToPortalFeeRecords,
  syncStudentsToFeeRecords,
  getStaffDailyAttendance,
  getStaffLeaveOnDate,
  toggleStaffLeaveOnDate
} from '../../services/portalData';
import { api } from '../../services/api';
import ChatBox from './ChatBox';
import InteractiveServicePlayerModal from './InteractiveServicePlayerModal';
import { downloadStudyMaterialPDF } from '../../services/pdfDownloadUtil';

export default function AcademicRolesView({ role, user, activeTab, setActiveTab }) {
  const [data, setData] = useState(getPortalData());
  const [activePlayService, setActivePlayService] = useState(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [teacherSelectedClass, setTeacherSelectedClass] = useState(user?.class || 'Grade 10-A');
  const [teacherAttendanceDate, setTeacherAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);

  
  const [feeClassFilter, setFeeClassFilter] = useState('All');
  const [feeSearch, setFeeSearch] = useState('');
  const [feeReminderModal, setFeeReminderModal] = useState(null);
  const [feeRecords, setFeeRecords] = useState(() => {
    const cur = getPortalData() || {};
    return (cur.feeRecords && cur.feeRecords.length > 0) ? cur.feeRecords : [
      { id: 'FEE-101', roll: 'S101', name: 'Aishwarya Kumar', class: 'Grade 10-A', parent: 'Ramesh Kumar', phone: '+91 98456 12301', totalFee: '₹28,000', paid: '₹28,000', due: '₹0', status: 'PAID' },
      { id: 'FEE-102', roll: 'S102', name: 'Kavitha Selvam', class: 'Grade 10-A', parent: 'Selvam Murugan', phone: '+91 98456 12302', totalFee: '₹28,000', paid: '₹18,000', due: '₹10,000', status: 'PARTIAL' },
      { id: 'FEE-103', roll: 'S103', name: 'Sandhya Ramesh', class: 'Grade 10-A', parent: 'Ramesh Krishnan', phone: '+91 98456 12303', totalFee: '₹28,000', paid: '₹0', due: '₹28,000', status: 'OVERDUE' },
      { id: 'FEE-104', roll: 'S104', name: 'Deepa Venkatesh', class: 'Grade 10-A', parent: 'Venkatesh S.', phone: '+91 98456 12304', totalFee: '₹28,000', paid: '₹28,000', due: '₹0', status: 'PAID' },
      { id: 'FEE-105', roll: 'S105', name: 'Meena Natarajan', class: 'Grade 10-A', parent: 'Natarajan M.', phone: '+91 98456 12305', totalFee: '₹28,000', paid: '₹14,000', due: '₹14,000', status: 'PARTIAL' },
      { id: 'FEE-106', roll: 'S106', name: 'Pooja Sundaram', class: 'Grade 10-B', parent: 'Sundaram P.', phone: '+91 98456 12306', totalFee: '₹28,000', paid: '₹28,000', due: '₹0', status: 'PAID' },
      { id: 'FEE-107', roll: 'S107', name: 'Swathi Rajesh', class: 'Grade 10-B', parent: 'Rajesh K.', phone: '+91 98456 12307', totalFee: '₹28,000', paid: '₹20,000', due: '₹8,000', status: 'PARTIAL' },
      { id: 'FEE-108', roll: 'S108', name: 'Bhavani Chandran', class: 'Grade 9-A', parent: 'Chandran M.', phone: '+91 98456 12308', totalFee: '₹26,000', paid: '₹26,000', due: '₹0', status: 'PAID' },
    ];
  });

  
  const [marksStudent, setMarksStudent] = useState(null);
  const [marksInputs, setMarksInputs] = useState({});
  const [selectedStudentDetail, setSelectedStudentDetail] = useState(null);
  const [isHomeworkOpen, setIsHomeworkOpen] = useState(false);
  const [homeworkForm, setHomeworkForm] = useState({
    title: '',
    grade: 'Grade 10-A',
    givenDate: new Date().toISOString().split('T')[0],
    due: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    instructions: '',
    attachmentName: '',
  });

  
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    title: '',
    grade: 'Grade 10-A',
    subject: 'Mathematics',
    description: '',
    fileName: '',
    fileSize: '2.5 MB',
    fileType: 'PDF'
  });
  const studyMaterialFileInputRef = useRef(null);
  const [studentMaterialSubjectFilter, setStudentMaterialSubjectFilter] = useState('All');
  const [studentMaterialSearchQuery, setStudentMaterialSearchQuery] = useState('');
  
  // Student homework submission & teacher review state
  const [submissionForm, setSubmissionForm] = useState({
    assignmentId: '',
    fileName: '',
    fileSize: '1.2 MB',
    fileType: 'PDF',
    notes: ''
  });
  const [homeworkFilterStatus, setHomeworkFilterStatus] = useState('All'); // 'All' | 'Pending' | 'Submitted'
  const [teacherHomeworkTab, setTeacherHomeworkTab] = useState('published'); // 'published' | 'submissions'
  const [reviewSubmissionModal, setReviewSubmissionModal] = useState(null);
  const [reviewGradeInput, setReviewGradeInput] = useState('Grade A+ (95%)');
  const [reviewRemarksInput, setReviewRemarksInput] = useState('Well researched and thoroughly explained.');
  const submissionFileInputRef = useRef(null);

  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    target: 'All',
    category: 'General',
    content: ''
  });

  
  const [rollCall, setRollCall] = useState({
    S101: 'present',
    S102: 'present',
    S103: 'present',
    S104: 'present',
    S105: 'present'
  });

  
  const [feedback, setFeedback] = useState(null);

  
  const [staffLeaves, setStaffLeaves] = useState(() => {
    const cur = getPortalData();
    return cur.staffLeaves || [
      { id: 'LV-101', teacher: 'Mrs. Selvi Murugan', subject: 'Chemistry', dates: '2026-10-24 to 2026-10-25', reason: 'Family Function in Madurai', status: 'Pending', type: 'Casual Leave' },
      { id: 'LV-102', teacher: 'Dr. Anandhi Rajan', subject: 'Physics', dates: '2026-10-28', reason: 'Medical Appointment', status: 'Pending', type: 'Medical Leave' },
      { id: 'LV-100', teacher: 'Mr. Vijay Ananth', subject: 'Computer Science', dates: '2026-10-15', reason: 'Educational Conference', status: 'Approved', type: 'Duty Leave' },
      { id: 'LV-103', teacher: 'Mrs. Priya Krishnan', subject: 'Mathematics', dates: '2026-10-20 to 2026-10-21', reason: 'Attending University Valuation Board', status: 'Approved', type: 'Duty Leave' },
    ];
  });

  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'Casual Leave',
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    reason: '',
    substituteTeacher: 'Dr. Anandhi Rajan',
    contactDuringLeave: '+91 98401 23451'
  });

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activePayRecord, setActivePayRecord] = useState(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [reportCardStudent, setReportCardStudent] = useState(null);
  const [analyticsModal, setAnalyticsModal] = useState(null);
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [staffAttendanceDate, setStaffAttendanceDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [selectedStaffHistory, setSelectedStaffHistory] = useState(null);
  const [attendanceClassModal, setAttendanceClassModal] = useState(null);
  const [staffTimetableModal, setStaffTimetableModal] = useState(null);
  const [activeTimetableStaff, setActiveTimetableStaff] = useState(null);

  
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [examGradeFilter, setExamGradeFilter] = useState('All');
  const [editingExamId, setEditingExamId] = useState(null);
  const [editingExamSeriesKey, setEditingExamSeriesKey] = useState(null);

  // Timetable State: Separate Teacher (Personal & Class) & Principal Assignment
  const [teacherTimetableMode, setTeacherTimetableMode] = useState('personal'); // 'personal' | 'classroom'
  const [teacherTimetableClass, setTeacherTimetableClass] = useState('');
  const [principalTimetableClass, setPrincipalTimetableClass] = useState('Grade 10-A');
  const [principalTimetableViewMode, setPrincipalTimetableViewMode] = useState('by-class'); // 'by-class' | 'by-teacher'
  const [principalSelectedTeacher, setPrincipalSelectedTeacher] = useState('');
  const [assignSlotModal, setAssignSlotModal] = useState(null);

  // Teacher dashboard: Add student modal & fee allocation state
  const [isTeacherAddStudentOpen, setIsTeacherAddStudentOpen] = useState(false);
  const [teacherStudentForm, setTeacherStudentForm] = useState({
    name: '',
    roll: '',
    assignedClass: '',
    gender: 'Female',
    dob: '2010-05-15',
    bloodGroup: 'B+',
    parentName: '',
    parentPhone: '+91 98401 23456',
    parentEmail: '',
    totalFees: '28000',
    paidAmount: '0',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    feeRemarks: 'Annual Tuition & Term Fees'
  });

  // Dynamic school classes list: Automatically reflects any class added by School Admin
  const schoolClasses = useMemo(() => {
    const userSch = user?.schoolId;
    const classesMap = new Map();

    (data.classes || []).forEach((c) => {
      if (!userSch || !c.schoolId || c.schoolId === userSch) {
        const cName = (c.name || '').trim();
        if (cName) classesMap.set(cName.toLowerCase(), cName);
      }
    });

    (data.students || []).forEach((s) => {
      if (!userSch || !s.schoolId || s.schoolId === userSch) {
        const cName = (s.class || '').trim();
        if (cName && !classesMap.has(cName.toLowerCase())) classesMap.set(cName.toLowerCase(), cName);
      }
    });

    (data.exams || []).forEach((x) => {
      const cName = (x.grade || '').trim();
      if (cName && cName !== 'All Grades' && !classesMap.has(cName.toLowerCase())) {
        classesMap.set(cName.toLowerCase(), cName);
      }
    });

    if (classesMap.size === 0) {
      ['Grade 10-A', 'Grade 10-B', 'Grade 11-A', 'Grade 11-B', 'Grade 12-A', 'Grade 9-A', 'Grade 8-A'].forEach((c) => {
        classesMap.set(c.toLowerCase(), c);
      });
    }

    return Array.from(classesMap.values());
  }, [data.classes, data.students, data.exams, user?.schoolId]);

  const defaultExamSubjects = [
    { subject: 'Tamil', date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
    { subject: 'English', date: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
    { subject: 'Mathematics', date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
    { subject: 'Science', date: new Date(Date.now() + 8 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
    { subject: 'Social Science', date: new Date(Date.now() + 9 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 }
  ];

  const [examForm, setExamForm] = useState({
    name: 'Midterm Examination 2026',
    grade: 'Grade 10-A',
    syllabus: '',
    subjectsList: defaultExamSubjects
  });

  useEffect(() => {
    syncStudentsToFeeRecords();
    const cur = getPortalData();
    setData(cur);
    if (cur.staffLeaves) {
      setStaffLeaves(cur.staffLeaves);
    }
    if (cur.feeRecords && cur.feeRecords.length > 0) {
      setFeeRecords(cur.feeRecords);
    }

    try {
      if (api && typeof api.getStudentBills === 'function') {
        api.getStudentBills().then((bills) => {
          if (Array.isArray(bills) && bills.length > 0) {
            bills.forEach(b => syncBillToPortalFeeRecords(b));
            const fresh = getPortalData();
            setData(fresh);
            if (fresh.feeRecords) setFeeRecords(fresh.feeRecords);
          }
        }).catch(() => {});
      }
    } catch (e) {}

    const handleDataUpdate = (e) => {
      const freshData = (e && e.detail) ? e.detail : getPortalData();
      setData(freshData);
      if (freshData && freshData.staffLeaves) {
        setStaffLeaves(freshData.staffLeaves);
      }
      if (freshData && freshData.feeRecords) {
        setFeeRecords(freshData.feeRecords);
      }
    };

    const handleFeeRecordsUpdate = (e) => {
      if (e && e.detail && e.detail.feeRecords) {
        setFeeRecords(e.detail.feeRecords);
      } else {
        const cur = getPortalData();
        if (cur.feeRecords) setFeeRecords(cur.feeRecords);
      }
    };

    window.addEventListener('portal_data_updated', handleDataUpdate);
    window.addEventListener('fee_records_updated', handleFeeRecordsUpdate);
    window.addEventListener('storage', handleDataUpdate);

    return () => {
      window.removeEventListener('portal_data_updated', handleDataUpdate);
      window.removeEventListener('fee_records_updated', handleFeeRecordsUpdate);
      window.removeEventListener('storage', handleDataUpdate);
    };
  }, [activeTab, role]);

  const refreshData = () => {
    setData(getPortalData());
  };

  const getActiveStudentRecord = () => {
    const portal = getPortalData() || {};
    const students = (data && data.students && data.students.length > 0) ? data.students : (portal.students || []);
    if (role === 'student') {
      const byRoll = user?.studentRoll || user?.roll || user?.rollNo;
      if (byRoll) {
        const found = students.find(s => s.roll === byRoll || (s.roll && s.roll.toLowerCase() === String(byRoll).toLowerCase()));
        if (found) return found;
      }
      if (user?.email) {
        const found = students.find(s => (s.studentEmail && s.studentEmail.toLowerCase() === user.email.toLowerCase()) || (s.email && s.email.toLowerCase() === user.email.toLowerCase()));
        if (found) return found;
      }
      if (user?.username) {
        const found = students.find(s => s.roll && s.roll.toLowerCase() === user.username.toLowerCase());
        if (found) return found;
      }
      if (user?.name) {
        const found = students.find(s => s.name && s.name.toLowerCase() === user.name.toLowerCase());
        if (found) return found;
      }
      return students[0] || null;
    }
    if (role === 'parent') {
      const parents = (data && data.parents && data.parents.length > 0) ? data.parents : (portal.parents || []);
      const parentMatch = parents.find(p =>
        (user?.id && p.id === user.id) ||
        (user?.email && p.email && p.email.toLowerCase() === user.email.toLowerCase()) ||
        (user?.name && p.name && p.name.toLowerCase().includes(user.name.toLowerCase())) ||
        (user?.phone && p.phone && p.phone === user.phone) ||
        (user?.username && p.email && p.email.split('@')[0].toLowerCase() === user.username.toLowerCase())
      );
      if (parentMatch && parentMatch.studentRoll) {
        const found = students.find(s => s.roll === parentMatch.studentRoll || (s.roll && s.roll.toLowerCase() === parentMatch.studentRoll.toLowerCase()));
        if (found) return found;
      }
      const byStudentRoll = user?.studentRoll;
      if (byStudentRoll) {
        const found = students.find(s => s.roll === byStudentRoll || (s.roll && s.roll.toLowerCase() === String(byStudentRoll).toLowerCase()));
        if (found) return found;
      }
      const byParentField = students.find(s =>
        (user?.name && s.parentName && s.parentName.toLowerCase().includes(user.name.toLowerCase())) ||
        (user?.email && s.parentEmail && s.parentEmail.toLowerCase() === user.email.toLowerCase()) ||
        (user?.phone && s.parentPhone && s.parentPhone === user.phone)
      );
      if (byParentField) return byParentField;

      return students[0] || null;
    }
    return students[0] || null;
  };

  const normalizeStaffName = (name) => {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/^(mrs\.|ms\.|mr\.|dr\.|prof\.)\s*/i, '')
      .replace(/[^a-z0-9]/g, '')
      .trim();
  };

  const isClassMatch = (clsNameA, clsNameB) => {
    if (!clsNameA || !clsNameB) return false;
    const a = clsNameA.toString().toLowerCase().replace(/^grade\s*/i, '').replace(/[^a-z0-9]/g, '');
    const b = clsNameB.toString().toLowerCase().replace(/^grade\s*/i, '').replace(/[^a-z0-9]/g, '');
    return a === b;
  };

  const getStudentAttendanceStatus = (records, roll) => {
    if (!records || !roll) return undefined;
    if (records[roll] !== undefined) return records[roll];
    const target = roll.toString().trim().toLowerCase();
    for (const key of Object.keys(records)) {
      if (key.trim().toLowerCase() === target) {
        return records[key];
      }
    }
    return undefined;
  };

  const isStaffMatch = (nameA, nameB) => {
    if (!nameA || !nameB) return false;
    const a = normalizeStaffName(nameA);
    const b = normalizeStaffName(nameB);
    if (!a || !b) return false;
    return a === b || a.includes(b) || b.includes(a);
  };

  const getActiveTeacherRecord = () => {
    const portal = getPortalData() || {};
    const allStaff = [
      ...((data && data.teachers) || portal.teachers || []),
      ...((data && data.principals) || portal.principals || []),
      ...((data && data.nonTeachingStaff) || portal.nonTeachingStaff || [])
    ];
    let tMatch = allStaff.find(t =>
      (user?.id && t.id === user.id) ||
      (user?.email && t.email && t.email.toLowerCase() === user.email.toLowerCase()) ||
      (user?.name && t.name && isStaffMatch(t.name, user.name)) ||
      (user?.username && t.email && t.email.split('@')[0].toLowerCase() === user.username.toLowerCase()) ||
      (user?.username && t.name && isStaffMatch(t.name, user.username))
    );
    if (!tMatch && portal.users) {
      tMatch = portal.users.find(u =>
        (user?.id && u.id === user.id) ||
        (user?.email && u.email && u.email.toLowerCase() === user.email.toLowerCase()) ||
        (user?.name && u.name && isStaffMatch(u.name, user.name)) ||
        (user?.username && u.username && u.username.toLowerCase() === user.username.toLowerCase())
      );
    }
    return tMatch || null;
  };

  const activeStudentRecord = getActiveStudentRecord();
  const currentStudentRoll = activeStudentRecord?.roll || user?.studentRoll || user?.roll || 'S101';
  const activeTeacherRecord = getActiveTeacherRecord();
  
  const resolveCurrentTeacherName = () => {
    if (user?.name && !['teacher', 'faculty teacher', 'faculty', 'user'].includes(user.name.trim().toLowerCase())) {
      return user.name;
    }
    if (user?.username && !['teacher', 'teacher_ssv'].includes(user.username.trim().toLowerCase())) {
      return user.username.charAt(0).toUpperCase() + user.username.slice(1);
    }
    if (activeTeacherRecord?.name && !['teacher', 'faculty teacher'].includes(activeTeacherRecord.name.trim().toLowerCase())) {
      return activeTeacherRecord.name;
    }
    const myClasses = data.classes || [];
    const cls10E = myClasses.find((c) => isClassMatch(c.name, '10-E') || isClassMatch(c.name, '10E') || isClassMatch(c.name, teacherSelectedClass));
    if (cls10E && cls10E.teacher && !['mrs. priya krishnan', 'teacher'].includes(cls10E.teacher.trim().toLowerCase())) {
      return cls10E.teacher;
    }
    const portal = getPortalData() || {};
    const allStaff = [...(data?.teachers || []), ...(portal.teachers || [])];
    const david = allStaff.find((t) => t.name && t.name.toLowerCase().includes('david'));
    if (david) {
      return david.name;
    }
    return user?.name || activeTeacherRecord?.name || (role === 'principal' ? 'Principal' : 'Mrs. Priya Krishnan');
  };

  const currentTeacherName = resolveCurrentTeacherName();
  const currentTeacherSubject = activeTeacherRecord?.subject || user?.subject || (role === 'principal' ? 'Academic Administration' : 'Mathematics');

  const getTeacherClasses = () => {
    const allCls = data.classes || [];

    // 1. Classes where this teacher is explicitly assigned as Class Teacher / Advisor
    const assigned = allCls.filter((c) => {
      if (!c) return false;
      if (c.teacher && isStaffMatch(c.teacher, currentTeacherName)) return true;
      if (c.teacher && user?.name && isStaffMatch(c.teacher, user.name)) return true;
      if (activeTeacherRecord?.class && isClassMatch(c.name, activeTeacherRecord.class)) return true;
      if (user?.class && isClassMatch(c.name, user.class)) return true;
      return false;
    });

    // 2. Also check if teacher takes any period in classTimetables
    const timetableClassNames = new Set(
      (data.classTimetables || [])
        .filter((t) => t && (isStaffMatch(t.teacherName, currentTeacherName) || (user?.name && isStaffMatch(t.teacherName, user.name))))
        .map((t) => t.className)
        .filter(Boolean)
    );

    timetableClassNames.forEach((tClsName) => {
      if (!assigned.some((c) => isClassMatch(c.name, tClsName))) {
        const existing = allCls.find((c) => isClassMatch(c.name, tClsName));
        if (existing) {
          assigned.push(existing);
        } else {
          assigned.push({
            name: tClsName,
            teacher: currentTeacherName,
            room: 'Academic Wing',
            strength: (data.students || []).filter((s) => isClassMatch(s.class, tClsName)).length || 35
          });
        }
      }
    });

    // 3. If teacher has a designated class in their teacher profile that isn't in data.classes yet:
    const primaryCls = activeTeacherRecord?.class || user?.class;
    if (primaryCls && !assigned.some((c) => isClassMatch(c.name, primaryCls))) {
      assigned.unshift({
        name: primaryCls,
        teacher: currentTeacherName,
        room: 'Room ' + primaryCls.replace(/[^a-zA-Z0-9]/g, ''),
        strength: (data.students || []).filter((s) => isClassMatch(s.class, primaryCls)).length || 38
      });
    }

    // 4. Fallback ONLY for default demo teacher (Mrs. Priya Krishnan)
    if (assigned.length === 0) {
      const isDemo = (!user?.name || user?.name === 'Mrs. Priya Krishnan' || user?.email === 'teacher@school.com') && role === 'teacher';
      if (isDemo) {
        return allCls.length > 0 ? allCls.slice(0, 2) : [
          { name: 'Grade 10-A', teacher: 'Mrs. Priya Krishnan', room: 'A-102', strength: 38 },
          { name: 'Grade 11-B', teacher: 'Dr. Anandhi Rajan', room: 'B-204', strength: 40 }
        ];
      }
    }

    return assigned;
  };

  const teacherClasses = getTeacherClasses();
  const currentTeacherClass = (teacherClasses.find((c) => isClassMatch(c.name, teacherSelectedClass)) || teacherClasses[0] || {}).name || activeTeacherRecord?.class || user?.class || teacherSelectedClass || 'Grade 10-A';

  useEffect(() => {
    if (role === 'teacher') {
      const myClasses = getTeacherClasses();
      if (myClasses.length > 0) {
        const hasCurrent = myClasses.some((c) => isClassMatch(c.name, teacherSelectedClass));
        if (!hasCurrent) {
          setTeacherSelectedClass(myClasses[0].name);
        }
      }
    }
  }, [role, user?.name, user?.class, activeTeacherRecord?.name, activeTeacherRecord?.class, data.classes]);

  useEffect(() => {
    if (role === 'teacher' && activeTab === 'attendance-management') {
      const logs = (data && data.attendanceLogs) ? data.attendanceLogs : (getPortalData()?.attendanceLogs || []);
      const existing = logs.find(
        (l) => l.date === teacherAttendanceDate && isClassMatch(l.className, currentTeacherClass)
      );
      if (existing && existing.records) {
        setRollCall(existing.records);
      } else {
        const initial = {};
        (data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass)).forEach((s) => {
          initial[s.roll] = 'present';
        });
        setRollCall(initial);
      }
    }
  }, [role, activeTab, teacherAttendanceDate, currentTeacherClass, data]);

  const handleOpenTeacherAddStudent = () => {
    const pData = getPortalData() || {};
    const stCount = (pData.students || []).length;
    const nextRoll = `S${stCount + 101}`;
    setTeacherStudentForm({
      name: '',
      roll: nextRoll,
      assignedClass: currentTeacherClass || (schoolClasses[0] || 'Grade 10-A'),
      gender: 'Female',
      dob: '2010-05-15',
      bloodGroup: 'B+',
      parentName: '',
      parentPhone: '+91 98401 23456',
      parentEmail: '',
      totalFees: '28000',
      paidAmount: '0',
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      feeRemarks: 'Annual Tuition & Term Fees'
    });
    setIsTeacherAddStudentOpen(true);
  };

  const handleSaveTeacherStudent = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const studentName = (teacherStudentForm.name || '').trim();
    if (!studentName) {
      alert('Please enter the student full name.');
      return;
    }

    const rollNo = (teacherStudentForm.roll || '').trim().toUpperCase() || `S${Date.now().toString().slice(-4)}`;
    const targetClass = teacherStudentForm.assignedClass || currentTeacherClass || 'Grade 10-A';
    const totalNum = parseInt(String(teacherStudentForm.totalFees || '28000').replace(/[^0-9]/g, ''), 10) || 28000;
    const paidNum = parseInt(String(teacherStudentForm.paidAmount || '0').replace(/[^0-9]/g, ''), 10) || 0;
    const dueNum = Math.max(0, totalNum - paidNum);
    const feeStatus = dueNum === 0 ? 'PAID' : (paidNum > 0 ? 'PARTIAL' : 'OVERDUE');

    const current = getPortalData() || {};
    if (!Array.isArray(current.students)) current.students = [];
    if (!Array.isArray(current.feeRecords)) current.feeRecords = [];
    if (!Array.isArray(current.parents)) current.parents = [];
    if (!Array.isArray(current.users)) current.users = [];

    const studentUsername = studentName.toLowerCase().replace(/[^a-z0-9]/g, '') || `student${rollNo.toLowerCase()}`;
    const studentEmail = `${studentUsername}@ssvschool.com`;
    const parentName = teacherStudentForm.parentName.trim() || `${studentName} Guardian`;
    const parentPhone = teacherStudentForm.parentPhone.trim() || '+91 98401 23456';
    const parentEmail = teacherStudentForm.parentEmail.trim() || `${studentUsername}.parent@gmail.com`;

    // 1. Build Student Record
    const newStudent = {
      roll: rollNo,
      regNo: `REG-${rollNo}`,
      name: studentName,
      class: targetClass,
      gender: teacherStudentForm.gender || 'Female',
      dob: teacherStudentForm.dob || '2010-05-15',
      bloodGroup: teacherStudentForm.bloodGroup || 'B+',
      parentName: parentName,
      parentPhone: parentPhone,
      parentEmail: parentEmail,
      studentEmail: studentEmail,
      password: 'student123',
      admissionDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      schoolId: user?.schoolId || 'SCHOOL002',
      attendance: '100%',
      performance: 'Outstanding',
      totalFees: totalNum,
      paidAmount: paidNum,
      feeItems: [
        { name: 'Tuition Fee', amount: Math.round(totalNum * 0.7), netAmount: Math.round(totalNum * 0.7) },
        { name: 'Term & Examination Fee', amount: Math.round(totalNum * 0.15), netAmount: Math.round(totalNum * 0.15) },
        { name: 'Computer & Science Lab Fee', amount: Math.round(totalNum * 0.1), netAmount: Math.round(totalNum * 0.1) },
        { name: 'Sports & Activity Fee', amount: Math.round(totalNum * 0.05), netAmount: Math.round(totalNum * 0.05) }
      ],
      marks: [
        { subject: 'Tamil', max: 100, scored: 85, grade: 'A' },
        { subject: 'English', max: 100, scored: 85, grade: 'A' },
        { subject: 'Mathematics', max: 100, scored: 85, grade: 'A' },
        { subject: 'Science', max: 100, scored: 85, grade: 'A' },
        { subject: 'Social Science', max: 100, scored: 85, grade: 'A' }
      ]
    };

    const sIdx = current.students.findIndex((s) => s.roll === rollNo);
    if (sIdx > -1) {
      current.students[sIdx] = { ...current.students[sIdx], ...newStudent };
    } else {
      current.students.push(newStudent);
    }

    // 2. Student & Parent Login Credentials in current.users
    const stuUserIdx = current.users.findIndex(
      (u) => u.roll === rollNo || (u.role === 'STUDENT' && u.username === studentUsername)
    );
    const stuUserObj = {
      id: `USR${Date.now().toString().slice(-4)}`,
      name: studentName,
      role: 'STUDENT',
      roll: rollNo,
      studentRoll: rollNo,
      class: targetClass,
      phone: parentPhone,
      email: studentEmail,
      username: studentUsername,
      password: 'student123',
      status: 'Active',
      createdDate: new Date().toISOString().split('T')[0],
      schoolId: user?.schoolId || 'SCHOOL002'
    };
    if (stuUserIdx > -1) {
      current.users[stuUserIdx] = { ...current.users[stuUserIdx], ...stuUserObj };
    } else {
      current.users.push(stuUserObj);
    }

    const pIdx = current.parents.findIndex((p) => p.studentRoll === rollNo);
    const parentObj = {
      id: `PAR${Date.now().toString().slice(-4)}`,
      name: parentName,
      relationship: 'Parent / Guardian',
      phone: parentPhone,
      email: parentEmail,
      password: 'parent123',
      studentName: studentName,
      studentRoll: rollNo,
      schoolId: user?.schoolId || 'SCHOOL002'
    };
    if (pIdx > -1) {
      current.parents[pIdx] = { ...current.parents[pIdx], ...parentObj };
    } else {
      current.parents.push(parentObj);
    }

    // 3. Create or Update Fee Record in current.feeRecords
    const feeRecordMapped = {
      id: `FEE-${rollNo}`,
      roll: rollNo,
      studentId: rollNo,
      name: studentName,
      studentName: studentName,
      class: targetClass,
      parent: parentName,
      phone: parentPhone,
      totalFee: `₹${totalNum.toLocaleString('en-IN')}`,
      totalFees: totalNum,
      paid: `₹${paidNum.toLocaleString('en-IN')}`,
      paidAmount: paidNum,
      due: `₹${dueNum.toLocaleString('en-IN')}`,
      pendingAmount: dueNum,
      status: feeStatus,
      invoiceNumber: `INV-2026-${rollNo}`,
      dueDate: teacherStudentForm.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      billingMonth: new Date().toLocaleString('en-US', { month: 'long' }),
      billingDate: new Date().toISOString().split('T')[0],
      schoolId: user?.schoolId || 'SCHOOL002',
      feeItems: newStudent.feeItems
    };

    const fIdx = current.feeRecords.findIndex((r) => r.roll === rollNo || r.studentId === rollNo);
    if (fIdx > -1) {
      current.feeRecords[fIdx] = { ...current.feeRecords[fIdx], ...feeRecordMapped };
    } else {
      current.feeRecords.unshift(feeRecordMapped);
    }

    savePortalData(current);
    setData({ ...current });
    setFeeRecords([...current.feeRecords]);
    window.dispatchEvent(new CustomEvent('fee_records_updated', { detail: { feeRecords: current.feeRecords } }));

    setIsTeacherAddStudentOpen(false);
    setTeacherSelectedClass(targetClass);

    setFeedback({
      title: 'Student Enrolled & Fee Record Created ✓',
      body: `${studentName} has been assigned to ${targetClass} with Roll No ${rollNo}.\nAllocated Fee: ₹${totalNum.toLocaleString('en-IN')} (${feeStatus}). Synced in real-time across Fee Collection & Dues and Class Roster.`
    });
  };


  
  const getTabTitle = () => {
    const titles = {
      'attendance-reports': 'Attendance Reports',
      'principal-services-tab': 'Campus Extracurricular & Enrichment Services',
      'teacher-services-tab': 'Assigned Service Activities & Student Labs',
      'student-services-tab': 'My Active Enrichment Programs & Practice Labs',
      'parent-services-tab': 'Enrolled Student Services & Progress',
      'academic-performance': 'Academic Performance',
      'school-announcements': 'School Announcements',
      'communication-teachers': 'Communication with Teachers',
      'school-reports': 'School Reports',
      'dashboard-analytics': 'Dashboard Analytics',
      'my-classes': 'My Classes',
      'student-list': 'Student List',
      'attendance-management': 'Attendance Management',
      'assignments': 'Homework & Assignments',
      'study-materials': 'Study Materials',
      'announcements': 'Announcements',
      'secure-messaging': 'Messages',
      'timetable': 'Timetable',
      'view-dashboard': 'View Dashboard',
      'check-attendance': 'Check Attendance',
      'view-timetable': 'View Timetable',
      'download-materials': 'Study Materials',
      'submit-assignments': 'Submit Homework & Assignments',
      'view-homework': 'View Homework',
      'receive-announcements': 'Announcements',
      'chat-teachers': 'Chat with Teachers',
      'track-exams': 'Track Upcoming Exams',
      'child-information': 'Child Information',
      'attendance-tracking': 'Attendance Tracking',
      'staff-leave-approvals': 'Faculty & Staff Leave Approvals',
      'academic-timetable': 'Faculty & Classroom Timetables',
      'leave-request': 'Faculty Leave Request & Status Portal',
      'transport-tracking': 'School Bus Live GPS Tracking',
      'exam-results': 'Exam Results & Academic Report Card',
      'fee-reminders': 'Fee Collection & Dues',
      'messaging-teachers': 'Messaging with Teachers'
    };
    return titles[activeTab] || 'Dashboard';
  };

  
  const handleOpenMarks = (student) => {
    setMarksStudent(student);
    const initial = {};
    const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Tamil', 'English'];
    subjects.forEach((sub) => {
      const existing = student.marks ? student.marks.find((m) => m.subject === sub) : null;
      initial[sub] = existing ? existing.scored : '';
    });
    setMarksInputs(initial);
  };

  const handleSaveMarks = (e) => {
    e.preventDefault();
    if (!marksStudent) return;

    const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Tamil', 'English'];
    const newMarks = [];
    let totalScore = 0;
    let validCount = 0;
    let hasFail = false;

    subjects.forEach((sub) => {
      const val = (marksInputs[sub] !== undefined ? String(marksInputs[sub]) : '').trim();
      if (val.toUpperCase() === 'AB' || val.toUpperCase() === 'ABSENT') {
        newMarks.push({ subject: sub, max: 100, scored: 'AB', grade: 'AB' });
        hasFail = true;
      } else if (val !== '') {
        const num = parseInt(val) || 0;
        let grade = 'F';
        if (num >= 90) grade = 'A+';
        else if (num >= 80) grade = 'A';
        else if (num >= 70) grade = 'B';
        else if (num >= 60) grade = 'C';
        else if (num >= 50) grade = 'D';

        if (num < 50) hasFail = true;
        newMarks.push({ subject: sub, max: 100, scored: num, grade });
        totalScore += num;
        validCount++;
      } else {
        newMarks.push({ subject: sub, max: 100, scored: 'AB', grade: 'AB' });
        hasFail = true;
      }
    });

    let newPerformance = 'Absent';
    if (validCount > 0) {
      const avg = totalScore / validCount;
      if (avg >= 90 && !hasFail) newPerformance = 'Outstanding';
      else if (avg >= 75 && !hasFail) newPerformance = 'Very Good';
      else if (avg >= 50) newPerformance = 'Good';
      else newPerformance = 'Needs Improvement';
    }

    const current = getPortalData();
    const studentIdx = current.students.findIndex((s) => s.roll === marksStudent.roll);
    if (studentIdx > -1) {
      current.students[studentIdx].marks = newMarks;
      current.students[studentIdx].performance = newPerformance;
      savePortalData(current);
      refreshData();
    }

    setMarksStudent(null);
    setFeedback({
      title: 'Marks Saved Successfully',
      body: `Updated Subject Marks & AB status for ${marksStudent.name} (${marksStudent.roll}).`
    });
  };

  
  const handleSaveHomework = (e) => {
    e.preventDefault();
    const current = getPortalData();
    const newHw = {
      id: 'HW0' + (current.assignments.length + 1),
      title: homeworkForm.title,
      grade: homeworkForm.grade,
      givenDate: homeworkForm.givenDate || new Date().toISOString().split('T')[0],
      due: homeworkForm.due,
      instructions: homeworkForm.instructions,
      attachmentName: homeworkForm.attachmentName || null,
      subject: homeworkForm.subject || currentTeacherSubject || 'General',
      assignedBy: user?.name || currentTeacherName || 'Faculty Member',
      schoolId: 'SCHOOL002',
      assignedDate: homeworkForm.givenDate || new Date().toISOString().split('T')[0]
    };
    current.assignments.unshift(newHw);
    savePortalData(current);
    refreshData();
    setIsHomeworkOpen(false);
    setHomeworkForm({
      title: '',
      grade: currentTeacherClass || 'Grade 10-A',
      givenDate: new Date().toISOString().split('T')[0],
      due: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      instructions: '',
      attachmentName: '',
      subject: currentTeacherSubject || 'General'
    });
    setFeedback({
      title: 'Homework Assigned',
      body: `"${newHw.title}" has been published to ${newHw.grade} (Given: ${newHw.givenDate} | End Date: ${newHw.due})${newHw.attachmentName ? ` with attachment "${newHw.attachmentName}"` : ''}.`
    });
  };

  const handleStudentSubmitAssignment = (e) => {
    e.preventDefault();
    const current = getPortalData();
    if (!current.assignmentSubmissions) current.assignmentSubmissions = [];

    const studentRoll = currentStudentRoll;
    const currentStudent = activeStudentRecord || (data.students || []).find((s) => s.roll === studentRoll || (s.roll && s.roll.toLowerCase() === String(studentRoll).toLowerCase()));
    const studentClass = currentStudent?.class || user?.class || 'Grade 10-A';
    const targetHw = (data.assignments || []).find((h) => h.id === submissionForm.assignmentId || h.title === submissionForm.assignmentId) || (data.assignments || [])[0];

    const newSub = {
      id: `SUB-${Date.now().toString().slice(-4)}`,
      assignmentId: targetHw ? targetHw.id : (submissionForm.assignmentId || 'HW01'),
      assignmentTitle: targetHw ? targetHw.title : 'General Assignment',
      subject: targetHw ? targetHw.subject : 'General',
      studentRoll: studentRoll,
      studentName: currentStudent?.name || user?.name || 'Student',
      studentClass: studentClass,
      submittedDate: new Date().toISOString().split('T')[0],
      submittedAt: new Date().toISOString(),
      fileName: submissionForm.fileName || `${(targetHw?.title || 'Assignment').replace(/\s+/g, '_')}_Solution.pdf`,
      fileSize: submissionForm.fileSize || '1.8 MB',
      fileType: submissionForm.fileType || 'PDF',
      studentNotes: submissionForm.notes || 'Solution doc uploaded for grading.',
      status: 'Submitted',
      grade: 'Pending Evaluation',
      teacherRemarks: ''
    };

    current.assignmentSubmissions = current.assignmentSubmissions.filter(
      (s) => !(s.assignmentId === newSub.assignmentId && (s.studentRoll === studentRoll || (s.studentRoll && s.studentRoll.toLowerCase() === studentRoll.toLowerCase())))
    );
    current.assignmentSubmissions.unshift(newSub);

    savePortalData(current);
    refreshData();
    setSubmissionForm({
      assignmentId: '',
      fileName: '',
      fileSize: '1.2 MB',
      fileType: 'PDF',
      notes: ''
    });
    setFeedback({
      title: 'Assignment Submitted & Synced! ✓',
      body: `Your assignment solution for "${newSub.assignmentTitle}" has been submitted successfully to your subject teacher (${targetHw?.assignedBy || 'Faculty'}).`
    });
  };

  const handleSaveSubmissionReview = (e) => {
    e.preventDefault();
    if (!reviewSubmissionModal) return;

    const current = getPortalData();
    if (!current.assignmentSubmissions) current.assignmentSubmissions = [];

    const updated = current.assignmentSubmissions.map((s) => {
      if (s.id === reviewSubmissionModal.id) {
        return {
          ...s,
          status: 'Reviewed',
          grade: reviewGradeInput,
          teacherRemarks: reviewRemarksInput,
          reviewedBy: currentTeacherName || user?.name || 'Faculty Member',
          reviewedAt: new Date().toISOString()
        };
      }
      return s;
    });

    current.assignmentSubmissions = updated;
    savePortalData(current);
    refreshData();
    setReviewSubmissionModal(null);
    setFeedback({
      title: 'Submission Evaluated ✓',
      body: `Grade "${reviewGradeInput}" and remarks recorded for ${reviewSubmissionModal.studentName} (${reviewSubmissionModal.assignmentTitle}).`
    });
  };

  
  const handleSaveStudyMaterial = (e) => {
    e.preventDefault();
    const current = getPortalData();
    if (!current.studyMaterials) current.studyMaterials = [];

    const newMaterial = {
      id: `MAT-${Date.now().toString().slice(-4)}`,
      title: materialForm.title,
      grade: materialForm.grade || currentTeacherClass || 'Grade 10-A',
      subject: materialForm.subject || currentTeacherSubject || 'General',
      fileName: materialForm.fileName || `${materialForm.title.replace(/\s+/g, '_')}.pdf`,
      fileSize: materialForm.fileSize || '2.5 MB',
      fileType: materialForm.fileType || 'PDF',
      uploadedBy: user?.name || currentTeacherName || (role === 'teacher' ? 'Faculty Member' : 'Campus Admin'),
      date: new Date().toISOString().split('T')[0],
      description: materialForm.description || 'Reference notes, problem sheets, and study materials.'
    };

    current.studyMaterials.unshift(newMaterial);
    savePortalData(current);
    refreshData();
    setIsMaterialModalOpen(false);
    setMaterialForm({
      title: '',
      grade: currentTeacherClass || 'Grade 10-A',
      subject: currentTeacherSubject || 'General',
      description: '',
      fileName: '',
      fileSize: '2.5 MB',
      fileType: 'PDF'
    });
    setFeedback({
      title: 'Study Material Uploaded Successfully',
      body: `"${newMaterial.title}" (${newMaterial.fileName}) is now live and accessible by students of ${newMaterial.grade}.`
    });
  };

  const handleDeleteStudyMaterial = (matId) => {
    if (!window.confirm('Are you sure you want to delete this study material?')) return;
    const current = getPortalData();
    current.studyMaterials = (current.studyMaterials || []).filter((m) => m.id !== matId);
    savePortalData(current);
    refreshData();
    setFeedback({
      title: 'Study Material Deleted',
      body: 'The selected resource has been removed from the portal library.'
    });
  };

  
  const handleOpenEditExam = (exam) => {
    setEditingExamId(exam.id);
    setExamForm({
      name: exam.name || 'Midterm Examination 2026',
      grade: exam.grade || 'Grade 10-A',
      syllabus: exam.syllabus || '',
      subjectsList: [
        {
          subject: exam.subject || '',
          date: exam.date || new Date().toISOString().split('T')[0],
          time: exam.time || '09:30 AM - 12:30 PM',
          room: exam.room || 'Hall A-1',
          maxMarks: exam.maxMarks || 100,
          passMarks: exam.passMarks || 35
        }
      ]
    });
    setIsExamModalOpen(true);
  };

  const handleSaveExam = (e) => {
    e.preventDefault();
    const current = getPortalData();
    if (!current.exams) current.exams = [];

    const listToSave = (examForm.subjectsList && examForm.subjectsList.length > 0)
      ? examForm.subjectsList
      : [{ subject: 'General', date: new Date().toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 }];

    if (editingExamId) {
      if (editingExamSeriesKey) {
        // Remove existing papers of this series
        current.exams = (current.exams || []).filter((x) => {
          const key = `${(x.name || '').trim()}___${(x.grade || '').trim()}`;
          return key !== editingExamSeriesKey;
        });
        // Add updated papers
        listToSave.forEach((subItem, index) => {
          current.exams.unshift({
            id: subItem.id || `EX-${Date.now().toString().slice(-4)}-${index + 1}`,
            name: examForm.name,
            subject: subItem.subject || 'Subject ' + (index + 1),
            grade: examForm.grade,
            date: subItem.date || new Date().toISOString().split('T')[0],
            time: subItem.time || '09:30 AM - 12:30 PM',
            room: subItem.room || 'Hall A-1',
            maxMarks: parseInt(subItem.maxMarks) || 100,
            passMarks: parseInt(subItem.passMarks) || 35,
            syllabus: examForm.syllabus || 'Full subject syllabus',
            status: subItem.status || 'Scheduled',
            uploadedBy: user?.name || (role === 'principal' ? 'Principal Office' : 'Faculty Member')
          });
        });
      } else {
        const subItem = listToSave[0];
        const examIndex = current.exams.findIndex((x) => x.id === editingExamId);
        if (examIndex !== -1) {
          current.exams[examIndex] = {
            ...current.exams[examIndex],
            name: examForm.name,
            grade: examForm.grade,
            subject: subItem.subject,
            date: subItem.date,
            time: subItem.time,
            room: subItem.room,
            maxMarks: parseInt(subItem.maxMarks) || 100,
            passMarks: parseInt(subItem.passMarks) || 35,
            updatedBy: user?.name || (role === 'principal' ? 'Principal Office' : 'Faculty Member'),
            lastUpdated: new Date().toISOString()
          };
        }
      }
    } else {
      listToSave.forEach((subItem, index) => {
        const newExam = {
          id: `EX-${Date.now().toString().slice(-4)}-${index + 1}`,
          name: examForm.name,
          subject: subItem.subject || 'Subject ' + (index + 1),
          grade: examForm.grade,
          date: subItem.date || new Date().toISOString().split('T')[0],
          time: subItem.time || '09:30 AM - 12:30 PM',
          room: subItem.room || 'Hall A-1',
          maxMarks: parseInt(subItem.maxMarks) || 100,
          passMarks: parseInt(subItem.passMarks) || 35,
          syllabus: examForm.syllabus || 'Full subject syllabus',
          status: 'Scheduled',
          uploadedBy: user?.name || (role === 'principal' ? 'Principal Office' : 'Faculty Member')
        };
        current.exams.unshift(newExam);
      });
    }

    savePortalData(current);
    refreshData();
    const isEditMode = Boolean(editingExamId);
    setIsExamModalOpen(false);
    setEditingExamId(null);
    setEditingExamSeriesKey(null);
    setExamForm({
      name: 'Midterm Examination 2026',
      grade: schoolClasses[0] || 'Grade 10-A',
      syllabus: '',
      subjectsList: [
        { subject: 'Tamil', date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
        { subject: 'English', date: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
        { subject: 'Mathematics', date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
        { subject: 'Science', date: new Date(Date.now() + 8 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 },
        { subject: 'Social Science', date: new Date(Date.now() + 9 * 86400000).toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 }
      ]
    });
    setFeedback({
      title: isEditMode ? 'Exam Details Updated' : 'Exam Scheduled & Published',
      body: isEditMode
        ? `Exam details have been updated successfully and synced to Student & Parent dashboards.`
        : `Examination timetable for ${examForm.grade} has been published and is now visible in table format.`
    });
  };

  const handleToggleExamSeriesStatus = (examName, examGrade, currentStatus) => {
    const nextStatus = (currentStatus === 'Completed' || currentStatus === 'Finished') ? 'Scheduled' : 'Completed';
    const current = getPortalData();
    (current.exams || []).forEach((x) => {
      if ((x.name || '').trim() === examName.trim() && (x.grade || '').trim() === examGrade.trim()) {
        x.status = nextStatus;
      }
    });
    savePortalData(current);
    refreshData();
    setFeedback({
      title: nextStatus === 'Completed' ? 'Timetable Marked Finished' : 'Timetable Marked Scheduled',
      body: `Examination timetable for "${examName}" (${examGrade}) is now marked as ${nextStatus === 'Completed' ? 'Finished / Completed ✓' : 'Scheduled ⏳'}.`
    });
  };

  const handleDeleteExamSeries = (examName, examGrade) => {
    if (!window.confirm(`Are you sure you want to remove the entire examination timetable for "${examName}" (${examGrade})?`)) return;
    const current = getPortalData();
    current.exams = (current.exams || []).filter((x) => {
      return !((x.name || '').trim() === examName.trim() && (x.grade || '').trim() === examGrade.trim());
    });
    savePortalData(current);
    refreshData();
    setFeedback({
      title: 'Timetable Removed',
      body: `Examination timetable for "${examName}" (${examGrade}) has been removed.`
    });
  };

  const handleEditExamSeries = (grp) => {
    setEditingExamId(grp.papers[0]?.id || 'SERIES');
    setEditingExamSeriesKey(grp.seriesKey);
    setExamForm({
      name: grp.name,
      grade: grp.grade,
      syllabus: grp.papers[0]?.syllabus || '',
      subjectsList: grp.papers.map((p) => ({
        id: p.id,
        subject: p.subject,
        date: p.date,
        time: p.time,
        room: p.room,
        maxMarks: p.maxMarks || 100,
        passMarks: p.passMarks || 35,
        status: p.status || 'Scheduled'
      }))
    });
    setIsExamModalOpen(true);
  };

  const handleDeleteExam = (examId) => {
    if (!window.confirm('Are you sure you want to cancel and remove this scheduled examination?')) return;
    const current = getPortalData();
    current.exams = (current.exams || []).filter((x) => x.id !== examId);
    savePortalData(current);
    refreshData();
    setFeedback({
      title: 'Exam Removed',
      body: 'The examination timetable entry has been removed.'
    });
  };

  // Principal & Timetable Slot Assignment Handlers
  const handleOpenPrincipalAssignSlot = (className, day, period, teacherName = '') => {
    const normClass = (className || '').trim().toLowerCase();
    const pNum = parseInt(period);
    const existing = (data.classTimetables || []).find(
      (t) => (t.className || '').trim().toLowerCase() === normClass && t.day === day && parseInt(t.period) === pNum && (!teacherName || t.teacherName === teacherName)
    ) || (data.classTimetables || []).find(
      (t) => (t.className || '').trim().toLowerCase() === normClass && t.day === day && parseInt(t.period) === pNum
    );

    const targetClass = className || (existing ? existing.className : (principalTimetableClass || 'Grade 10-A'));
    const targetTeacher = existing ? existing.teacherName : (teacherName || (data.teachers && data.teachers[0]?.name) || '');
    const targetSubject = existing ? existing.subject : '';

    setAssignSlotModal({
      className: targetClass,
      day: day,
      period: pNum,
      subject: targetSubject,
      teacherName: targetTeacher,
      lockedTeacher: teacherName
    });
  };

  const handleSavePrincipalAssignSlot = (e) => {
    e.preventDefault();
    if (!assignSlotModal) return;

    const current = getPortalData();
    if (!current.classTimetables) current.classTimetables = [];

    const finalClassName = (assignSlotModal.className || '').trim();
    const normFinal = finalClassName.toLowerCase();
    const slotPeriod = parseInt(assignSlotModal.period);

    // Remove existing slot
    current.classTimetables = current.classTimetables.filter(
      (t) =>
        !(
          (t.className || '').trim().toLowerCase() === normFinal &&
          t.day === assignSlotModal.day &&
          parseInt(t.period) === slotPeriod
        ) &&
        !(
          assignSlotModal.lockedTeacher &&
          t.teacherName === assignSlotModal.lockedTeacher &&
          t.day === assignSlotModal.day &&
          parseInt(t.period) === slotPeriod
        )
    );

    // Add new slot
    current.classTimetables.push({
      className: finalClassName,
      day: assignSlotModal.day,
      period: slotPeriod,
      subject: assignSlotModal.subject,
      teacherName: assignSlotModal.teacherName,
      schoolId: user?.schoolId || 'SCHOOL002'
    });

    savePortalData(current);
    refreshData();
    const desc = `${assignSlotModal.subject} (${assignSlotModal.teacherName}) for ${finalClassName} on ${assignSlotModal.day} Period ${slotPeriod}`;
    setAssignSlotModal(null);
    setFeedback({
      title: 'Timetable Assigned & Live Synced',
      body: `Assigned ${desc}. This schedule is immediately visible in the Teacher Dashboard and Classroom Timetable.`
    });
  };

  const handleClearPrincipalAssignSlot = (className, day, period) => {
    const current = getPortalData();
    if (!current.classTimetables) return;
    const normClass = (className || '').trim().toLowerCase();
    const pNum = parseInt(period);
    current.classTimetables = current.classTimetables.filter(
      (t) => !((t.className || '').trim().toLowerCase() === normClass && t.day === day && parseInt(t.period) === pNum)
    );
    savePortalData(current);
    refreshData();
    setAssignSlotModal(null);
    setFeedback({
      title: 'Period Slot Cleared',
      body: `Period ${period} on ${day} for ${className} has been cleared and set to Free Period.`
    });
  };

  const excelFileInputRef = useRef(null);

  
  const handleStudentExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

        if (!rows || rows.length <= 1) {
          alert('Excel file is empty or missing data rows.');
          return;
        }

        const current = getPortalData();
        let addedCount = 0;
        let updatedCount = 0;

        rows.forEach((row, idx) => {
          if (!row || row.length === 0) return;
          const colRoll = String(row[0] || '').trim();
          const colName = String(row[1] || '').trim();
          const colClass = String(row[2] || 'Grade 10-A').trim();
          const colAttendance = String(row[3] || '95%').trim();
          const colMath = String(row[4] !== undefined ? row[4] : '').trim();
          const colPhy = String(row[5] !== undefined ? row[5] : '').trim();
          const colChem = String(row[6] !== undefined ? row[6] : '').trim();
          const colTam = String(row[7] !== undefined ? row[7] : '').trim();
          const colEng = String(row[8] !== undefined ? row[8] : '').trim();
          const colPerf = String(row[9] || 'Good').trim();

          
          if (
            idx === 0 &&
            (colRoll.toLowerCase().includes('roll') ||
              colName.toLowerCase().includes('name') ||
              colName.toLowerCase().includes('student'))
          ) {
            return;
          }

          if (colRoll && colName) {
            const formatMark = (sub, val) => {
              if (val.toUpperCase() === 'AB' || val.toUpperCase() === 'ABSENT') {
                return { subject: sub, max: 100, scored: 'AB', grade: 'AB' };
              }
              const num = parseInt(val, 10);
              if (isNaN(num)) return { subject: sub, max: 100, scored: 80, grade: 'A' };
              let g = 'F';
              if (num >= 90) g = 'A+';
              else if (num >= 80) g = 'A';
              else if (num >= 70) g = 'B';
              else if (num >= 60) g = 'C';
              else if (num >= 50) g = 'D';
              return { subject: sub, max: 100, scored: num, grade: g };
            };

            const marksArray = [
              formatMark('Mathematics', colMath || '85'),
              formatMark('Physics', colPhy || '80'),
              formatMark('Chemistry', colChem || '78'),
              formatMark('Tamil', colTam || '88'),
              formatMark('English', colEng || '82'),
            ];

            const existingIdx = current.students.findIndex(
              (s) => s.roll.toLowerCase() === colRoll.toLowerCase()
            );

            if (existingIdx >= 0) {
              current.students[existingIdx] = {
                ...current.students[existingIdx],
                name: colName,
                class: colClass || current.students[existingIdx].class,
                attendance: colAttendance.includes('%') ? colAttendance : `${colAttendance}%`,
                marks: marksArray,
                performance: colPerf || current.students[existingIdx].performance,
              };
              updatedCount++;
            } else {
              current.students.push({
                roll: colRoll,
                name: colName,
                class: colClass || 'Grade 10-A',
                schoolId: 'SCHOOL002',
                attendance: colAttendance.includes('%') ? colAttendance : `${colAttendance}%`,
                performance: colPerf || 'Good',
                marks: marksArray,
              });
              addedCount++;
            }
          }
        });

        savePortalData(current);
        refreshData();

        if (excelFileInputRef.current) {
          excelFileInputRef.current.value = '';
        }

        setFeedback({
          title: 'Excel Students Upload Successful',
          body: `Processed spreadsheet: ${addedCount} new student(s) added, ${updatedCount} existing student(s) updated in Grade Book.`,
        });
      } catch (err) {
        console.error('Error importing Excel:', err);
        alert('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls spreadsheet.');
      }
    };
    reader.readAsBinaryString(file);
  };

  
  const handleExportGradeBook = () => {
    const students = data.students.filter((s) => s.class === 'Grade 10-A');
    let csv = 'Roll No,Student Name,Class,Attendance,Maths,Physics,Chemistry,Tamil,English,Status\n';
    students.forEach((s) => {
      const m = s.marks || [];
      const math = m.find((x) => x.subject === 'Mathematics')?.scored || '-';
      const phy = m.find((x) => x.subject === 'Physics')?.scored || '-';
      const chem = m.find((x) => x.subject === 'Chemistry')?.scored || '-';
      const tam = m.find((x) => x.subject === 'Tamil')?.scored || '-';
      const eng = m.find((x) => x.subject === 'English')?.scored || '-';
      csv += `"${s.roll}","${s.name}","${s.class}","${s.attendance}","${math}","${phy}","${chem}","${tam}","${eng}","${s.performance || 'Good'}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Grade_Book_Grade_10A_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({
      title: 'Grade Book Exported',
      body: 'Successfully generated and downloaded Class 10-A Grade Book (.CSV) spreadsheet.',
    });
  };

  const handleDeleteHomework = (hwId) => {
    if (window.confirm('Delete this homework assignment?')) {
      const current = getPortalData();
      current.assignments = current.assignments.filter((h) => h.id !== hwId);
      savePortalData(current);
      refreshData();
    }
  };

  
  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    const current = getPortalData() || {};
    if (!current.announcements) current.announcements = [];

    const categoryFallbacks = {
      Sports: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=1200&q=80',
      Academic: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
      General: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1200&q=80',
      Holidays: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=80',
    };

    const finalImage = announcementForm.image || categoryFallbacks[announcementForm.category] || categoryFallbacks.General;
    const authorName = currentTeacherName || user?.name || (role === 'principal' ? 'Principal Office' : 'School Administration');

    const newAnn = {
      id: `ANN-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      title: announcementForm.title,
      target: announcementForm.target || 'All',
      category: announcementForm.category || 'General',
      content: announcementForm.content,
      image: finalImage,
      author: authorName,
      priority: announcementForm.priority || 'Normal',
      schoolId: user?.schoolId || currentSchoolId || 'SCHOOL002'
    };

    current.announcements.unshift(newAnn);
    savePortalData(current);
    setData({ ...current });
    refreshData();
    setIsAnnouncementOpen(false);
    setAnnouncementForm({
      title: '',
      target: 'All',
      category: 'General',
      image: '',
      author: authorName,
      priority: 'Normal',
      content: ''
    });
    setFeedback({
      title: 'Official Notice Broadcasted! ✓',
      body: `"${newAnn.title}" circular has been broadcast to ${newAnn.target}. It is now visible across Student, Parent, and Faculty portals.`
    });
  };

  
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [
    { period: 1, time: '09:00 - 10:00' },
    { period: 2, time: '10:15 - 11:15' },
    { period: 3, time: '11:30 - 12:30' },
    { period: 4, time: '01:30 - 02:30' },
    { period: 5, time: '02:45 - 03:45' }
  ];

  const rawTeacherSlots = (data.classTimetables || []).filter((t) => {
    if (!t || !t.teacherName) return false;
    if (user?.name && isStaffMatch(t.teacherName, user.name)) return true;
    if (currentTeacherName && isStaffMatch(t.teacherName, currentTeacherName)) return true;
    if (activeTeacherRecord?.name && isStaffMatch(t.teacherName, activeTeacherRecord.name)) return true;
    if (user?.email && t.teacherEmail && t.teacherEmail.toLowerCase() === user.email.toLowerCase()) return true;
    return false;
  });

  const isDemoTeacher = (!user?.name || user?.name === 'Mrs. Priya Krishnan' || user?.email === 'teacher@school.com') && role === 'teacher';
  const teacherSlots = rawTeacherSlots.length > 0
    ? rawTeacherSlots
    : (isDemoTeacher
        ? [
            { day: 'Monday', period: 1, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Monday', period: 3, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Tuesday', period: 2, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Tuesday', period: 4, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Wednesday', period: 1, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Thursday', period: 2, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Thursday', period: 5, className: currentTeacherClass, subject: currentTeacherSubject },
            { day: 'Friday', period: 3, className: currentTeacherClass, subject: currentTeacherSubject }
          ]
        : []
      );

  return (
    <div>
      
      <div className="content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 id="section-title" style={{ margin: 0 }}>{getTabTitle()}</h2>
            {role === 'teacher' && (
              <span className="badge badge-primary" style={{ fontSize: '0.85rem', padding: '5px 12px', background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', color: '#ffffff', fontWeight: 800, borderRadius: '6px', boxShadow: '0 2px 6px rgba(37,99,235,0.25)' }}>
                👨‍🏫 Teacher: {currentTeacherName}
              </span>
            )}
          </div>
          {role === 'teacher' && (
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Logged in as <strong>{currentTeacherName}</strong> &bull; Assigned Class: <strong>{currentTeacherClass}</strong> &bull; Subject: <strong>{currentTeacherSubject}</strong>
            </p>
          )}
        </div>
        <div id="section-actions">
          {activeTab === 'attendance-management' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() =>
                setFeedback({
                  title: 'Attendance Recorded',
                  body: 'Daily attendance logs have been recorded and synced with campus register.'
                })
              }
            >
              Submit Attendance
            </button>
          )}
          {(activeTab === 'school-announcements' || activeTab === 'announcements' || activeTab === 'receive-announcements') && (role === 'principal' || role === 'teacher' || role === 'schooladmin') && (
            <button className="btn btn-primary btn-sm" onClick={() => setIsAnnouncementOpen(true)}>
              + Post Announcement
            </button>
          )}
        </div>
      </div>

      <div id="portal-content">
        
        
        
        
        {['principal-services-tab', 'teacher-services-tab', 'student-services-tab', 'parent-services-tab'].includes(activeTab) && (() => {
          const currentStore = getPortalData();
          const masterServices = (currentStore.services || [
            { id: 'SRV-01', name: 'Coding for Kids', icon: '', category: 'Technology', status: 'Active', cost: '0/yr', description: 'Interactive Python, Scratch block coding, and basic algorithmic thinking for students.', visibleRoles: ['schooladmin', 'teacher', 'student'] },
            { id: 'SRV-02', name: 'Chess Academy', icon: '♟', category: 'Mind Sports', status: 'Active', cost: '0/yr', description: 'Grandmaster tactics, opening strategies, and tournament training.', visibleRoles: ['schooladmin', 'principal', 'teacher', 'student', 'parent'] },
            { id: 'SRV-03', name: 'Robotics', icon: '', category: 'STEM', status: 'Active', cost: '0/yr', description: 'Arduino, sensor kits, circuit building and autonomous robot design.', visibleRoles: ['schooladmin', 'teacher', 'student'] },
            { id: 'SRV-04', name: 'Drawing & Art', icon: '', category: 'Creative Arts', status: 'Active', cost: '0/yr', description: 'Watercolors, canvas painting, sketch portraiture and digital design.', visibleRoles: ['schooladmin', 'student', 'parent'] },
            { id: 'SRV-05', name: 'Spoken English', icon: '', category: 'Communication', status: 'Active', cost: '0/yr', description: 'Vocabulary building, public speaking, pronunciation and phonics.', visibleRoles: ['schooladmin', 'principal', 'teacher', 'student', 'parent'] },
            { id: 'SRV-06', name: 'Abacus & Vedic Maths', icon: '', category: 'Mathematics', status: 'Active', cost: '0/yr', description: 'Fast mental calculation techniques, memory retention, and number speed.', visibleRoles: ['schooladmin', 'teacher', 'student', 'parent'] },
            { id: 'SRV-07', name: 'Dance & Music', icon: '', category: 'Performing Arts', status: 'Active', cost: '0/yr', description: 'Classical & contemporary dance, vocal music, keyboard and guitar lessons.', visibleRoles: ['schooladmin', 'student', 'parent'] },
            { id: 'SRV-08', name: 'Sports & Fitness', icon: '', category: 'Athletics', status: 'Active', cost: '0/yr', description: 'Football, basketball, athletics coaching, yoga and physical agility.', visibleRoles: ['schooladmin', 'principal', 'teacher', 'student', 'parent'] },
          ]).map((s) => ({ ...s, cost: '0/yr' }));

          
          const sId = user?.schoolId || 'SCHOOL002';
          const allAssignments = currentStore.schoolServiceAssignments && currentStore.schoolServiceAssignments.length > 0
            ? currentStore.schoolServiceAssignments
            : [
                { id: 'SSA-01', serviceId: 'SRV-01', serviceName: 'Coding for Kids', schoolId: 'SCHOOL002', status: 'Active', portalAccess: true, visibleRoles: ['student', 'teacher', 'parent', 'principal', 'schooladmin'] },
                { id: 'SSA-02', serviceId: 'SRV-02', serviceName: 'Chess Academy', schoolId: 'SCHOOL002', status: 'Active', portalAccess: true, visibleRoles: ['student', 'teacher', 'parent', 'principal', 'schooladmin'] },
                { id: 'SSA-03', serviceId: 'SRV-03', serviceName: 'Robotics', schoolId: 'SCHOOL002', status: 'Active', portalAccess: true, visibleRoles: ['student', 'teacher', 'schooladmin'] },
                { id: 'SSA-04', serviceId: 'SRV-04', serviceName: 'Drawing & Art', schoolId: 'SCHOOL001', status: 'Active', portalAccess: true, visibleRoles: ['student', 'parent', 'schooladmin'] },
                { id: 'SSA-05', serviceId: 'SRV-05', serviceName: 'Spoken English', schoolId: 'SCHOOL001', status: 'Inactive', portalAccess: false, visibleRoles: ['student', 'teacher', 'parent', 'principal', 'schooladmin'] },
                { id: 'SSA-06', serviceId: 'SRV-06', serviceName: 'Abacus & Vedic Maths', schoolId: 'SCHOOL003', status: 'Active', portalAccess: true, visibleRoles: ['student', 'teacher', 'parent', 'schooladmin'] },
              ];

          const storeAssignments = allAssignments.filter(
            (a) => (!sId || a.schoolId === sId || a.schoolId === 'ALL')
          );

          const visibleServices = masterServices.filter((srv) => {
            if (storeAssignments.length > 0) {
              const assign = storeAssignments.find((a) => a.serviceId === srv.id || (a.serviceName && a.serviceName.toLowerCase() === srv.name.toLowerCase()));
              if (!assign) return false;
              if (assign.status === 'Inactive') return false;
              if (assign.portalAccess === false) return false;
              const allowed = (assign.visibleRoles || ['student', 'teacher', 'parent', 'principal', 'schooladmin']).map((r) => r.toLowerCase());
              return allowed.includes(role.toLowerCase());
            } else {
              if (srv.status === 'Inactive') return false;
              const allowed = (srv.visibleRoles || ['schooladmin', 'teacher', 'student']).map((r) => r.toLowerCase());
              return allowed.includes(role.toLowerCase());
            }
          });

          return (
            <div>
              <div style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                color: '#ffffff',
                padding: '18px 22px',
                borderRadius: '12px',
                marginBottom: '20px',
                boxShadow: '0 4px 12px rgba(30, 58, 138, 0.15)'
              }}>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: 0.85, fontWeight: 700 }}>
                  Active Campus Services Authorized by Super Admin
                </div>
                <h3 style={{ margin: '4px 0', fontSize: '1.25rem', color: '#ffffff', fontWeight: 800 }}>
                  Enrichment & Extracurricular Activities ({visibleServices.length} Programs)
                </h3>
                <div style={{ fontSize: '0.86rem', opacity: 0.9 }}>
                  These services have been made visible to the <strong>{role.toUpperCase()}</strong> portal. You can interact, practice, and explore live labs below.
                </div>
              </div>

              {visibleServices.length === 0 ? (
                <div style={{
                  background: '#f8fafc',
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: '14px',
                  padding: '50px 20px',
                  textAlign: 'center',
                  color: '#64748b'
                }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🔒</div>
                  <h4 style={{ margin: '0 0 8px', color: '#0f172a', fontWeight: 800, fontSize: '1.15rem' }}>
                    No Active Services Available for {role.toUpperCase()} Portal
                  </h4>
                  <p style={{ fontSize: '0.88rem', maxWidth: '480px', margin: '0 auto', lineHeight: '1.6' }}>
                    Portal access for campus services has been turned OFF or restricted for your role by the Super Administrator.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '18px' }}>
                  {visibleServices.map((srv) => (
                    <div
                      key={srv.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '12px',
                            background: '#eff6ff',
                            border: '1px solid #dbeafe',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.5rem'
                          }}>
                            {srv.icon || ''}
                          </div>
                          <span className="badge badge-success">Enrolled & Active</span>
                        </div>

                        <h4 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 800, color: '#1e3a8a' }}>
                          {srv.name}
                        </h4>
                        <div style={{ fontSize: '0.76rem', color: '#4f46e5', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                          {srv.category}
                        </div>
                        <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.45, margin: '0 0 16px' }}>
                          {srv.description}
                        </p>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setActivePlayService(srv)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            background: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: '0 2px 4px rgba(37,99,235,0.25)'
                          }}
                        >
                          <span>▶</span> Open & Practice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        
        
        
        
        
        {role === 'principal' && activeTab === 'attendance-reports' && (() => {
          const selDateObj = new Date(selectedAttendanceDate);
          const isSunday = selDateObj.getDay() === 0;
          const formattedDateStr = selDateObj.toLocaleDateString('en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });

          
          const auditDateStr = selectedAttendanceDate; // YYYY-MM-DD
          
          // Gather all distinct classes dynamically from school classes and enrolled students
          const dynamicClassesMap = new Map();
          (data.classes || []).forEach((c) => {
            const name = c.name || c.className || c.grade || '';
            if (name) {
              dynamicClassesMap.set(name.toLowerCase().trim(), {
                cls: name,
                section: c.section || 'A',
                stream: c.stream || c.academicTrack || 'General / Academic',
                teacher: c.classTeacher || c.teacher || 'Assigned Teacher',
                room: c.room || c.roomNo || 'Campus Wing',
              });
            }
          });
          (data.students || []).forEach((s) => {
            const cls = (s.class || '').trim();
            if (cls && !dynamicClassesMap.has(cls.toLowerCase())) {
              dynamicClassesMap.set(cls.toLowerCase(), {
                cls: cls,
                section: s.section || 'A',
                stream: 'Secondary / Senior',
                teacher: 'Class Teacher',
                room: 'Main Wing',
              });
            }
          });

          const defaultFallbackClasses = [
            { cls: 'Grade 10-A', section: 'A', stream: 'General / CBSE', teacher: 'Mrs. Priya Krishnan', room: 'Room 201' },
            { cls: 'Grade 10-B', section: 'B', stream: 'General / CBSE', teacher: 'Mr. Ramanathan K.', room: 'Room 202' },
            { cls: 'Grade 11-A', section: 'A', stream: 'Science (Bio-Maths)', teacher: 'Dr. Anandhi Rajan', room: 'Science Block 101' },
            { cls: 'Grade 11-B', section: 'B', stream: 'Commerce & Accounts', teacher: 'Mrs. Jayanthi S.', room: 'Room 304' },
            { cls: 'Grade 12-A', section: 'A', stream: 'Science (Computer)', teacher: 'Mr. Vijay Ananth', room: 'Lab 2' },
            { cls: 'Grade 12-B', section: 'B', stream: 'Commerce & Economics', teacher: 'Mrs. Chitra Devi', room: 'Room 306' },
            { cls: 'Grade 9-A', section: 'A', stream: 'Secondary', teacher: 'Mrs. Selvi Murugan', room: 'Room 105' },
            { cls: 'Grade 9-B', section: 'B', stream: 'Secondary', teacher: 'Mr. V. Balaji', room: 'Room 106' },
            { cls: 'Grade 8-A', section: 'A', stream: 'Middle School', teacher: 'Ms. Meena Kumari', room: 'Room 101' },
            { cls: 'Grade 8-B', section: 'B', stream: 'Middle School', teacher: 'Ms. K. Suganthi', room: 'Room 102' },
            { cls: 'Grade 7-A', section: 'A', stream: 'Middle School', teacher: 'Mrs. Lakshmi Narayanan', room: 'Room G-3' },
            { cls: 'Grade 6-A', section: 'A', stream: 'Upper Primary', teacher: 'Mr. K. Parthiban', room: 'Room G-1' },
          ];

          const schoolClasses = dynamicClassesMap.size > 0
            ? Array.from(dynamicClassesMap.values())
            : defaultFallbackClasses;

          const isClassMatch = (c1, c2) => {
            if (!c1 || !c2) return false;
            const norm1 = String(c1).toLowerCase().replace(/[^a-z0-9]/g, '');
            const norm2 = String(c2).toLowerCase().replace(/[^a-z0-9]/g, '');
            return norm1 === norm2 || norm1.includes(norm2) || norm2.includes(norm1);
          };

          const processedClasses = schoolClasses.map((item) => {
            const classStudents = (data.students || []).filter((s) => isClassMatch(s.class, item.cls));
            const total = classStudents.length > 0 ? classStudents.length : 35;

            if (isSunday) {
              return { ...item, total, present: 0, absent: 0, pct: '0%', status: 'Sunday Holiday', isLogged: false, log: null, classStudents };
            }

            // Look for matching teacher attendance log for selected date
            const log = (data.attendanceLogs || []).find(
              (l) => l.date === auditDateStr && isClassMatch(l.className, item.cls)
            );

            if (log && log.records) {
              let present = 0;
              let absent = 0;
              if (classStudents.length > 0) {
                classStudents.forEach((st) => {
                  if (log.records[st.roll] === 'absent') {
                    absent++;
                  } else {
                    present++;
                  }
                });
              } else {
                const recVals = Object.values(log.records);
                present = recVals.filter((v) => v === 'present').length;
                absent = recVals.filter((v) => v === 'absent').length;
              }
              const effTotal = (present + absent) || total;
              const pct = effTotal > 0 ? ((present / effTotal) * 100).toFixed(1) + '%' : '100.0%';
              const status = `✓ Logged by ${log.markedBy || 'Teacher'}`;
              return { ...item, total: effTotal, present, absent, pct, status, isLogged: true, log, classStudents };
            }

            return {
              ...item,
              total,
              present: '—',
              absent: '—',
              pct: '—',
              status: '⏳ Pending Submission',
              isLogged: false,
              log: null,
              classStudents,
            };
          });

          const loggedClasses = processedClasses.filter((c) => c.isLogged);
          const totalAll = processedClasses.reduce((s, c) => s + (typeof c.total === 'number' ? c.total : 0), 0);
          const loggedStudentsTotal = loggedClasses.reduce((s, c) => s + (typeof c.total === 'number' ? c.total : 0), 0);
          const presentAll = isSunday ? 0 : loggedClasses.reduce((s, c) => s + (typeof c.present === 'number' ? c.present : 0), 0);
          const absentAll = isSunday ? 0 : loggedClasses.reduce((s, c) => s + (typeof c.absent === 'number' ? c.absent : 0), 0);
          const avgRate = isSunday
            ? '0.0%'
            : loggedStudentsTotal > 0
            ? ((presentAll / loggedStudentsTotal) * 100).toFixed(1) + '%'
            : '—';

          return (
            <div>
              
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '16px 20px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  marginBottom: '20px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#1e293b', fontWeight: 800 }}>
                     Campus Attendance Reports — Class & Section Directory
                  </h3>
                  <p style={{ margin: '3px 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                    Select date to audit daily registers &bull; Click any class to view student-wise attendance
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
                    Audit Date:
                  </label>
                  <input
                    type="date"
                    value={selectedAttendanceDate}
                    onChange={(e) => setSelectedAttendanceDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    style={{
                      padding: '7px 12px',
                      border: '1.5px solid #2563eb',
                      borderRadius: '8px',
                      fontWeight: 700,
                      color: '#1e3a8a',
                      background: '#eff6ff',
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedAttendanceDate(new Date().toISOString().split('T')[0])}
                  >
                    Today
                  </button>
                </div>
              </div>

              
              <div className="grid-4" style={{ marginBottom: '22px' }}>
                <div className="portal-card" style={{ borderLeftColor: '#3b82f6', padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Total Registered Classes</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1e3a8a', margin: '4px 0' }}>{processedClasses.length} Sections</div>
                  <span style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600 }}>{totalAll} Total Students Enrolled</span>
                </div>

                <div className="portal-card" style={{ borderLeftColor: '#10b981', padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Overall Attendance %</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#047857', margin: '4px 0' }}>{avgRate}</div>
                  <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
                    {presentAll} Present ({loggedClasses.length} of {processedClasses.length} classes logged)
                  </span>
                </div>

                <div className="portal-card" style={{ borderLeftColor: '#f59e0b', padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Absentees Count</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#b45309', margin: '4px 0' }}>{absentAll} Students</div>
                  <span style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>
                    {absentAll > 0 ? `${absentAll} Absent marked by teachers` : 'Zero Absentees Reported'}
                  </span>
                </div>

                <div className="portal-card" style={{ borderLeftColor: '#8b5cf6', padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Register Status</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6d28d9', margin: '6px 0' }}>
                    {loggedClasses.length} / {processedClasses.length}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: loggedClasses.length === processedClasses.length ? '#16a34a' : '#7c3aed', fontWeight: 600 }}>
                    {loggedClasses.length === processedClasses.length ? '✓ All Classes Submitted' : `${processedClasses.length - loggedClasses.length} Classes Pending Entry`}
                  </span>
                </div>
              </div>

              
              <div className="portal-card" style={{ borderLeftColor: '#2563eb', padding: '20px' }}>
                <div className="portal-card-header" style={{ marginBottom: '14px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                  <div>
                    <span className="portal-card-title" style={{ fontSize: '1.05rem' }}>
                       Class-Wise Attendance Roster ({formattedDateStr})
                    </span>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                      Click on any class name or the <strong>"View Attendance &rarr;"</strong> button to open student-by-student roll call
                    </div>
                  </div>
                  <span className="badge badge-primary">Interactive Directory</span>
                </div>

                <div className="table-responsive">
                  <table className="sa-schools-table">
                    <thead>
                      <tr>
                        <th>Class & Section</th>
                        <th>Stream / Academic Level</th>
                        <th>Class Teacher</th>
                        <th>Room</th>
                        <th style={{ textAlign: 'center' }}>Total</th>
                        <th style={{ textAlign: 'center' }}>Present</th>
                        <th style={{ textAlign: 'center' }}>Absent</th>
                        <th style={{ textAlign: 'center' }}>Rate</th>
                        <th style={{ textAlign: 'center' }}>Status</th>
                        <th style={{ textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {processedClasses.map((item) => (
                        <tr
                          key={item.cls}
                          style={{ cursor: 'pointer', transition: 'background 0.15s ease' }}
                          onClick={() => setAttendanceClassModal({ ...item, date: formattedDateStr })}
                          title={`Click to view student attendance for ${item.cls}`}
                        >
                          <td data-label="Class & Section">
                            <strong style={{ color: '#1e40af', fontSize: '0.94rem' }}>{item.cls}</strong>
                          </td>
                          <td data-label="Stream / Level">
                            <span style={{ fontSize: '0.82rem', color: '#475569' }}>{item.stream}</span>
                          </td>
                          <td data-label="Class Teacher">
                            <strong>{item.teacher}</strong>
                          </td>
                          <td data-label="Room">
                            <code>{item.room}</code>
                          </td>
                          <td data-label="Total" style={{ textAlign: 'center' }}>
                            <strong>{item.total}</strong>
                          </td>
                          <td data-label="Present" style={{ textAlign: 'center' }}>
                            <span style={{ color: '#16a34a', fontWeight: 800 }}>{item.present}</span>
                          </td>
                          <td data-label="Absent" style={{ textAlign: 'center' }}>
                            <span style={{ color: item.absent > 0 ? '#dc2626' : '#94a3b8', fontWeight: 800 }}>
                              {item.absent}
                            </span>
                          </td>
                          <td data-label="Rate" style={{ textAlign: 'center' }}>
                            <span
                              className={`badge ${
                                isSunday
                                  ? 'badge-warning'
                                  : parseFloat(item.pct) >= 97
                                  ? 'badge-success'
                                  : parseFloat(item.pct) >= 94
                                  ? 'badge-primary'
                                  : 'badge-warning'
                              }`}
                            >
                              {item.pct}
                            </span>
                          </td>
                          <td data-label="Status" style={{ textAlign: 'center' }}>
                            <span
                              style={{
                                fontSize: '0.78rem',
                                color: item.status.includes('Top') ? '#16a34a' : item.status === 'Normal' ? '#2563eb' : '#d97706',
                                fontWeight: 700,
                              }}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td data-label="Action" style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{
                                padding: '4px 10px',
                                fontSize: '0.75rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                color: '#2563eb',
                                borderColor: '#93c5fd',
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setAttendanceClassModal({ ...item, date: formattedDateStr });
                              }}
                            >
                              <span>View Attendance</span>
                              <span>&rarr;</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        
        {role === 'principal' && (activeTab === 'dashboard-analytics' || activeTab === 'academic-performance') && (
          <div>
            
            <div className="grid-3" style={{ marginBottom: '24px' }}>
              
              <div
                className="portal-card clickable-card"
                style={{
                  borderLeftColor: '#f59e0b',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '18px 20px',
                  background: '#ffffff',
                }}
                title="Click to view faculty duty and leave roster"
                onClick={() => setAnalyticsModal('staff')}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>
                      Total Teaching Staff
                    </span>
                    <span style={{ fontSize: '1.25rem' }}></span>
                  </div>
                  {(() => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    const allLeaves = (staffLeaves && staffLeaves.length > 0) ? staffLeaves : (getPortalData()?.staffLeaves || []);
                    const totalT = (data.teachers && data.teachers.length > 0) ? data.teachers.length : 8;
                    const teachersList = (data.teachers && data.teachers.length > 0) ? data.teachers : [
                      { name: 'Mrs. Priya Krishnan' }, { name: 'Dr. Anandhi Rajan' }, { name: 'Mr. Vijay Ananth' }, { name: 'Mrs. Selvi Murugan' },
                      { name: 'Mr. Ramanathan K.' }, { name: 'Mrs. Jayanthi S.' }, { name: 'Ms. K. Suganthi' }, { name: 'Mr. V. Balaji' }
                    ];
                    const onLeaveToday = teachersList.filter((t) => getStaffLeaveOnDate(t.name, todayStr, allLeaves) || t.status === 'On Leave').length;
                    const onDutyToday = Math.max(0, totalT - onLeaveToday);

                    return (
                      <>
                        <div style={{ fontSize: '2rem', fontWeight: 800, color: '#b45309', margin: '8px 0 4px 0', lineHeight: 1.1 }}>
                          {totalT}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
                          {onDutyToday} On Duty &bull; {onLeaveToday} On Leave
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#d97706' }}>
                    View Faculty Roster
                  </span>
                  <span
                    style={{
                      background: '#fffbeb',
                      color: '#d97706',
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    &rarr;
                  </span>
                </div>
              </div>

              
              <div
                className="portal-card clickable-card"
                style={{
                  borderLeftColor: '#06b6d4',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '18px 20px',
                  background: '#ffffff',
                }}
                title="Click to view non-teaching & administrative staff roster"
                onClick={() => setAnalyticsModal('non-teaching')}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>
                      Non-Teaching Staff
                    </span>
                    <span style={{ fontSize: '1.25rem' }}></span>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0e7490', margin: '8px 0 4px 0', lineHeight: 1.1 }}>
                    {data.nonTeachingStaff?.length || 8}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 600 }}>
                    {(data.nonTeachingStaff?.filter(s => s.status === 'On Duty')?.length || 7)} Active Today &bull; 1 Leave
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0891b2' }}>
                    View Non-Teaching Roster
                  </span>
                  <span
                    style={{
                      background: '#ecfeff',
                      color: '#0891b2',
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    &rarr;
                  </span>
                </div>
              </div>

              
              <div
                className="portal-card clickable-card"
                style={{
                  borderLeftColor: '#ec4899',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '18px 20px',
                  background: '#ffffff',
                }}
                title="Click to view daily school operations & task pipeline"
                onClick={() => setAnalyticsModal('operations-works')}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>
                      Total Works & Tasks
                    </span>
                    <span style={{ fontSize: '1.25rem' }}></span>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#be185d', margin: '8px 0 4px 0', lineHeight: 1.1 }}>
                    {data.operationsWorks?.length || 8}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#db2777', fontWeight: 600 }}>
                    {(data.operationsWorks?.filter(w => w.status === 'Completed')?.length || 4)} Completed &bull; {(data.operationsWorks?.filter(w => w.status === 'In Progress')?.length || 3)} In Progress
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#db2777' }}>
                    View Works Log
                  </span>
                  <span
                    style={{
                      background: '#fdf2f8',
                      color: '#db2777',
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    &rarr;
                  </span>
                </div>
              </div>

              {/* Card 4: Fee Collection & Dues */}
              {(() => {
                const totalPaidAmt = feeRecords.reduce((acc, r) => {
                  const num = parseInt(String(r.paid || '0').replace(/[^0-9]/g, ''), 10) || 0;
                  return acc + num;
                }, 0);
                const totalDueAmt = feeRecords.reduce((acc, r) => {
                  const num = parseInt(String(r.due || '0').replace(/[^0-9]/g, ''), 10) || 0;
                  return acc + num;
                }, 0);
                const pendingFeeCount = feeRecords.filter((r) => r.status !== 'PAID').length;

                return (
                  <div
                    className="portal-card clickable-card"
                    style={{
                      borderLeftColor: '#059669',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      padding: '18px 20px',
                      background: '#ffffff',
                    }}
                    title="Click to view fee collection register & pending dues"
                    onClick={() => setActiveTab && setActiveTab('fee-collection-tracker')}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>
                          Fee Collection & Dues
                        </span>
                        <span style={{ fontSize: '1.25rem' }}>💰</span>
                      </div>
                      <div style={{ fontSize: '2rem', fontWeight: 800, color: '#059669', margin: '8px 0 4px 0', lineHeight: 1.1 }}>
                        ₹{totalPaidAmt.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: totalDueAmt > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>
                        ₹{totalDueAmt.toLocaleString('en-IN')} Outstanding Dues &bull; {pendingFeeCount} Pending
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: '16px',
                        paddingTop: '12px',
                        borderTop: '1px solid #f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669' }}>
                        View Fee Register
                      </span>
                      <span
                        style={{
                          background: '#ecfdf5',
                          color: '#059669',
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                        }}
                      >
                        &rarr;
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            
            <div style={{ marginBottom: '24px' }}>
              <div className="portal-card" style={{ borderLeftColor: '#1e3a8a', background: '#ffffff', padding: '20px' }}>
                <div className="portal-card-header" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '12px', marginBottom: '16px' }}>
                  <span className="portal-card-title" style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                     Academic Performance & Grading Distribution
                  </span>
                  <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>Term 2 Exam Review</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: '#1e293b' }}>Distinction / Grade A+ (85% - 100%)</span>
                      <strong style={{ color: '#16a34a' }}>148 Students (38%)</strong>
                    </div>
                    <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ width: '38%', height: '100%', background: '#16a34a', borderRadius: '5px' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: '#1e293b' }}>First Class / Grade A (70% - 84%)</span>
                      <strong style={{ color: '#2563eb' }}>186 Students (48%)</strong>
                    </div>
                    <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ width: '48%', height: '100%', background: '#2563eb', borderRadius: '5px' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: '#1e293b' }}>Second Class / Grade B (50% - 69%)</span>
                      <strong style={{ color: '#f59e0b' }}>42 Students (11%)</strong>
                    </div>
                    <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ width: '11%', height: '100%', background: '#f59e0b', borderRadius: '5px' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: '#1e293b' }}>Remedial Coaching Needed (&lt; 50%)</span>
                      <strong style={{ color: '#ef4444' }}>12 Students (3%)</strong>
                    </div>
                    <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ width: '3%', height: '100%', background: '#ef4444', borderRadius: '5px' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            
            <div className="portal-card" style={{ borderLeftColor: '#6366f1' }}>
              <div className="portal-card-header">
                <div>
                  <span className="portal-card-title" style={{ fontSize: '1.05rem' }}>
                     Grade-Wise Academic & Attendance Operational Summary
                  </span>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                    Real-time compilation across all sections for Principal review
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span className="badge badge-info">Term 2 Academic Session</span>
                </div>
              </div>

              <div className="table-responsive" style={{ marginTop: '12px' }}>
                <table className="sa-schools-table">
                  <thead>
                    <tr>
                      <th>Class & Section</th>
                      <th>Class Teacher</th>
                      <th>Total Enrolled</th>
                      <th>Today's Present</th>
                      <th>Attendance Rate</th>
                      <th>Average Exam Score</th>
                      <th>Academic Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td data-label="Class & Section"><strong>Grade 10-A</strong></td>
                      <td data-label="Class Teacher">Mrs. Priya Krishnan</td>
                      <td data-label="Total Enrolled">38</td>
                      <td data-label="Today's Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>36</span></td>
                      <td data-label="Attendance Rate"><span className="badge badge-success">94.7%</span></td>
                      <td data-label="Average Exam Score"><strong>88.4%</strong></td>
                      <td data-label="Academic Status"><span className="badge badge-success">Distinction Batch</span></td>
                    </tr>
                    <tr>
                      <td data-label="Class & Section"><strong>Grade 11-B</strong></td>
                      <td data-label="Class Teacher">Dr. Anandhi Rajan</td>
                      <td data-label="Total Enrolled">40</td>
                      <td data-label="Today's Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>39</span></td>
                      <td data-label="Attendance Rate"><span className="badge badge-success">97.5%</span></td>
                      <td data-label="Average Exam Score"><strong>84.2%</strong></td>
                      <td data-label="Academic Status"><span className="badge badge-success">Excellent</span></td>
                    </tr>
                    <tr>
                      <td data-label="Class & Section"><strong>Grade 9-A</strong></td>
                      <td data-label="Class Teacher">Mrs. Selvi Murugan</td>
                      <td data-label="Total Enrolled">36</td>
                      <td data-label="Today's Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>34</span></td>
                      <td data-label="Attendance Rate"><span className="badge badge-success">94.4%</span></td>
                      <td data-label="Average Exam Score"><strong>81.5%</strong></td>
                      <td data-label="Academic Status"><span className="badge badge-info">Good</span></td>
                    </tr>
                    <tr>
                      <td data-label="Class & Section"><strong>Grade 12-A</strong></td>
                      <td data-label="Class Teacher">Mr. Vijay Ananth</td>
                      <td data-label="Total Enrolled">42</td>
                      <td data-label="Today's Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>41</span></td>
                      <td data-label="Attendance Rate"><span className="badge badge-success">97.6%</span></td>
                      <td data-label="Average Exam Score"><strong>91.0%</strong></td>
                      <td data-label="Academic Status"><span className="badge badge-success">Board Exam Focus</span></td>
                    </tr>
                    <tr>
                      <td data-label="Class & Section"><strong>Grade 8-B</strong></td>
                      <td data-label="Class Teacher">Ms. K. Suganthi</td>
                      <td data-label="Total Enrolled">35</td>
                      <td data-label="Today's Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>33</span></td>
                      <td data-label="Attendance Rate"><span className="badge badge-warning">94.2%</span></td>
                      <td data-label="Average Exam Score"><strong>79.8%</strong></td>
                      <td data-label="Academic Status"><span className="badge badge-info">Normal</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        
        
        
        {(role === 'principal' || role === 'teacher') && activeTab === 'fee-collection-tracker' && (
          <div>
            
            {(() => {
              const recordsForRole = role === 'teacher'
                ? feeRecords.filter((r) => isClassMatch(r.class, currentTeacherClass) || isClassMatch(r.class, teacherSelectedClass))
                : feeRecords;

              const totalCollected = recordsForRole.reduce((acc, r) => {
                const num = parseInt(String(r.paid || '0').replace(/[^0-9]/g, ''), 10) || 0;
                return acc + num;
              }, 0);

              const totalPending = recordsForRole.reduce((acc, r) => {
                const num = parseInt(String(r.due || '0').replace(/[^0-9]/g, ''), 10) || 0;
                return acc + num;
              }, 0);

              const pendingCount = role === 'teacher'
                ? recordsForRole.filter((r) => r.status !== 'PAID').length
                : feeRecords.filter((r) => r.status !== 'PAID').length;

              const paidCount = recordsForRole.filter(r => r.status === 'PAID').length;
              const totalBilled = totalCollected + totalPending;
              const collectionRate = totalBilled > 0 ? ((totalCollected / totalBilled) * 100).toFixed(1) : '0.0';

              const availableFeeClasses = Array.from(
                new Set([
                  ...(data.classes || []).map((c) => c.name),
                  ...(data.students || []).map((s) => s.class),
                  ...feeRecords.map((r) => r.class)
                ].filter(Boolean))
              ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                  {role !== 'teacher' && (
                    <div style={{
                      background: 'linear-gradient(135deg, #065f46 0%, #059669 100%)',
                      color: '#ffffff',
                      borderRadius: '16px',
                      padding: '22px 24px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '18px',
                      boxShadow: '0 8px 20px rgba(5, 150, 105, 0.18)',
                      border: '1px solid #10b981'
                    }}>
                      <div style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '14px',
                        background: 'rgba(255, 255, 255, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.8rem',
                        fontWeight: 900,
                        backdropFilter: 'blur(4px)'
                      }}>
                        ₹
                      </div>
                      <div>
                        <div style={{ fontSize: '0.82rem', opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                          Total Fees Collected
                        </div>
                        <div style={{ fontSize: '2rem', fontWeight: 900, margin: '2px 0 4px', letterSpacing: '-0.5px' }}>
                          ₹{totalCollected.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.78rem', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span>{paidCount} Payments Cleared</span> &bull; <span>Collection Rate: {collectionRate}%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  
                  <div style={{
                    background: 'linear-gradient(135deg, #991b1b 0%, #dc2626 100%)',
                    color: '#ffffff',
                    borderRadius: '16px',
                    padding: '22px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '18px',
                    boxShadow: '0 8px 20px rgba(220, 38, 38, 0.18)',
                    border: '1px solid #ef4444'
                  }}>
                    <div style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '14px',
                      background: 'rgba(255, 255, 255, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.8rem',
                      fontWeight: 900,
                      backdropFilter: 'blur(4px)'
                    }}>
                      ₹
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                        {role === 'teacher' ? `${currentTeacherClass} - Pending Fees` : 'Total Outstanding Dues'}
                      </div>
                      <div style={{ fontSize: '2rem', fontWeight: 900, margin: '2px 0 4px', letterSpacing: '-0.5px' }}>
                        ₹{totalPending.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.78rem', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>{pendingCount} Students with Pending Fees</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            
            <div className="sa-schools-header-bar" style={{ display: 'flex', gap: '14px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: '16px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                
                <div style={{ position: 'relative', minWidth: '240px' }}>
                  <input
                    type="text"
                    value={feeSearch}
                    onChange={(e) => setFeeSearch(e.target.value)}
                    placeholder="Search by student, roll no, parent..."
                    style={{
                      width: '100%',
                      padding: '9px 12px 9px 36px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#0f172a',
                      fontSize: '0.88rem',
                      fontWeight: 500,
                      outline: 'none',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.04)'
                    }}
                  />
                  <span style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', opacity: 0.6, fontSize: '0.95rem' }}>
                    
                  </span>
                  {feeSearch && (
                    <button
                      type="button"
                      onClick={() => setFeeSearch('')}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#64748b',
                        fontSize: '0.9rem',
                        fontWeight: 'bold',
                        padding: '2px'
                      }}
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                
                {role === 'teacher' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>My Class:</span>
                    <select
                      className="sa-filter-select"
                      value={teacherSelectedClass || (teacherClasses[0]?.name) || currentTeacherClass}
                      onChange={(e) => setTeacherSelectedClass(e.target.value)}
                      style={{ minWidth: '150px' }}
                    >
                      {teacherClasses.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} (Class In-Charge)
                        </option>
                      ))}
                      {schoolClasses
                        .filter((sc) => !teacherClasses.some((tc) => isClassMatch(tc.name, sc)))
                        .map((sc) => (
                          <option key={sc} value={sc}>
                            {sc}
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Class:</span>
                    {(() => {
                      const availableFeeClasses = Array.from(
                        new Set([
                          ...(data.classes || []).map((c) => c.name),
                          ...(data.students || []).map((s) => s.class),
                          ...feeRecords.map((r) => r.class)
                        ].filter(Boolean))
                      ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

                      return (
                        <select
                          className="sa-filter-select"
                          value={feeClassFilter}
                          onChange={(e) => setFeeClassFilter(e.target.value)}
                          style={{ minWidth: '160px' }}
                        >
                          <option value="All">All Classes ({availableFeeClasses.length} Sections)</option>
                          {availableFeeClasses.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls}
                            </option>
                          ))}
                        </select>
                      );
                    })()}
                  </div>
                )}
              </div>

              
              <div className="sa-toolbar-right" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    try {
                      const listToExport = feeRecords
                        .filter((r) => {
                          if (role === 'teacher') {
                            return (isClassMatch(r.class, currentTeacherClass) || isClassMatch(r.class, teacherSelectedClass)) && r.status !== 'PAID';
                          }
                          return feeClassFilter === 'All' || isClassMatch(r.class, feeClassFilter);
                        });

                      const exportData = listToExport.map((r) => ({
                        'Roll No': r.roll,
                        'Student Name': r.name,
                        'Class': r.class,
                        'Parent / Guardian': r.parent,
                        'Phone Number': r.phone,
                        'Pending Fee': r.due,
                        'Fee Status': r.status,
                      }));
                      const worksheet = XLSX.utils.json_to_sheet(exportData);
                      const workbook = XLSX.utils.book_new();
                      XLSX.utils.book_append_sheet(workbook, worksheet, 'Pending Fees');
                      XLSX.writeFile(workbook, `Pending_Fees_${new Date().toISOString().slice(0, 10)}.xlsx`);
                    } catch (err) {
                      console.error('Error exporting fee excel:', err);
                    }
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  title="Download pending fee report as Excel"
                >
                  Export Pending Fees
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ borderColor: '#25D366', color: '#128C7E', fontWeight: 600 }}
                  onClick={() => {
                    const listToRemind = feeRecords.filter((r) => {
                      if (role === 'teacher') {
                        return isClassMatch(r.class, currentTeacherClass) || isClassMatch(r.class, teacherSelectedClass);
                      }
                      return r.status !== 'PAID';
                    });
                    alert(`Bulk WhatsApp dispatched to ${listToRemind.length} parents with pending fee reminders.`);
                  }}
                >
                  Bulk WhatsApp
                </button>
              </div>
            </div>

            
            <div className="table-responsive">
              <table className="sa-schools-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: '85px' }}>Roll No</th>
                    <th style={{ minWidth: '160px' }}>Student Name</th>
                    <th style={{ minWidth: '110px' }}>Class</th>
                    <th style={{ minWidth: '150px' }}>Parent / Guardian</th>
                    <th style={{ minWidth: '110px' }}>Pending Fee</th>
                    <th style={{ minWidth: '110px', textAlign: 'center' }}>Fee Status</th>
                    <th style={{ minWidth: '180px', textAlign: 'center' }}>Reminder Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {feeRecords
                    .filter((r) => {
                      if (role === 'teacher') {
                        return isClassMatch(r.class, currentTeacherClass) || isClassMatch(r.class, teacherSelectedClass);
                      }
                      return feeClassFilter === 'All' || isClassMatch(r.class, feeClassFilter);
                    })
                    .filter((r) => {
                      if (!feeSearch) return true;
                      const q = feeSearch.toLowerCase();
                      return (
                        (r.name && r.name.toLowerCase().includes(q)) ||
                        (r.roll && r.roll.toLowerCase().includes(q)) ||
                        (r.parent && r.parent.toLowerCase().includes(q)) ||
                        (r.phone && r.phone.toLowerCase().includes(q)) ||
                        (r.class && r.class.toLowerCase().includes(q))
                      );
                    })
                    .map((r) => (
                      <tr key={r.id}>
                        <td data-label="Roll No"><code>{r.roll}</code></td>
                        <td data-label="Student Name"><strong>{r.name}</strong></td>
                        <td data-label="Class"><span className="badge badge-info">{r.class}</span></td>
                        <td data-label="Parent">
                          <div className="school-meta-line">
                            <strong>{r.parent}</strong>
                            <small>{r.phone}</small>
                          </div>
                        </td>
                        <td data-label="Pending Fee" style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.96rem' }}>
                          {r.due}
                        </td>
                        <td data-label="Fee Status" style={{ textAlign: 'center' }}>
                          <span className={`badge ${r.status === 'PAID' ? 'badge-active' : r.status === 'PARTIAL' ? 'badge-warning' : 'badge-danger'}`}>
                            {r.status}
                          </span>
                        </td>
                        <td data-label="Reminder Actions" style={{ textAlign: 'center' }}>
                          {r.status === 'PAID' ? (
                            <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              Cleared (Receipt Sent)
                            </span>
                          ) : (
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                              <button
                                className="btn btn-sm btn-outline"
                                style={{
                                  padding: '4px 9px',
                                  fontSize: '0.75rem',
                                  borderColor: '#25D366',
                                  color: '#128C7E',
                                  fontWeight: 600,
                                }}
                                onClick={() => {
                                  const defaultMsg = `Dear ${r.parent}, this is a gentle reminder from Zen School regarding pending fee of ${r.due} for student ${r.name} (${r.class}). Kindly pay using our instant UPI link: https://pay.zenschool.in/${r.roll.toLowerCase()}`;
                                  setFeeReminderModal({
                                    record: r,
                                    channel: 'whatsapp',
                                    message: defaultMsg,
                                    sent: false,
                                  });
                                }}
                                title="Open WhatsApp Composer"
                              >
                                WhatsApp
                              </button>
                              <button
                                className="btn btn-sm btn-outline"
                                style={{
                                  padding: '4px 9px',
                                  fontSize: '0.75rem',
                                  borderColor: '#3b82f6',
                                  color: '#1d4ed8',
                                  fontWeight: 600,
                                }}
                                onClick={() => {
                                  const defaultMsg = `Zen School Alert: Dear ${r.parent}, Fee of ${r.due} is pending for ${r.name} (${r.roll}). Pay before due date: https://pay.zenschool.in/${r.roll.toLowerCase()}`;
                                  setFeeReminderModal({
                                    record: r,
                                    channel: 'sms',
                                    message: defaultMsg,
                                    sent: false,
                                  });
                                }}
                                title="Open SMS Composer"
                              >
                                SMS
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  {feeRecords
                    .filter((r) => {
                      if (role === 'teacher') {
                        return isClassMatch(r.class, currentTeacherClass) || isClassMatch(r.class, teacherSelectedClass);
                      }
                      return feeClassFilter === 'All' || isClassMatch(r.class, feeClassFilter);
                    })
                    .filter((r) => {
                      if (!feeSearch) return true;
                      const q = feeSearch.toLowerCase();
                      return (
                        (r.name && r.name.toLowerCase().includes(q)) ||
                        (r.roll && r.roll.toLowerCase().includes(q)) ||
                        (r.parent && r.parent.toLowerCase().includes(q)) ||
                        (r.phone && r.phone.toLowerCase().includes(q)) ||
                        (r.class && r.class.toLowerCase().includes(q))
                      );
                    }).length === 0 && (
                    <tr>
                      <td colSpan="9" style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                        <div>No matching student fee records found for "<strong>{feeSearch}</strong>"</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {role === 'principal' && activeTab === 'staff-leave-approvals' && (
          <div>
            <div className="sa-schools-header-bar" style={{ marginBottom: '16px' }}>
              <div className="sa-filter-segment">
                <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.92rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  Faculty Leave Applications — Approval Queue
                </span>
              </div>
            </div>
            <div className="table-responsive">
              <table className="sa-schools-table">
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Faculty Member</th>
                    <th>Department</th>
                    <th>Leave Dates</th>
                    <th>Reason / Purpose</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center' }}>Principal Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staffLeaves.map((lv) => (
                    <tr key={lv.id}>
                      <td data-label="Ref ID"><code>{lv.id}</code></td>
                      <td data-label="Faculty Member">
                        <button
                          type="button"
                          onClick={() =>
                            setStaffTimetableModal({
                              name: lv.teacher,
                              dept: lv.subject,
                              cls: 'All Grades',
                              status: lv.status === 'Approved' ? 'On Leave' : 'On Duty'
                            })
                          }
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#1d4ed8',
                            fontWeight: 700,
                            padding: 0,
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title="Click to view weekly faculty timetable"
                        >
                           {lv.teacher}
                        </button>
                      </td>
                      <td data-label="Department">{lv.subject}</td>
                      <td data-label="Leave Dates">{lv.dates}</td>
                      <td data-label="Reason / Purpose">{lv.reason}</td>
                      <td data-label="Status" style={{ textAlign: 'center' }}>
                        <span className={`badge ${lv.status === 'Approved' ? 'badge-success' : lv.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}`}>
                          {lv.status}
                        </span>
                      </td>
                      <td data-label="Principal Action" style={{ textAlign: 'center' }}>
                        {lv.status === 'Pending' ? (
                          <div className="sa-actions-cell" style={{ justifyContent: 'center' }}>
                            <button
                              className="sa-tbl-action success"
                              onClick={() => {
                                const updated = staffLeaves.map((item) => (item.id === lv.id ? { ...item, status: 'Approved' } : item));
                                setStaffLeaves(updated);
                                const pData = getPortalData();
                                pData.staffLeaves = updated;
                                if (pData.teachers && Array.isArray(pData.teachers)) {
                                  pData.teachers = pData.teachers.map((t) => {
                                    if (t.name === lv.teacher || (lv.teacher && t.name.toLowerCase().includes(lv.teacher.toLowerCase().replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')))) {
                                      return { ...t, status: 'On Leave' };
                                    }
                                    return t;
                                  });
                                }
                                savePortalData(pData);
                                setData({ ...pData });
                                setFeedback({
                                  title: 'Leave Approved ✓',
                                  body: `Leave request ${lv.id} for ${lv.teacher} has been approved. Faculty status has been updated to 'On Leave' and substitute has been confirmed.`,
                                });
                              }}
                            >
                              Approve ✓
                            </button>
                            <button
                              className="sa-tbl-action delete"
                              onClick={() => {
                                const updated = staffLeaves.map((item) => (item.id === lv.id ? { ...item, status: 'Rejected' } : item));
                                setStaffLeaves(updated);
                                const pData = getPortalData();
                                pData.staffLeaves = updated;
                                if (pData.teachers && Array.isArray(pData.teachers)) {
                                  pData.teachers = pData.teachers.map((t) => {
                                    if (t.name === lv.teacher || (lv.teacher && t.name.toLowerCase().includes(lv.teacher.toLowerCase().replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')))) {
                                      return { ...t, status: 'Active' };
                                    }
                                    return t;
                                  });
                                }
                                savePortalData(pData);
                                setData({ ...pData });
                                setFeedback({
                                  title: 'Leave Declined ✕',
                                  body: `Leave request ${lv.id} for ${lv.teacher} has been declined. Faculty status remains 'Active'.`,
                                });
                              }}
                            >
                              Decline ✕
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        
        
        
        
        
        
        
        
        {role === 'principal' && (activeTab === 'academic-timetable' || activeTab === 'view-timetables') && (() => {
          const classList = (data.classes && data.classes.length > 0) ? data.classes : [];
          const teacherList = (data.teachers && data.teachers.length > 0) ? data.teachers : [];
          const selectedClass = classList.find((c) => isClassMatch(c.name, principalTimetableClass)) || classList[0] || { name: 'Grade 10-A', room: 'A-102', teacher: 'Mrs. Priya Krishnan', strength: 38 };
          const selectedTeacher = teacherList.find((t) => t.name === principalSelectedTeacher) || teacherList[0] || { name: 'Mr. Vijay Ananth', subject: 'Computer Science', class: 'Grade 12-A' };

          const totalAssignedPeriods = (data.classTimetables || []).length;

          return (
            <div>
              {/* Header card with action buttons */}
              <div className="portal-card" style={{ marginBottom: '20px', borderLeftColor: 'var(--color-primary)', padding: '18px 24px', background: '#ffffff', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '1.6rem' }}>📅</span>
                      <div>
                        <h3 style={{ margin: 0, color: 'var(--color-primary)', fontSize: '1.3rem', fontWeight: 800 }}>
                          Faculty & Classroom Timetable Management
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#64748b' }}>
                          Central master schedule: Assign, review, and live-synchronize teaching periods for faculty and classrooms across the school.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span className="badge badge-success" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      🟢 Live Synced to Teacher Dashboards
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleOpenPrincipalAssignSlot(selectedClass.name, 'Monday', 1)}
                      style={{ padding: '8px 18px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      + Assign Period Slot
                    </button>
                  </div>
                </div>

                {/* Quick stats banner */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                  <div style={{ background: '#eff6ff', padding: '10px 14px', borderRadius: '8px', border: '1px solid #dbeafe' }}>
                    <div style={{ fontSize: '0.72rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Active Classrooms</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px' }}>{classList.length} Sections</div>
                  </div>
                  <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #dcfce7' }}>
                    <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Faculty Instructors</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803d', marginTop: '2px' }}>{teacherList.length} Teachers</div>
                  </div>
                  <div style={{ background: '#fefce8', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fef08a' }}>
                    <div style={{ fontSize: '0.72rem', color: '#854d0e', fontWeight: 700, textTransform: 'uppercase' }}>Total Assigned Periods</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#a16207', marginTop: '2px' }}>{totalAssignedPeriods} Weekly Slots</div>
                  </div>
                </div>
              </div>

              {/* View Switcher: By Classroom vs By Faculty Member */}
              <div className="sa-schools-header-bar" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 18px', marginBottom: '18px' }}>
                <div style={{ display: 'flex', gap: '8px', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setPrincipalTimetableViewMode('by-class')}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      background: principalTimetableViewMode === 'by-class' ? '#ffffff' : 'transparent',
                      color: principalTimetableViewMode === 'by-class' ? '#1e3a8a' : '#64748b',
                      boxShadow: principalTimetableViewMode === 'by-class' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    🏫 View & Assign by Classroom
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrincipalTimetableViewMode('by-teacher')}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      background: principalTimetableViewMode === 'by-teacher' ? '#ffffff' : 'transparent',
                      color: principalTimetableViewMode === 'by-teacher' ? '#1e3a8a' : '#64748b',
                      boxShadow: principalTimetableViewMode === 'by-teacher' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    👨‍🏫 View & Assign by Faculty Member
                  </button>
                </div>

                {principalTimetableViewMode === 'by-class' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <label style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1e3a8a' }}>Select Classroom:</label>
                    <select
                      value={selectedClass.name}
                      onChange={(e) => setPrincipalTimetableClass(e.target.value)}
                      style={{ padding: '8px 16px', borderRadius: '8px', border: '2px solid #2563eb', fontWeight: 800, color: '#1e3a8a', background: '#eff6ff', cursor: 'pointer' }}
                    >
                      {classList.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} &bull; Room {c.room} ({c.teacher})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <label style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1e3a8a' }}>Select Faculty Member:</label>
                    <select
                      value={selectedTeacher.name}
                      onChange={(e) => setPrincipalSelectedTeacher(e.target.value)}
                      style={{ padding: '8px 16px', borderRadius: '8px', border: '2px solid #2563eb', fontWeight: 800, color: '#1e3a8a', background: '#eff6ff', cursor: 'pointer' }}
                    >
                      {teacherList.map((t) => (
                        <option key={t.id || t.name} value={t.name}>
                          {t.name} &bull; {t.subject} (Class: {t.class || 'N/A'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Classroom quick selection pills */}
              {principalTimetableViewMode === 'by-class' && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
                  {classList.map((c) => {
                    const isSelected = isClassMatch(c.name, selectedClass.name);
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setPrincipalTimetableClass(c.name)}
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '6px 14px', fontSize: '0.82rem', borderRadius: '8px', fontWeight: isSelected ? 800 : 600, display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <span>{c.name}</span>
                        <span className="badge" style={{ background: isSelected ? '#ffffff' : '#f1f5f9', color: isSelected ? '#1e3a8a' : '#475569', fontSize: '0.72rem', padding: '1px 5px' }}>
                          Room {c.room}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Teacher quick selection pills */}
              {principalTimetableViewMode === 'by-teacher' && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
                  {teacherList.map((t) => {
                    const isSelected = t.name === selectedTeacher.name;
                    return (
                      <button
                        key={t.id || t.name}
                        type="button"
                        onClick={() => setPrincipalSelectedTeacher(t.name)}
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '6px 14px', fontSize: '0.82rem', borderRadius: '8px', fontWeight: isSelected ? 800 : 600, display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <span>{t.name}</span>
                        <span className="badge" style={{ background: isSelected ? '#ffffff' : '#f1f5f9', color: isSelected ? '#1e3a8a' : '#475569', fontSize: '0.72rem', padding: '1px 5px' }}>
                          {t.subject || 'Faculty'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Section Info Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 18px', marginBottom: '18px' }}>
                {principalTimetableViewMode === 'by-class' ? (
                  <>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Selected Section</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px' }}>{selectedClass.name}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Class Teacher</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{selectedClass.teacher || 'Unassigned'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Room No</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>Room {selectedClass.room}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Class Strength</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#2563eb', marginTop: '2px' }}>{selectedClass.strength} Students Enrolled</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Selected Instructor</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px' }}>{selectedTeacher.name}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Department / Subject</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{selectedTeacher.subject}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Class Teacher Of</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>{selectedTeacher.class || 'No Class Assigned'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Weekly Load</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#2563eb', marginTop: '2px' }}>
                        {(data.classTimetables || []).filter((s) => s.teacherName === selectedTeacher.name).length} Teaching Periods
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Master Weekly Timetable Grid */}
              <div className="table-responsive" style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #cbd5e1', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
                <table className="timetable-grid" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid rgba(30,58,138,0.12)' }}>
                      <th style={{ padding: '12px 14px', minWidth: '130px', textAlign: 'left', fontWeight: 800, color: '#1e3a8a' }}>Time / Period</th>
                      {days.map((d) => (
                        <th key={d} style={{ padding: '12px 14px', minWidth: '130px', fontWeight: 800, color: '#1e3a8a' }}>{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((p) => (
                      <tr key={p.period} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td data-label="Period" style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--color-primary)', background: '#fafbfc' }}>
                          <div style={{ fontSize: '0.92rem' }}>Period {p.period}</div>
                          <div style={{ fontSize: '0.74rem', fontWeight: 500, color: '#64748b', marginTop: '2px' }}>{p.time}</div>
                        </td>
                        {days.map((day) => {
                          let slot = null;
                          if (principalTimetableViewMode === 'by-class') {
                            slot = (data.classTimetables || []).find(
                              (s) => isClassMatch(s.className, selectedClass.name) && s.day === day && parseInt(s.period) === p.period
                            );
                          } else {
                            slot = (data.classTimetables || []).find(
                              (s) => s.teacherName === selectedTeacher.name && s.day === day && parseInt(s.period) === p.period
                            );
                          }

                          if (slot) {
                            return (
                              <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                <div
                                  onClick={() => handleOpenPrincipalAssignSlot(slot.className, day, p.period, principalTimetableViewMode === 'by-teacher' ? selectedTeacher.name : '')}
                                  style={{
                                    background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                    borderLeft: '4px solid #2563eb',
                                    padding: '10px 10px',
                                    borderRadius: '8px',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 6px rgba(37,99,235,0.12)',
                                    transition: 'all 0.15s ease'
                                  }}
                                  title="Click to edit or reassign period"
                                >
                                  <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.86rem' }}>{slot.subject}</div>
                                  <div style={{ fontSize: '0.76rem', color: '#2563eb', fontWeight: 700, marginTop: '2px' }}>
                                    {principalTimetableViewMode === 'by-class' ? `👨‍🏫 ${slot.teacherName}` : `🏫 ${slot.className}`}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '3px' }}>
                                    ✏️ Click to reassign
                                  </div>
                                </div>
                              </td>
                            );
                          } else {
                            return (
                              <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenPrincipalAssignSlot(principalTimetableViewMode === 'by-class' ? selectedClass.name : '', day, p.period, principalTimetableViewMode === 'by-teacher' ? selectedTeacher.name : '')}
                                  style={{
                                    width: '100%',
                                    minHeight: '62px',
                                    background: '#f8fafc',
                                    border: '1.5px dashed #cbd5e1',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#94a3b8',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    padding: '6px'
                                  }}
                                  title="Click to assign teacher and subject"
                                >
                                  <span>+ Assign</span>
                                  <span style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>Free Period</span>
                                </button>
                              </td>
                            );
                          }
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {role === 'teacher' && activeTab === 'my-classes' && (() => {
          const myClasses = getTeacherClasses();

          const currentClassInfo = {
            id: teacherSelectedClass || (myClasses[0] ? myClasses[0].name : 'Grade 10-A'),
            name: (myClasses.find((c) => isClassMatch(c.name, teacherSelectedClass)) || myClasses[0] || {}).name || teacherSelectedClass || 'Grade 10-A',
            subject: currentTeacherSubject || activeTeacherRecord?.subject || 'General Academic',
            room: (myClasses.find((c) => isClassMatch(c.name, teacherSelectedClass)) || myClasses[0] || {}).room || 'Classroom Wing'
          };

          const classStudents = (data.students || []).filter((s) =>
            isClassMatch(s.class, currentClassInfo.name) || isClassMatch(s.class, currentClassInfo.id)
          );
          const totalCount = classStudents.length;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              
              {myClasses.length > 0 ? (
                <div className="sa-filter-segment" style={{ overflowX: 'auto', maxWidth: '100%', flexWrap: 'wrap', gap: '8px' }}>
                  {myClasses.map((cls) => {
                    const isSel = isClassMatch(teacherSelectedClass, cls.name) || (myClasses.length === 1);
                    return (
                      <button
                        key={cls.name}
                        type="button"
                        className={`sa-filter-tab ${isSel ? 'active' : ''}`}
                        onClick={() => setTeacherSelectedClass(cls.name)}
                        style={{ cursor: 'pointer', fontWeight: 700 }}
                      >
                         {cls.name} {cls.room ? `(Room ${cls.room})` : ''}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding: '16px 20px', background: '#f8fafc', borderRadius: '10px', border: '1.5px dashed #cbd5e1', color: '#64748b' }}>
                  No classroom advisor sections currently assigned to <strong>{currentTeacherName}</strong>. Classroom sections configured in School Admin will appear here.
                </div>
              )}

              
              <div
                className="portal-card teacher-class-banner"
                style={{
                  margin: 0,
                  borderLeft: '4px solid var(--color-primary)',
                  background: '#ffffff',
                  borderRadius: '12px',
                  padding: '20px 24px',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.04)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    <span className="badge badge-primary" style={{ fontSize: '0.82rem', padding: '4px 10px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700 }}>
                      👨‍🏫 Class Teacher / Advisor: {currentTeacherName}
                    </span>
                    {activeTeacherRecord?.id && (
                      <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                        Staff ID: <code>{activeTeacherRecord.id}</code>
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--color-primary)', fontWeight: 800 }}>
                    {currentClassInfo.name} &mdash; {currentTeacherName}
                  </h2>
                  <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                    Teacher In-Charge: <strong>{currentTeacherName}</strong> &bull; Subject: <strong>{currentClassInfo.subject}</strong> &bull; Room: <strong>{currentClassInfo.room}</strong> &bull; Click any student to view Result, Exam Marks, Parent Name & Phone Number.
                  </p>
                </div>

                <div
                  className="teacher-class-stat-badge"
                  style={{
                    background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                    color: '#ffffff',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    textAlign: 'center',
                    minWidth: '160px',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                  }}
                >
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, opacity: 0.9 }}>
                    Total Students
                  </div>
                  <div style={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.1, marginTop: '2px' }}>
                    {totalCount}
                  </div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.85, marginTop: '2px' }}>
                    Enrolled in this class
                  </div>
                </div>
              </div>

              
              <div className="portal-card teacher-card-container" style={{ margin: 0, borderRadius: '12px', padding: '20px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a', fontWeight: 700 }}>
                    Students in {currentClassInfo.name} ({totalCount})
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                     Click on any student row or "View Result & Parent Details"
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="sa-schools-table">
                    <thead>
                      <tr>
                        <th>Roll No</th>
                        <th>Student Name</th>
                        <th>Parent / Guardian</th>
                        <th>Parent Phone</th>
                        <th>Academic Standing</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                            No students enrolled in this section. Upload students list from Student List tab.
                          </td>
                        </tr>
                      ) : (
                        classStudents.map((s) => (
                          <tr
                            key={s.roll}
                            onClick={() => setSelectedStudentDetail(s)}
                            style={{ cursor: 'pointer', transition: 'background 0.15s ease' }}
                            title="Click to view Exam Results and Parent Contact Information"
                          >
                            <td data-label="Roll No">
                              <code style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                                {s.roll}
                              </code>
                            </td>
                            <td data-label="Student Name">
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.94rem' }}>{s.name}</div>
                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Attendance: {s.attendance || '95%'}</span>
                            </td>
                            <td data-label="Parent / Guardian">
                              <div style={{ fontWeight: 600, color: '#334155', fontSize: '0.88rem' }}>
                                 {s.parentName || 'Mr. Guardian'}
                              </div>
                            </td>
                            <td data-label="Parent Phone">
                              <a
                                href={`tel:${s.parentPhone || '+91 98401 22334'}`}
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  color: '#059669',
                                  fontWeight: 600,
                                  fontSize: '0.86rem',
                                  textDecoration: 'none'
                                }}
                              >
                                 {s.parentPhone || '+91 98401 22334'}
                              </a>
                            </td>
                            <td data-label="Standing">
                              <span
                                className={`badge ${
                                  s.performance === 'Outstanding' || s.performance === 'Very Good'
                                    ? 'badge-success'
                                    : s.performance === 'Good'
                                    ? 'badge-primary'
                                    : 'badge-warning'
                                }`}
                              >
                                {s.performance || 'Good'}
                              </span>
                            </td>
                            <td data-label="Actions" className="sa-actions-cell" style={{ justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedStudentDetail(s);
                                }}
                                style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                              >
                                <span></span>
                                View Result & Details
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {role === 'teacher' && activeTab === 'student-list' && (
          <div>
            <div className="sa-schools-header-bar" style={{ marginBottom: '16px' }}>
              <div className="sa-filter-segment" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>Class:</span>
                <select
                  className="sa-filter-select"
                  value={teacherSelectedClass || currentTeacherClass}
                  onChange={(e) => setTeacherSelectedClass(e.target.value)}
                  style={{ minWidth: '160px', fontWeight: 700, color: '#1e3a8a', padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  {teacherClasses.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} {c.teacher ? `(In-Charge: ${c.teacher})` : ''}
                    </option>
                  ))}
                  {schoolClasses
                    .filter((sc) => !teacherClasses.some((tc) => isClassMatch(tc.name, sc)))
                    .map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                </select>
                <span className="sa-filter-count" style={{ marginLeft: '4px' }}>
                  {(data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass) || isClassMatch(s.class, teacherSelectedClass)).length} Students
                </span>
              </div>
              <div className="sa-toolbar-right" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="sa-search-wrap">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                  <input
                    type="text"
                    className="sa-search-input"
                    placeholder="Filter class students..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleOpenTeacherAddStudent}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, background: '#1e3a8a', borderColor: '#1e3a8a', padding: '6px 14px' }}
                  title="Enroll a new student to this class & allocate fees"
                >
                  <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>+</span>
                  Add Student
                </button>

                <input
                  type="file"
                  ref={excelFileInputRef}
                  style={{ display: 'none' }}
                  accept=".xlsx, .xls, .csv"
                  onChange={handleStudentExcelUpload}
                />

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => excelFileInputRef.current && excelFileInputRef.current.click()}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  title="Upload students list from Excel (.xlsx/.xls/.csv)"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                  Upload Excel (.XLSX)
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleExportGradeBook}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                  Export Grade Book
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="sa-schools-table" id="class-students-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Assigned Grade</th>
                    <th>Midterm Rating</th>
                    <th style={{ textAlign: 'right' }}>Marks Entry</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const filtered = (data.students || []).filter(
                      (s) =>
                        (isClassMatch(s.class, currentTeacherClass) || (!currentTeacherClass && isClassMatch(s.class, 'Grade 10-A'))) &&
                        (s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.roll.toLowerCase().includes(searchQuery.toLowerCase()))
                    );
                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan="5" style={{ textAlign: 'center', padding: '32px 20px', color: '#64748b' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>No students enrolled in {currentTeacherClass || 'this class'} yet.</div>
                            <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Upload students via Excel (.xlsx) above or add them from School Admin portal.</div>
                          </td>
                        </tr>
                      );
                    }
                    return filtered.map((s) => (
                      <tr key={s.roll}>
                        <td data-label="Roll No"><strong>{s.roll}</strong></td>
                        <td data-label="Student Name">{s.name}</td>
                        <td data-label="Assigned Grade">{s.class}</td>
                        <td data-label="Midterm Rating">
                          <span
                            className={`badge ${
                              s.performance === 'Outstanding' || s.performance === 'Very Good'
                                ? 'badge-success'
                                : s.performance === 'Good'
                                ? 'badge-primary'
                                : 'badge-warning'
                            }`}
                          >
                            {s.performance || 'Outstanding'}
                          </span>
                        </td>
                        <td data-label="Marks Entry" className="sa-actions-cell" style={{ justifyContent: 'flex-end' }}>
                          <button className="sa-tbl-action edit" onClick={() => handleOpenMarks(s)}>
                            Enter Marks
                          </button>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {role === 'teacher' && activeTab === 'attendance-management' && (
          <div>
            <div className="sa-schools-header-bar" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div className="sa-filter-segment" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.92rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  Roll Call & Attendance Logging
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#ffffff', padding: '4px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Class:</label>
                  <select
                    className="sa-filter-select"
                    value={teacherSelectedClass || currentTeacherClass}
                    onChange={(e) => setTeacherSelectedClass(e.target.value)}
                    style={{ border: 'none', background: 'transparent', fontWeight: 700, color: '#1e3a8a', fontSize: '0.86rem', outline: 'none', cursor: 'pointer' }}
                  >
                    {teacherClasses.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} {c.teacher ? `(In-Charge: ${c.teacher})` : ''}
                      </option>
                    ))}
                    {schoolClasses
                      .filter((sc) => !teacherClasses.some((tc) => isClassMatch(tc.name, sc)))
                      .map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ))}
                  </select>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#ffffff', padding: '4px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Date:</label>
                  <input
                    type="date"
                    value={teacherAttendanceDate}
                    onChange={(e) => setTeacherAttendanceDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    style={{ border: 'none', background: 'transparent', fontWeight: 700, color: '#1e3a8a', fontSize: '0.86rem', outline: 'none', cursor: 'pointer' }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const allP = {};
                    (data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass)).forEach((s) => {
                      allP[s.roll] = 'present';
                    });
                    setRollCall(allP);
                  }}
                >
                  ✓ Mark All Present
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const allA = {};
                    (data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass)).forEach((s) => {
                      allA[s.roll] = 'absent';
                    });
                    setRollCall(allA);
                  }}
                >
                  ✕ Mark All Absent
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const targetDateStr = teacherAttendanceDate || new Date().toISOString().split('T')[0];
                    const current = getPortalData();
                    if (!current.attendanceLogs) {
                      current.attendanceLogs = [];
                    }

                    const updatedLogs = current.attendanceLogs.filter(
                      (l) => !(l.date === targetDateStr && isClassMatch(l.className, currentTeacherClass))
                    );

                    const newLog = {
                      date: targetDateStr,
                      className: currentTeacherClass,
                      markedBy: currentTeacherName,
                      timestamp: new Date().toISOString(),
                      records: { ...rollCall }
                    };
                    updatedLogs.unshift(newLog);
                    current.attendanceLogs = updatedLogs;

                    const isToday = targetDateStr === new Date().toISOString().split('T')[0];
                    current.students = (current.students || []).map((st) => {
                      if (isClassMatch(st.class, currentTeacherClass) && rollCall[st.roll] !== undefined) {
                        const status = rollCall[st.roll];
                        const studentLogs = updatedLogs.filter((l) => isClassMatch(l.className, currentTeacherClass) && l.records && l.records[st.roll]);
                        const totalDays = studentLogs.length;
                        const presentDays = studentLogs.filter((l) => l.records[st.roll] === 'present').length;
                        const pct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : (status === 'present' ? 100 : 0);
                        return {
                          ...st,
                          attendance: `${pct}%`,
                          ...(isToday ? { todayStatus: status } : {})
                        };
                      }
                      return st;
                    });

                    savePortalData(current);
                    setData(current);

                    const presentCount = Object.values(rollCall).filter((v) => v === 'present').length;
                    const total = (data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass)).length;
                    setFeedback({
                      title: 'Attendance Saved & Synced',
                      body: `Attendance for ${currentTeacherClass} on ${targetDateStr} successfully recorded and synced to Principal Attendance Reports & Parent Dashboards.\n${presentCount} of ${total} students present (${Math.round((presentCount / (total || 1)) * 100)}%).`,
                    });
                  }}
                >
                  Save Attendance ✓
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="sa-schools-table attendance-rollcall-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll Number</th>
                    <th style={{ textAlign: 'center' }}>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const classStudents = (data.students || []).filter((s) => isClassMatch(s.class, currentTeacherClass));
                    if (classStudents.length === 0) {
                      return (
                        <tr>
                          <td colSpan="3" style={{ textAlign: 'center', padding: '32px 20px', color: '#64748b' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>No students registered in {currentTeacherClass || 'this class'} yet.</div>
                            <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Please enroll students or upload roster in Student List tab to take roll call.</div>
                          </td>
                        </tr>
                      );
                    }
                    return classStudents.map((s) => {
                      const isPresent = rollCall[s.roll] !== 'absent';
                      return (
                        <tr key={s.roll}>
                          <td data-label="Student Name"><strong>{s.name}</strong></td>
                          <td data-label="Roll Number"><code>{s.roll}</code></td>
                          <td data-label="Attendance Status" style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', justifyContent: 'flex-end', width: '100%' }}>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', fontWeight: 600, color: isPresent ? '#15803d' : '#64748b', fontSize: '0.88rem' }}>
                                <input
                                  type="radio"
                                  name={`att-${s.roll}`}
                                  checked={isPresent}
                                  onChange={() => setRollCall((prev) => ({ ...prev, [s.roll]: 'present' }))}
                                  style={{ accentColor: '#16a34a', width: '16px', height: '16px', cursor: 'pointer' }}
                                />
                                Present
                              </label>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', fontWeight: 600, color: !isPresent ? '#b91c1c' : '#64748b', fontSize: '0.88rem' }}>
                                <input
                                  type="radio"
                                  name={`att-${s.roll}`}
                                  checked={!isPresent}
                                  onChange={() => setRollCall((prev) => ({ ...prev, [s.roll]: 'absent' }))}
                                  style={{ accentColor: '#dc2626', width: '16px', height: '16px', cursor: 'pointer' }}
                                />
                                Absent
                              </label>
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {role === 'teacher' && activeTab === 'assignments' && (
          <div>
            <div className="sa-schools-header-bar" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div className="sa-filter-segment" style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className={`sa-filter-tab ${teacherHomeworkTab === 'published' ? 'active' : ''}`}
                  onClick={() => setTeacherHomeworkTab('published')}
                >
                  Published Homework Assignments
                  <span className="sa-filter-count">{data.assignments.length}</span>
                </button>
                <button
                  type="button"
                  className={`sa-filter-tab ${teacherHomeworkTab === 'submissions' ? 'active' : ''}`}
                  onClick={() => setTeacherHomeworkTab('submissions')}
                >
                  Student Submissions Received
                  <span className="sa-filter-count">{(data.assignmentSubmissions || []).length}</span>
                </button>
              </div>
              <div className="sa-toolbar-right" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div className="sa-search-wrap">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                  <input
                    type="text"
                    className="sa-search-input"
                    placeholder={teacherHomeworkTab === 'published' ? "Search homework..." : "Search student submissions..."}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                {teacherHomeworkTab === 'published' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setIsHomeworkOpen(true)}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                    + Give Homework
                  </button>
                )}
              </div>
            </div>

            {teacherHomeworkTab === 'published' ? (
              <div className="table-responsive">
                <table className="sa-schools-table" id="assignments-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Topic / Title</th>
                      <th>Target Class</th>
                      <th>Given Date</th>
                      <th>End Date (Due)</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assignments
                      .filter(
                        (hw) =>
                          hw.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          hw.grade.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((hw) => (
                        <tr key={hw.id}>
                          <td data-label="ID"><strong>{hw.id}</strong></td>
                          <td data-label="Topic / Title">
                            <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{hw.title}</div>
                            {hw.instructions && (
                              <small style={{ color: '#64748b', display: 'block', maxWidth: '340px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {hw.instructions}
                              </small>
                            )}
                            {hw.attachmentName && (
                              <span style={{ fontSize: '0.75rem', color: '#047857', display: 'inline-flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                                 {hw.attachmentName}
                              </span>
                            )}
                          </td>
                          <td data-label="Target Class"><span className="badge badge-info">{hw.grade}</span></td>
                          <td data-label="Given Date">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: '#475569', fontWeight: 500 }}>
                               {hw.givenDate || hw.assignedDate || '2026-10-24'}
                            </span>
                          </td>
                          <td data-label="Due Date">
                            <span className="badge badge-warning" style={{ fontSize: '0.82rem', padding: '4px 8px' }}>
                              ⏳ {hw.due}
                            </span>
                          </td>
                          <td data-label="Actions" className="sa-actions-cell" style={{ justifyContent: 'flex-end' }}>
                            <button className="sa-tbl-action danger" onClick={() => handleDeleteHomework(hw.id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-responsive">
                {(() => {
                  const subs = (data.assignmentSubmissions || []).filter((s) => {
                    if (!searchQuery) return true;
                    const q = searchQuery.toLowerCase();
                    return (
                      (s.studentName && s.studentName.toLowerCase().includes(q)) ||
                      (s.studentRoll && s.studentRoll.toLowerCase().includes(q)) ||
                      (s.assignmentTitle && s.assignmentTitle.toLowerCase().includes(q)) ||
                      (s.subject && s.subject.toLowerCase().includes(q)) ||
                      (s.studentClass && s.studentClass.toLowerCase().includes(q))
                    );
                  });

                  if (subs.length === 0) {
                    return (
                      <div className="portal-card" style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                        <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📝</div>
                        <h4>No Student Submissions Yet</h4>
                        <p style={{ margin: 0, fontSize: '0.88rem' }}>When students upload homework answers from their dashboard, they will appear here for grading and evaluation.</p>
                      </div>
                    );
                  }

                  return (
                    <table className="sa-schools-table">
                      <thead>
                        <tr>
                          <th>Student / Roll</th>
                          <th>Class</th>
                          <th>Assignment & Subject</th>
                          <th>Submission Date</th>
                          <th>Solution Document</th>
                          <th>Status & Grade</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subs.map((sub) => {
                          const isReviewed = sub.status === 'Reviewed';
                          return (
                            <tr key={sub.id}>
                              <td data-label="Student / Roll">
                                <div style={{ fontWeight: 700, color: '#1e3a8a' }}>{sub.studentName}</div>
                                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Roll: {sub.studentRoll}</div>
                              </td>
                              <td data-label="Class">
                                <span className="badge badge-info">{sub.studentClass}</span>
                              </td>
                              <td data-label="Assignment & Subject">
                                <div style={{ fontWeight: 600, color: '#1e293b' }}>{sub.assignmentTitle}</div>
                                <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>{sub.subject}</div>
                                {sub.studentNotes && (
                                  <small style={{ color: '#64748b', display: 'block', maxWidth: '280px', marginTop: '2px', fontStyle: 'italic' }}>
                                    "{sub.studentNotes}"
                                  </small>
                                )}
                              </td>
                              <td data-label="Submission Date">
                                <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 500 }}>
                                  {sub.submittedDate}
                                </span>
                              </td>
                              <td data-label="Solution Document">
                                <span className="badge badge-success" style={{ fontSize: '0.78rem', padding: '4px 8px' }}>
                                  📄 {sub.fileName || 'Solution.pdf'}
                                </span>
                              </td>
                              <td data-label="Status & Grade">
                                <span className={`badge ${isReviewed ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.78rem' }}>
                                  {isReviewed ? `✓ ${sub.grade || 'Reviewed'}` : '⏳ Pending Review'}
                                </span>
                                {sub.teacherRemarks && (
                                  <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '3px' }}>
                                    Remarks: {sub.teacherRemarks}
                                  </div>
                                )}
                              </td>
                              <td data-label="Action" style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    setReviewSubmissionModal(sub);
                                    setReviewGradeInput(sub.grade && sub.grade !== 'Pending Evaluation' ? sub.grade : 'Grade A+ (95%)');
                                    setReviewRemarksInput(sub.teacherRemarks || 'Well done! Clear answers and good working.');
                                  }}
                                  style={{ padding: '4px 12px', fontSize: '0.78rem', fontWeight: 600 }}
                                >
                                  {isReviewed ? '✏️ Edit Grade' : '✓ Grade & Review'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {(role === 'teacher' || role === 'student' || role === 'parent') && (activeTab === 'study-materials' || activeTab === 'download-materials') && (() => {
          const materials = data.studyMaterials || [];
          const studentClass = activeStudentRecord?.class || user?.class || 'Grade 10-A';
          let filteredMaterials = materials.filter((m) => {
            if (role === 'student' || role === 'parent') {
              return isClassMatch(m.grade, studentClass) || m.grade === 'All Grades' || !m.grade;
            }
            return true;
          });

          // Distinct subjects for student filter
          const availableSubjects = Array.from(
            new Set(
              materials
                .filter((m) => isClassMatch(m.grade, studentClass) || m.grade === 'All Grades' || !m.grade)
                .map((m) => m.subject)
                .filter(Boolean)
            )
          );

          if (role === 'student' || role === 'parent') {
            if (studentMaterialSubjectFilter && studentMaterialSubjectFilter !== 'All') {
              filteredMaterials = filteredMaterials.filter((m) => m.subject && m.subject.toLowerCase() === studentMaterialSubjectFilter.toLowerCase());
            }
            if (studentMaterialSearchQuery.trim()) {
              const q = studentMaterialSearchQuery.trim().toLowerCase();
              filteredMaterials = filteredMaterials.filter((m) =>
                (m.title && m.title.toLowerCase().includes(q)) ||
                (m.description && m.description.toLowerCase().includes(q)) ||
                (m.subject && m.subject.toLowerCase().includes(q)) ||
                (m.fileName && m.fileName.toLowerCase().includes(q)) ||
                (m.uploadedBy && m.uploadedBy.toLowerCase().includes(q))
              );
            }
          }

          return (
            <div>
              {/* Header bar */}
              <div className="portal-card" style={{ marginBottom: '16px', borderLeftColor: 'var(--color-primary)', padding: '18px 22px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', color: 'var(--color-primary)', fontSize: '1.25rem', fontWeight: 800 }}>
                      {role === 'teacher' ? 'Faculty Study Notes & Course Materials' : `Course Materials & Study Resources — ${studentClass}`}
                    </h3>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                      {role === 'teacher'
                        ? 'Upload and manage textbook summaries, formula cheat sheets, and question banks for student revision.'
                        : `Access and download notes, worksheets, and syllabus resources published by your subject teachers for ${studentClass}.`}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="badge badge-success" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      🟢 Live Synced with Faculty
                    </span>
                    <span className="badge badge-info" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      {filteredMaterials.length} Documents Available
                    </span>
                    {role === 'teacher' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setIsMaterialModalOpen(true)}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontWeight: 700 }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                        + Upload Study Material
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter and search row for students */}
                {(role === 'student' || role === 'parent') && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e3a8a' }}>Filter Subject:</span>
                      <select
                        value={studentMaterialSubjectFilter}
                        onChange={(e) => setStudentMaterialSubjectFilter(e.target.value)}
                        style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#ffffff', color: '#1e293b', fontWeight: 600 }}
                      >
                        <option value="All">All Subjects ({materials.filter((m) => isClassMatch(m.grade, studentClass) || m.grade === 'All Grades' || !m.grade).length})</option>
                        {availableSubjects.map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>

                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <input
                        type="text"
                        placeholder="Search document title, topic, or instructor name..."
                        value={studentMaterialSearchQuery}
                        onChange={(e) => setStudentMaterialSearchQuery(e.target.value)}
                        style={{ width: '100%', padding: '6px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                      />
                    </div>

                    {(studentMaterialSubjectFilter !== 'All' || studentMaterialSearchQuery.trim()) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setStudentMaterialSubjectFilter('All');
                          setStudentMaterialSearchQuery('');
                        }}
                        style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                      >
                        ✕ Clear Filter
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredMaterials.length === 0 ? (
                <div className="portal-card" style={{ textAlign: 'center', padding: '48px 20px', color: '#64748b', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 12px auto', color: '#94a3b8' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                  <h4 style={{ margin: '0 0 6px', color: '#1e293b' }}>No Study Materials Found</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>
                    {role === 'teacher'
                      ? 'Upload your first study note, formula guide, or exercise sheet using the button above.'
                      : `No resources match the selected criteria for ${studentClass}. Any materials uploaded by your teachers will appear here in real time.`}
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                  {filteredMaterials.map((mat) => (
                    <div
                      key={mat.id}
                      className="portal-card"
                      style={{
                        margin: 0,
                        borderLeft: '4px solid var(--color-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                        borderRadius: '10px'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                          <span className="badge badge-info" style={{ fontSize: '0.78rem' }}>{mat.subject}</span>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>{mat.grade}</span>
                            <span className="badge badge-warning" style={{ fontSize: '0.72rem' }}>{mat.fileType || 'PDF'}</span>
                          </div>
                        </div>

                        <h4 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0f172a', fontWeight: 700 }}>
                          {mat.title}
                        </h4>

                        <p style={{ margin: '0 0 12px 0', color: '#475569', fontSize: '0.86rem', lineHeight: '1.4' }}>
                          {mat.description}
                        </p>

                        <div style={{ background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', fontSize: '0.8rem', color: '#64748b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                             <strong>{mat.fileName}</strong>
                          </span>
                          <span>{mat.fileSize || '2.5 MB'}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#94a3b8' }}>
                        <span>Uploaded by: <strong style={{ color: '#475569' }}>{mat.uploadedBy}</strong> ({mat.date})</span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              try {
                                setFeedback({
                                  title: 'Generating & Downloading PDF',
                                  body: `Preparing ${mat.fileName} (${mat.fileSize || '2.4 MB'}) for download...`
                                });
                                await downloadStudyMaterialPDF(mat);
                              } catch (err) {
                                console.error('Download error:', err);
                              }
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', fontSize: '0.8rem' }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                            Download PDF
                          </button>
                          {role === 'teacher' && (
                            <button
                              type="button"
                              className="sa-tbl-action danger"
                              onClick={() => handleDeleteStudyMaterial(mat.id)}
                              style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {role === 'teacher' && activeTab === 'leave-request' && (() => {
          const myLeaves = staffLeaves.filter(lv => 
            lv.teacher === currentTeacherName || 
            (activeTeacherRecord && lv.teacher === activeTeacherRecord.name) ||
            (!user?.name && lv.teacher.toLowerCase().includes('priya'))
          );

          const approvedCount = myLeaves.filter(l => l.status === 'Approved').length;
          const pendingCount = myLeaves.filter(l => l.status === 'Pending').length;

          const handleApplyLeaveSubmit = (e) => {
            e.preventDefault();
            const dateStr = leaveForm.fromDate === leaveForm.toDate ? leaveForm.fromDate : `${leaveForm.fromDate} to ${leaveForm.toDate}`;
            const newLeave = {
              id: `LV-${Math.floor(100 + Math.random() * 900)}`,
              teacher: currentTeacherName,
              subject: currentTeacherSubject || 'General',
              dates: dateStr,
              fromDate: leaveForm.fromDate,
              toDate: leaveForm.toDate,
              reason: leaveForm.reason || 'Personal / Academic duty',
              status: 'Pending',
              type: leaveForm.leaveType,
              substituteTeacher: leaveForm.substituteTeacher,
              contact: leaveForm.contactDuringLeave,
              appliedOn: new Date().toISOString().split('T')[0]
            };

            const updatedLeaves = [newLeave, ...staffLeaves];
            setStaffLeaves(updatedLeaves);

            const pData = getPortalData() || {};
            pData.staffLeaves = updatedLeaves;
            savePortalData(pData);
            setData({ ...pData });

            setIsApplyLeaveOpen(false);
            setLeaveForm({
              leaveType: 'Casual Leave',
              fromDate: new Date().toISOString().split('T')[0],
              toDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
              reason: '',
              substituteTeacher: 'Dr. Anandhi Rajan',
              contactDuringLeave: '+91 98401 23451'
            });

            setFeedback({
              title: 'Leave Application Submitted',
              body: `Your leave request for ${dateStr} has been submitted to the Principal Office for approval.`
            });
          };

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div className="sa-schools-header-bar" style={{ flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', color: '#1e3a8a', fontWeight: 800 }}>
                    My Leave Applications & Approval Status
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
                    Faculty: <strong>{currentTeacherName}</strong> &bull; Department: <strong>{currentTeacherSubject}</strong> &bull; Track Principal's decisions in real-time
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsApplyLeaveOpen(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 20px', fontWeight: 700 }}
                >
                  <span>+</span> Apply New Leave
                </button>
              </div>

              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
                <div style={{ background: '#eff6ff', padding: '16px 20px', borderRadius: '12px', border: '1.5px solid #bfdbfe' }}>
                  <span style={{ fontSize: '0.78rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Casual Leave (CL)</span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1e3a8a', marginTop: '4px' }}>8 / 12</div>
                  <span style={{ fontSize: '0.74rem', color: '#3b82f6' }}>4 Days Availed this Academic Year</span>
                </div>

                <div style={{ background: '#ecfdf5', padding: '16px 20px', borderRadius: '12px', border: '1.5px solid #a7f3d0' }}>
                  <span style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700, textTransform: 'uppercase' }}>Medical Leave (ML)</span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#047857', marginTop: '4px' }}>10 / 10</div>
                  <span style={{ fontSize: '0.74rem', color: '#10b981' }}>Full Quota Available</span>
                </div>

                <div style={{ background: '#fdf2f8', padding: '16px 20px', borderRadius: '12px', border: '1.5px solid #fbcfe8' }}>
                  <span style={{ fontSize: '0.78rem', color: '#9d174d', fontWeight: 700, textTransform: 'uppercase' }}>On-Duty / Academic</span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#be185d', marginTop: '4px' }}>15 Days</div>
                  <span style={{ fontSize: '0.74rem', color: '#ec4899' }}>Board Exam & Valuation Duties</span>
                </div>

                <div style={{ background: '#fffbeb', padding: '16px 20px', borderRadius: '12px', border: '1.5px solid #fde68a' }}>
                  <span style={{ fontSize: '0.78rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>Approval Status</span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
                    {pendingCount} Pending
                  </div>
                  <span style={{ fontSize: '0.74rem', color: '#d97706' }}>{approvedCount} Approved in Queue</span>
                </div>
              </div>

              
              <div className="portal-card" style={{ margin: 0, padding: '20px', borderRadius: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a', fontWeight: 700 }}>
                    Leave History & Principal Approvals Queue ({myLeaves.length})
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                     Notifications sent to Principal Office immediately upon submission
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="sa-schools-table">
                    <thead>
                      <tr>
                        <th>App Ref</th>
                        <th>Leave Type</th>
                        <th>Leave Dates</th>
                        <th>Reason for Absence</th>
                        <th>Roster Substitute</th>
                        <th style={{ textAlign: 'center' }}>Principal Decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myLeaves.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                            No leave applications submitted yet. Click <strong>+ Apply New Leave</strong> to submit an application.
                          </td>
                        </tr>
                      ) : (
                        myLeaves.map((lv) => (
                          <tr key={lv.id}>
                            <td data-label="App Ref"><code>{lv.id}</code></td>
                            <td data-label="Leave Type">
                              <span className="badge badge-neutral" style={{ fontWeight: 700 }}>
                                {lv.type || 'Casual Leave'}
                              </span>
                            </td>
                            <td data-label="Leave Dates">
                              <strong>{lv.dates}</strong>
                            </td>
                            <td data-label="Reason for Absence">{lv.reason}</td>
                            <td data-label="Roster Substitute">
                              <span style={{ fontSize: '0.84rem', color: '#0f172a' }}>
                                 {lv.substituteTeacher || 'Dr. Anandhi Rajan (Physics)'}
                              </span>
                            </td>
                            <td data-label="Principal Decision" style={{ textAlign: 'center' }}>
                              <span
                                className={`badge ${
                                  lv.status === 'Approved'
                                    ? 'badge-success'
                                    : lv.status === 'Rejected'
                                    ? 'badge-danger'
                                    : 'badge-warning'
                                }`}
                                style={{ fontSize: '0.82rem', padding: '4px 12px' }}
                              >
                                {lv.status === 'Approved'
                                  ? '✓ Approved by Principal'
                                  : lv.status === 'Rejected'
                                  ? '✕ Declined'
                                  : '⏳ Pending Principal Approval'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              
              {isApplyLeaveOpen && (
                <div
                  className="modal-overlay"
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.7)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 99999,
                    padding: '16px'
                  }}
                  onClick={() => setIsApplyLeaveOpen(false)}
                >
                  <div
                    className="modal-content"
                    style={{
                      maxWidth: '620px',
                      width: '100%',
                      maxHeight: '90vh',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                      background: '#ffffff'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                        padding: '18px 24px',
                        color: '#ffffff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexShrink: 0
                      }}
                    >
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                           Submit Faculty Leave Application
                        </h3>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', opacity: 0.9 }}>
                          Faculty: {currentTeacherName} (Mathematics) &bull; For Principal Approval
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsApplyLeaveOpen(false)}
                        style={{
                          background: 'rgba(255, 255, 255, 0.2)',
                          border: 'none',
                          color: '#ffffff',
                          fontSize: '1.2rem',
                          cursor: 'pointer',
                          borderRadius: '50%',
                          width: '32px',
                          height: '32px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700
                        }}
                      >
                        ✕
                      </button>
                    </div>

                    <form
                      onSubmit={handleApplyLeaveSubmit}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        overflowY: 'auto',
                        minHeight: 0
                      }}
                    >
                      <div style={{ padding: '24px', flex: 1 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                          <div className="wizard-field">
                            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                              Leave Category <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <select
                              value={leaveForm.leaveType}
                              onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 600 }}
                            >
                              <option value="Casual Leave">Casual Leave (CL)</option>
                              <option value="Medical Leave">Medical Leave (ML)</option>
                              <option value="Duty Leave">Duty / Official Leave (OD)</option>
                              <option value="Earned Leave">Earned Leave (EL)</option>
                              <option value="Special Permission">Special Permission (Half-Day)</option>
                            </select>
                          </div>

                          <div className="wizard-field">
                            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                              Substitute Teacher for Classes
                            </label>
                            <select
                              value={leaveForm.substituteTeacher}
                              onChange={(e) => setLeaveForm({ ...leaveForm, substituteTeacher: e.target.value })}
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 600 }}
                            >
                              <option value="Dr. Anandhi Rajan (Physics)">Dr. Anandhi Rajan (Physics)</option>
                              <option value="Mr. Vijay Ananth (Computer Science)">Mr. Vijay Ananth (Computer Science)</option>
                              <option value="Mrs. Selvi Murugan (Chemistry)">Mrs. Selvi Murugan (Chemistry)</option>
                              <option value="Mr. Ramanathan K. (Computer)">Mr. Ramanathan K. (Computer)</option>
                              <option value="Mrs. Jayanthi S. (English)">Mrs. Jayanthi S. (English)</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                          <div className="wizard-field">
                            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                              From Date <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <input
                              type="date"
                              required
                              value={leaveForm.fromDate}
                              onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })}
                              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 600 }}
                            />
                          </div>

                          <div className="wizard-field">
                            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                              To Date <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <input
                              type="date"
                              required
                              min={leaveForm.fromDate}
                              value={leaveForm.toDate}
                              onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })}
                              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 600 }}
                            />
                          </div>
                        </div>

                        <div className="wizard-field" style={{ marginBottom: '16px' }}>
                          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                            Reason & Explanation for Leave <span style={{ color: '#ef4444' }}>*</span>
                          </label>
                          <textarea
                            required
                            rows="3"
                            placeholder="e.g. Attending family function in Madurai / Medical appointment / University paper valuation duty"
                            value={leaveForm.reason}
                            onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                          />
                        </div>

                        <div className="wizard-field" style={{ marginBottom: '8px' }}>
                          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                            Emergency Contact Phone Number
                          </label>
                          <input
                            type="text"
                            value={leaveForm.contactDuringLeave}
                            onChange={(e) => setLeaveForm({ ...leaveForm, contactDuringLeave: e.target.value })}
                            style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 600 }}
                          />
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          gap: '12px',
                          padding: '16px 24px',
                          background: '#f8fafc',
                          borderTop: '1px solid #e2e8f0',
                          flexShrink: 0
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setIsApplyLeaveOpen(false)}
                          style={{ padding: '9px 18px', fontWeight: 600 }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '9px 24px', fontWeight: 700, boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)' }}
                        >
                          Submit to Principal Office ➔
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {['teacher', 'staff', 'nonteaching'].includes(role) && (activeTab === 'timetable' || activeTab === 'view-timetable') && (() => {
          const classList = (data.classes && data.classes.length > 0) ? data.classes : [];
          const activeClassSelection = teacherTimetableClass || currentTeacherClass || (classList[0] ? classList[0].name : 'Grade 10-A');
          const selectedClassObj = classList.find((c) => isClassMatch(c.name, activeClassSelection)) || classList[0] || { name: activeClassSelection, room: 'A-102', teacher: currentTeacherName, strength: 38 };

          return (
            <div>
              {/* Header Mode Toggle Strip */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '8px', background: '#e2e8f0', padding: '5px', borderRadius: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setTeacherTimetableMode('personal')}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      background: teacherTimetableMode === 'personal' ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)' : 'transparent',
                      color: teacherTimetableMode === 'personal' ? '#ffffff' : '#475569',
                      boxShadow: teacherTimetableMode === 'personal' ? '0 2px 8px rgba(37,99,235,0.25)' : 'none',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    👨‍🏫 My Teaching Schedule (My Timetable)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeacherTimetableMode('classroom')}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      background: teacherTimetableMode === 'classroom' ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)' : 'transparent',
                      color: teacherTimetableMode === 'classroom' ? '#ffffff' : '#475569',
                      boxShadow: teacherTimetableMode === 'classroom' ? '0 2px 8px rgba(16,185,129,0.25)' : 'none',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    🏫 Classroom Timetable (Class Timetable)
                  </button>
                </div>

                {teacherTimetableMode === 'classroom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <label style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>Select Class Timetable:</label>
                    <select
                      value={activeClassSelection}
                      onChange={(e) => setTeacherTimetableClass(e.target.value)}
                      style={{ padding: '8px 16px', borderRadius: '8px', border: '2px solid #059669', fontWeight: 800, color: '#065f46', background: '#ecfdf5', cursor: 'pointer' }}
                    >
                      {classList.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} {isStaffMatch(c.teacher, currentTeacherName) ? '⭐ (Your Mentored Class)' : `(${c.teacher})`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Mode 1: Personal Teaching Schedule */}
              {teacherTimetableMode === 'personal' && (
                <div>
                  <div className="portal-card" style={{ marginBottom: '20px', borderLeftColor: 'var(--color-primary)', padding: '16px 20px', background: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h3 style={{ color: 'var(--color-primary)', margin: '0 0 4px 0', fontSize: '1.25rem', fontWeight: 800 }}>
                          My Teaching Schedule &mdash; {currentTeacherName}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
                          {activeTeacherRecord?.subject ? <>Department: <strong>{activeTeacherRecord.subject}</strong> &bull; </> : null}
                          {activeTeacherRecord?.class ? <>Class Teacher: <strong>{activeTeacherRecord.class}</strong> &bull; </> : null}
                          Assigned by Principal Office &bull; Status: <span className="badge badge-success" style={{ marginLeft: '4px' }}>Active</span>
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className={`badge ${teacherSlots.length > 0 ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.85rem', padding: '6px 12px', fontWeight: 700 }}>
                          {teacherSlots.length > 0 ? `✓ ${teacherSlots.length} Active Teaching Periods` : 'No Periods Assigned Yet'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {teacherSlots.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px', background: '#f8fafc', borderRadius: '14px', border: '2px dashed #cbd5e1', margin: '10px 0' }}>
                      <div style={{ fontSize: '2.8rem', marginBottom: '12px' }}>📅</div>
                      <h4 style={{ margin: '0 0 8px 0', color: '#1e3a8a', fontWeight: 800, fontSize: '1.15rem' }}>
                        No Teaching Periods Currently Assigned for {currentTeacherName}
                      </h4>
                      <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem', maxWidth: '580px', marginInline: 'auto' }}>
                        When the Principal or School Administrator assigns classroom periods to <em>{currentTeacherName}</em>, they will automatically appear live here in real time.
                      </p>
                    </div>
                  ) : (
                    <div className="table-responsive" style={{ background: '#ffffff', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                      <table className="timetable-grid" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '2px solid rgba(30,58,138,0.12)' }}>
                            <th style={{ padding: '12px 14px', minWidth: '130px', textAlign: 'left', fontWeight: 800, color: '#1e3a8a' }}>Time / Period</th>
                            {days.map((d) => (
                              <th key={d} style={{ padding: '12px 14px', minWidth: '110px', fontWeight: 800, color: '#1e3a8a' }}>{d}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {periods.map((p) => (
                            <tr key={p.period} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td data-label="Period" style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--color-primary)', background: '#fafbfc' }}>
                                <div style={{ fontSize: '0.92rem' }}>Period {p.period}</div>
                                <div style={{ fontSize: '0.74rem', fontWeight: 500, color: '#64748b', marginTop: '2px' }}>{p.time}</div>
                              </td>
                              {days.map((day) => {
                                const slot = teacherSlots.find((s) => {
                                  const slotDay = (s.day || '').toLowerCase();
                                  const targetDay = day.toLowerCase();
                                  const dayMatches = slotDay === targetDay || slotDay.slice(0, 3) === targetDay.slice(0, 3);
                                  return dayMatches && parseInt(s.period) === p.period;
                                });
                                if (slot) {
                                  return (
                                    <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                      <div style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)', borderLeft: '3.5px solid #16a34a', padding: '10px 8px', borderRadius: '6px', textAlign: 'left', boxShadow: '0 2px 6px rgba(22, 163, 74, 0.12)' }}>
                                        <div style={{ fontWeight: 800, color: '#14532d', fontSize: '0.88rem' }}>{slot.className}</div>
                                        <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 600, marginTop: '2px' }}>{slot.subject}</div>
                                      </div>
                                    </td>
                                  );
                                } else {
                                  return (
                                    <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                      <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: '10px 8px', borderRadius: '6px', textAlign: 'center', color: '#94a3b8', fontSize: '0.76rem', fontWeight: 500 }}>
                                        <em>Free Period</em>
                                      </div>
                                    </td>
                                  );
                                }
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Mode 2: Classroom Schedule (Full class timetable) */}
              {teacherTimetableMode === 'classroom' && (
                <div>
                  {/* Classroom Details Summary */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '14px 18px', marginBottom: '18px' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Viewing Section</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#14532d', marginTop: '2px' }}>{selectedClassObj.name}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Class Mentor / Teacher</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                        {selectedClassObj.teacher} {isStaffMatch(selectedClassObj.teacher, currentTeacherName) && <span className="badge badge-success" style={{ marginLeft: '6px' }}>You</span>}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Room Location</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>Room {selectedClassObj.room}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Classroom Strength</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#2563eb', marginTop: '2px' }}>{selectedClassObj.strength} Students Enrolled</div>
                    </div>
                  </div>

                  {/* Complete Classroom Timetable Grid */}
                  <div className="table-responsive" style={{ background: '#ffffff', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                    <table className="timetable-grid" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid rgba(16,185,129,0.2)' }}>
                          <th style={{ padding: '12px 14px', minWidth: '130px', textAlign: 'left', fontWeight: 800, color: '#065f46' }}>Time / Period</th>
                          {days.map((d) => (
                            <th key={d} style={{ padding: '12px 14px', minWidth: '120px', fontWeight: 800, color: '#065f46' }}>{d}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {periods.map((p) => (
                          <tr key={p.period} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td data-label="Period" style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: '#065f46', background: '#fafbfc' }}>
                              <div style={{ fontSize: '0.92rem' }}>Period {p.period}</div>
                              <div style={{ fontSize: '0.74rem', fontWeight: 500, color: '#64748b', marginTop: '2px' }}>{p.time}</div>
                            </td>
                            {days.map((day) => {
                              const slot = (data.classTimetables || []).find(
                                (s) => isClassMatch(s.className, selectedClassObj.name) && s.day === day && parseInt(s.period) === p.period
                              );

                              if (slot) {
                                const isMySlot = isStaffMatch(slot.teacherName, currentTeacherName);
                                return (
                                  <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                    <div
                                      style={{
                                        background: isMySlot ? 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' : 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                        borderLeft: isMySlot ? '3.5px solid #16a34a' : '3.5px solid #2563eb',
                                        padding: '10px 8px',
                                        borderRadius: '6px',
                                        textAlign: 'left',
                                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)'
                                      }}
                                    >
                                      <div style={{ fontWeight: 800, color: isMySlot ? '#14532d' : '#1e3a8a', fontSize: '0.88rem' }}>
                                        {slot.subject}
                                      </div>
                                      <div style={{ fontSize: '0.78rem', color: isMySlot ? '#166534' : '#2563eb', fontWeight: 700, marginTop: '2px' }}>
                                        {isMySlot ? '⭐ You (Assigned)' : `👨‍🏫 ${slot.teacherName}`}
                                      </div>
                                    </div>
                                  </td>
                                );
                              } else {
                                return (
                                  <td key={day} data-label={`${day} Period ${p.period}`} style={{ padding: '8px' }}>
                                    <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: '10px 8px', borderRadius: '6px', textAlign: 'center', color: '#94a3b8', fontSize: '0.76rem', fontWeight: 500 }}>
                                      <em>Free Period</em>
                                    </div>
                                  </td>
                                );
                              }
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {role === 'student' && activeTab === 'view-dashboard' && (() => {
          const studentRoll = currentStudentRoll;
          const currentStudent = activeStudentRecord || (data.students || []).find((s) => s.roll === studentRoll);
          const studentClass = currentStudent?.class || user?.class || 'Grade 10-A';
          const studentHw = (data.assignments || []).filter((h) => isClassMatch(h.grade, studentClass) || h.grade === 'All Grades' || !h.grade);
          const upcomingExams = (data.exams || []).filter((x) => isClassMatch(x.grade, studentClass) || x.grade === 'All Grades' || !x.grade);

          const logs = (data.attendanceLogs || []).filter((l) => isClassMatch(l.className, studentClass));
          const studentLogs = logs.filter((l) => l.records && getStudentAttendanceStatus(l.records, studentRoll) !== undefined);
          const totalDays = studentLogs.length;
          const presentDays = studentLogs.filter((l) => getStudentAttendanceStatus(l.records, studentRoll) === 'present').length;
          const dynamicRate = totalDays > 0 ? `${Math.round((presentDays / totalDays) * 100)}%` : (currentStudent?.attendance || '96%');

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div className="portal-card" style={{ borderLeft: '4px solid #10b981', margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, color: '#334155', fontSize: '0.95rem' }}>My Attendance Rate</h4>
                    <span style={{ fontSize: '1.4rem' }}></span>
                  </div>
                  <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#10b981', margin: '8px 0 4px 0' }}>{dynamicRate}</p>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    {presentDays} of {totalDays} logged days attended
                  </p>
                </div>

                <div className="portal-card" style={{ borderLeft: '4px solid #f59e0b', margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, color: '#334155', fontSize: '0.95rem' }}>Pending Homework</h4>
                    <span style={{ fontSize: '1.4rem' }}></span>
                  </div>
                  <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#f59e0b', margin: '8px 0 4px 0' }}>
                    {studentHw.length} <span style={{ fontSize: '1.1rem', fontWeight: 500, color: '#64748b' }}>Tasks</span>
                  </p>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    {studentHw.length > 0 ? `Next: ${studentHw[0].title}` : 'All caught up!'}
                  </p>
                </div>

                <div className="portal-card" style={{ borderLeft: '4px solid #3b82f6', margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, color: '#334155', fontSize: '0.95rem' }}>Upcoming Exams</h4>
                    <span style={{ fontSize: '1.4rem' }}></span>
                  </div>
                  <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#3b82f6', margin: '8px 0 4px 0' }}>
                    {upcomingExams.length} <span style={{ fontSize: '1.1rem', fontWeight: 500, color: '#64748b' }}>Scheduled</span>
                  </p>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    {upcomingExams.length > 0 ? (upcomingExams[0].name || `${studentClass} Examination`) : `${studentClass} Assessment`}
                  </p>
                </div>

                {(() => {
                  let studentFeeRec = feeRecords.find(r => r.roll === studentRoll || r.studentId === studentRoll || (currentStudent && r.name === currentStudent.name));
                  if (!studentFeeRec && currentStudent?.feeItems && currentStudent.feeItems.length > 0) {
                    const rawTotal = currentStudent.feeItems.reduce((acc, it) => acc + (parseFloat(it.netAmount || it.amount) || 0), 0);
                    const rawPaid = currentStudent.feeItems.reduce((acc, it) => acc + (parseFloat(it.paidAmount) || 0), 0);
                    const rawDue = Math.max(0, rawTotal - rawPaid);
                    studentFeeRec = {
                      due: `₹${rawDue.toLocaleString('en-IN')}`,
                      status: rawDue === 0 ? 'PAID' : (rawPaid > 0 ? 'PARTIAL' : 'PENDING')
                    };
                  }
                  const hasDue = studentFeeRec ? studentFeeRec.status !== 'PAID' : false;
                  const dueAmt = studentFeeRec ? studentFeeRec.due : '₹0';
                  return (
                    <div
                      className="portal-card"
                      style={{
                        borderLeft: `4px solid ${hasDue ? '#ef4444' : '#10b981'}`,
                        margin: 0,
                        cursor: 'pointer'
                      }}
                      onClick={() => setActiveTab && setActiveTab('fee-reminders')}
                      title="Click to view full fee billing and dues"
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0, color: '#334155', fontSize: '0.95rem' }}>Fee Dues & Status</h4>
                        <span style={{ fontSize: '1.4rem' }}></span>
                      </div>
                      <p style={{ fontSize: '2.2rem', fontWeight: 800, color: hasDue ? '#ef4444' : '#10b981', margin: '8px 0 4px 0' }}>
                        {hasDue ? dueAmt : 'Cleared ✓'}
                      </p>
                      <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0, display: 'flex', justifyContent: 'space-between' }}>
                        <span>Status: <strong>{studentFeeRec?.status || 'PAID'}</strong></span>
                        <span style={{ color: '#2563eb', fontWeight: 600 }}>View Details &rarr;</span>
                      </p>
                    </div>
                  );
                })()}
              </div>

              
              <div className="portal-card" style={{ margin: 0, padding: '22px', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '1.15rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span></span> Pending Homework & Assignments
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                      Review assignments assigned to your class ({studentClass}) and submit before the deadline.
                    </p>
                  </div>
                  {setActiveTab && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => setActiveTab('submit-assignments')}
                      style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                    >
                      Go to Submission Portal →
                    </button>
                  )}
                </div>

                {studentHw.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 20px', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}></div>
                    <h4 style={{ margin: '0 0 6px 0', color: '#1e293b' }}>No Pending Homework</h4>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>You have completed all assigned tasks or none have been assigned yet.</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                    {studentHw.map((hw) => (
                      <div
                        key={hw.id}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderLeft: '4px solid #f59e0b',
                          borderRadius: '10px',
                          padding: '16px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '12px',
                          transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', gap: '8px' }}>
                            <span
                              style={{
                                background: '#eff6ff',
                                color: '#1d4ed8',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '0.78rem',
                                fontWeight: 700
                              }}
                            >
                              {hw.subject || 'General'}
                            </span>
                            <span
                              style={{
                                background: '#fef3c7',
                                color: '#b45309',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '0.78rem',
                                fontWeight: 700
                              }}
                            >
                              ⏳ Due: {hw.due}
                            </span>
                          </div>

                          <h4 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', color: '#0f172a', fontWeight: 700 }}>
                            {hw.title}
                          </h4>

                          <p style={{ margin: '0 0 10px 0', color: '#475569', fontSize: '0.86rem', lineHeight: '1.45' }}>
                            {hw.instructions || 'Follow the instructions provided in your syllabus or textbook.'}
                          </p>

                          {hw.attachmentName && (
                            <div style={{ background: '#f1f5f9', padding: '6px 10px', borderRadius: '6px', fontSize: '0.78rem', color: '#0f766e', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span></span>
                              <span>Reference doc: <strong>{hw.attachmentName}</strong></span>
                            </div>
                          )}
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#64748b', marginBottom: '12px' }}>
                            <span>Assigned: <strong style={{ color: '#1e293b' }}>{hw.givenDate || hw.assignedDate || 'Recent'}</strong></span>
                            <span>By: <strong style={{ color: '#1e293b' }}>{hw.assignedBy || 'Subject Teacher'}</strong></span>
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', fontSize: '0.82rem', padding: '8px 12px', borderRadius: '6px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                            onClick={() => {
                              if (setActiveTab) {
                                setActiveTab('submit-assignments');
                              } else {
                                setFeedback({
                                  title: 'Submit Assignment',
                                  body: `Please navigate to "Submit Homework & Assignments" tab to upload your solution for ${hw.title}.`
                                });
                              }
                            }}
                          >
                            <span></span> Submit Solution Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {(role === 'student' || role === 'parent') && (activeTab === 'check-attendance' || activeTab === 'attendance-tracking') && (() => {
          const studentRoll = currentStudentRoll;
          const currentStudent = activeStudentRecord || (data.students || []).find((s) => s.roll === studentRoll || (s.roll && s.roll.toLowerCase() === String(studentRoll).toLowerCase()));
          const studentClass = currentStudent?.class || user?.class || 'Grade 10-A';
          const logs = (data.attendanceLogs || [])
            .filter((l) => isClassMatch(l.className, studentClass))
            .sort((a, b) => new Date(b.date || b.timestamp || 0) - new Date(a.date || a.timestamp || 0));

          const studentLogs = logs.filter((l) => l.records && getStudentAttendanceStatus(l.records, studentRoll) !== undefined);
          const totalDays = studentLogs.length;
          const presentDays = studentLogs.filter((l) => getStudentAttendanceStatus(l.records, studentRoll) === 'present').length;
          const absentDays = totalDays - presentDays;
          const attendancePercent = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : (parseInt(currentStudent?.attendance) || 96);

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div className="portal-card" style={{ margin: 0, padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', color: '#0f172a' }}>
                       Student Attendance & Real-Time Tracking
                    </h3>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                      Live records recorded and locked by Class Teacher ({studentClass}) &bull; Student: <strong style={{ color: '#1e293b' }}>{currentStudent?.name || user?.name || 'Student'}</strong> (Roll No: <strong>{studentRoll}</strong>)
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="badge badge-info" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      🟢 Live Biometric & Roll-Call Synced
                    </span>
                    <span className="badge badge-success" style={{ fontSize: '0.85rem', padding: '6px 12px', fontWeight: 700 }}>
                      ✓ Overall: {attendancePercent}%
                    </span>
                  </div>
                </div>

                <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', borderLeft: '4px solid #3b82f6' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total Logged School Days</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e293b', marginTop: '4px' }}>{totalDays} Days</div>
                  </div>
                  <div style={{ background: '#f0fdf4', padding: '14px', borderRadius: '8px', borderLeft: '4px solid #10b981' }}>
                    <div style={{ fontSize: '0.8rem', color: '#15803d' }}>Days Present</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{presentDays} Days</div>
                  </div>
                  <div style={{ background: '#fef2f2', padding: '14px', borderRadius: '8px', borderLeft: '4px solid #ef4444' }}>
                    <div style={{ fontSize: '0.8rem', color: '#b91c1c' }}>Days Absent</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626', marginTop: '4px' }}>{absentDays} Days</div>
                  </div>
                </div>
              </div>

              
              <div className="portal-card" style={{ margin: 0, padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h4 style={{ margin: 0, color: '#0f172a', fontSize: '1.05rem' }}>
                     Daily Attendance History & Staff Sign-off
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Showing all verified dates for {studentClass}</span>
                </div>

                {logs.length === 0 ? (
                  <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>No attendance records logged yet for {studentClass}.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="sa-schools-table" style={{ width: '100%' }}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Class</th>
                          <th>Teacher / Staff</th>
                          <th>Status</th>
                          <th>Recorded Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logs.map((log, idx) => {
                          const status = getStudentAttendanceStatus(log.records, studentRoll) || 'present';
                          const isPresent = status === 'present';
                          return (
                            <tr key={idx} style={{ background: idx === 0 ? 'rgba(59, 130, 246, 0.03)' : 'transparent' }}>
                              <td data-label="Date">
                                <strong>{log.date}</strong>
                                {idx === 0 && (
                                  <span style={{ marginLeft: '8px', background: '#dbeafe', color: '#1d4ed8', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                    Latest
                                  </span>
                                )}
                              </td>
                              <td data-label="Class">{log.className}</td>
                              <td data-label="Teacher / Staff">{log.markedBy || 'Class Teacher'}</td>
                              <td data-label="Status">
                                <span
                                  className={`badge ${isPresent ? 'badge-success' : 'badge-danger'}`}
                                  style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 700,
                                    padding: '4px 10px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                >
                                  {isPresent ? '✓ Present' : '✕ Absent'}
                                </span>
                              </td>
                              <td data-label="Recorded Time" style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:15 AM'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {(role === 'student' || role === 'parent') && (activeTab === 'view-timetable' || activeTab === 'timetable') && (() => {
          const studentRoll = currentStudentRoll;
          const currentStudent = activeStudentRecord || (data.students || []).find((s) => s.roll === studentRoll || (s.roll && s.roll.toLowerCase() === String(studentRoll).toLowerCase()));
          const studentClass = currentStudent?.class || user?.class || 'Grade 10-A';
          const classList = (data.classes && data.classes.length > 0) ? data.classes : [];
          const matchedClassObj = classList.find((c) => isClassMatch(c.name, studentClass));
          const assignedClassTeacher = matchedClassObj?.teacher || 'Class Teacher';
          const classRoom = matchedClassObj?.room || 'Room 102';

          const classTimetableSlots = (data.classTimetables || []).filter((s) => isClassMatch(s.className, studentClass));
          const totalAssignedSlots = classTimetableSlots.length;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="portal-card" style={{ margin: 0, borderLeftColor: 'var(--color-primary)', padding: '18px 22px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', color: 'var(--color-primary)', fontSize: '1.25rem', fontWeight: 800 }}>
                      Weekly Class Schedule &mdash; {studentClass}
                    </h3>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                      Live schedule published by School Principal &bull; Class Incharge: <strong style={{ color: '#1e293b' }}>{assignedClassTeacher}</strong> &bull; Room: <strong>{classRoom}</strong> &bull; Enrolled: <strong>{currentStudent?.name || user?.name || 'Student'}</strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="badge badge-success" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      🟢 Live Synced with Principal Timetable
                    </span>
                    <span className="badge badge-info" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                      {totalAssignedSlots} Assigned Periods / Week
                    </span>
                  </div>
                </div>
              </div>

              <div className="table-responsive" style={{ background: '#ffffff', borderRadius: '12px', padding: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <table className="timetable-grid" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
                  <thead>
                    <tr style={{ background: 'var(--color-bg-light)', borderBottom: '2px solid rgba(30,58,138,0.15)' }}>
                      <th style={{ padding: '12px', minWidth: '120px', textAlign: 'left' }}>Time / Period</th>
                      {days.map((d) => (
                        <th key={d} style={{ padding: '12px', minWidth: '110px' }}>{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((p) => (
                      <tr key={p.period} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                        <td data-label="Period" style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, color: 'var(--color-primary)', background: 'rgba(30,58,138,0.02)' }}>
                          <div>Period {p.period}</div>
                          <div style={{ fontSize: '0.72rem', fontWeight: 'normal', color: 'var(--color-text-light)' }}>{p.time}</div>
                        </td>
                        {days.map((day) => {
                          const slot = classTimetableSlots.find((s) => s.day === day && parseInt(s.period) === p.period);
                          return (
                            <td key={day} style={{ padding: '6px' }}>
                              {slot ? (
                                <div style={{
                                  background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                  borderLeft: '4px solid #2563eb',
                                  padding: '10px 8px',
                                  borderRadius: '8px',
                                  textAlign: 'left',
                                  boxShadow: '0 1px 3px rgba(37,99,235,0.08)'
                                }}>
                                  <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.84rem' }}>{slot.subject}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600, marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span>👨‍🏫</span> {slot.teacherName || 'Faculty Instructor'}
                                  </div>
                                </div>
                              ) : (
                                <div style={{
                                  background: '#f8fafc',
                                  border: '1px dashed #cbd5e1',
                                  padding: '10px 8px',
                                  borderRadius: '8px',
                                  textAlign: 'center',
                                  color: '#94a3b8',
                                  fontSize: '0.75rem',
                                  fontStyle: 'italic'
                                }}>
                                  Free Period / Self Study
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {role === 'student' && activeTab === 'submit-assignments' && (() => {
          const studentClass = activeStudentRecord?.class || user?.class || 'Grade 10-A';
          const studentHw = (data.assignments || []).filter((h) => isClassMatch(h.grade, studentClass) || h.grade === 'All Grades' || !h.grade);
          const studentRoll = currentStudentRoll;
          const mySubmissions = (data.assignmentSubmissions || []).filter(
            (s) => s.studentRoll === studentRoll || (s.studentRoll && s.studentRoll.toLowerCase() === String(studentRoll).toLowerCase())
          );

          const activeHwId = submissionForm.assignmentId || (studentHw[0] ? studentHw[0].id : '');

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="wizard-form-box" style={{ maxWidth: '720px', width: '100%', margin: '0 auto', background: 'var(--color-bg-white)', borderRadius: 'var(--radius-md)', padding: '24px', boxShadow: 'var(--shadow-sm)', border: '1px solid #e2e8f0' }}>
                <div className="wizard-header-strip">
                  <div className="wizard-header-icon" style={{ background: 'rgba(30, 58, 138, 0.08)', color: 'var(--color-primary)' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                  </div>
                  <div className="wizard-header-titles">
                    <h4>Submit Student Assignment Solution</h4>
                    <p>Upload your completed exercise docs, homework solution files, or projects for evaluation by your class teachers ({studentClass}).</p>
                  </div>
                </div>
                <form onSubmit={handleStudentSubmitAssignment}>
                  <div className="wizard-grid-2">
                    <div className="wizard-field span-2">
                      <label>Select Assignment / Subject <span className="req">*</span></label>
                      <select
                        required
                        value={activeHwId}
                        onChange={(e) => setSubmissionForm({ ...submissionForm, assignmentId: e.target.value })}
                        style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600, color: '#1e3a8a' }}
                      >
                        {studentHw && studentHw.length > 0 ? (
                          studentHw.map((hw) => {
                            const isSubmitted = mySubmissions.some((s) => s.assignmentId === hw.id);
                            return (
                              <option key={hw.id} value={hw.id}>
                                {hw.subject ? `${hw.subject} — ` : ''}{hw.title} (Due: {hw.due}) {isSubmitted ? '✓ [Submitted]' : '⏳ [Pending]'}
                              </option>
                            );
                          })
                        ) : (
                          <option value="HW01">General Assignment Submission</option>
                        )}
                      </select>
                    </div>

                    <div className="wizard-field span-2">
                      <label>Upload Document / Solution File <span className="req">*</span></label>
                      <input
                        type="file"
                        ref={submissionFileInputRef}
                        required={!submissionForm.fileName}
                        onChange={(e) => {
                          const file = e.target.files && e.target.files[0];
                          if (file) {
                            const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                            setSubmissionForm({
                              ...submissionForm,
                              fileName: file.name,
                              fileSize: `${sizeMb} MB`,
                              fileType: file.name.split('.').pop().toUpperCase()
                            });
                          }
                        }}
                        style={{ padding: '10px', border: '2px dashed #cbd5e1', background: '#f8fafc', borderRadius: '8px', width: '100%' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                        <small style={{ color: '#64748b', fontSize: '0.78rem' }}>Accepted formats: PDF, DOCX, JPG, PNG (Max size: 15MB)</small>
                        {submissionForm.fileName && (
                          <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>
                            Selected: {submissionForm.fileName} ({submissionForm.fileSize})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="wizard-field span-2">
                      <label>Student Notes / Working Details (Optional)</label>
                      <textarea
                        rows="3"
                        placeholder="Add any notes, step numbers completed, or questions for your subject teacher..."
                        value={submissionForm.notes}
                        onChange={(e) => setSubmissionForm({ ...submissionForm, notes: e.target.value })}
                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      ></textarea>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                    <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '9px 24px', fontWeight: 700 }}>
                      Upload & Submit Assignment ✓
                    </button>
                  </div>
                </form>
              </div>

              {/* Student Submissions History Table */}
              <div className="portal-card" style={{ margin: 0, padding: '22px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, color: '#0f172a', fontSize: '1.05rem', fontWeight: 700 }}>
                      My Completed Submissions & Teacher Feedback
                    </h4>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.82rem' }}>
                      Track evaluated scores, review remarks, and submission timestamps.
                    </p>
                  </div>
                  <span className="badge badge-info" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                    {mySubmissions.length} Submissions Logged
                  </span>
                </div>

                {mySubmissions.length === 0 ? (
                  <p style={{ color: '#64748b', textAlign: 'center', padding: '24px 0', margin: 0 }}>
                    No assignment submissions logged yet. Select a homework task above to submit your solution.
                  </p>
                ) : (
                  <div className="table-responsive">
                    <table className="sa-schools-table" style={{ width: '100%' }}>
                      <thead>
                        <tr>
                          <th>Assignment</th>
                          <th>Subject</th>
                          <th>Submitted Date</th>
                          <th>Solution File</th>
                          <th>Evaluation Status</th>
                          <th>Teacher Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mySubmissions.map((sub) => {
                          const isReviewed = sub.status === 'Reviewed';
                          return (
                            <tr key={sub.id}>
                              <td data-label="Assignment">
                                <strong style={{ color: '#1e3a8a' }}>{sub.assignmentTitle}</strong>
                                {sub.studentNotes && (
                                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                                    "{sub.studentNotes}"
                                  </div>
                                )}
                              </td>
                              <td data-label="Subject">{sub.subject}</td>
                              <td data-label="Submitted Date">{sub.submittedDate}</td>
                              <td data-label="Solution File">
                                <span className="badge badge-success" style={{ fontSize: '0.78rem' }}>
                                  📄 {sub.fileName || 'Solution.pdf'}
                                </span>
                              </td>
                              <td data-label="Evaluation Status">
                                <span className={`badge ${isReviewed ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                                  {isReviewed ? `✓ ${sub.grade || 'Graded'}` : '⏳ Pending Review'}
                                </span>
                              </td>
                              <td data-label="Teacher Remarks">
                                <span style={{ fontSize: '0.82rem', color: sub.teacherRemarks ? '#047857' : '#94a3b8' }}>
                                  {sub.teacherRemarks || 'No feedback remarks yet.'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {(role === 'student' || role === 'parent') && (activeTab === 'view-homework' || activeTab === 'homework') && (() => {
          const studentRoll = currentStudentRoll;
          const currentStudent = activeStudentRecord || (data.students || []).find((s) => s.roll === studentRoll || (s.roll && s.roll.toLowerCase() === String(studentRoll).toLowerCase()));
          const studentClass = currentStudent?.class || user?.class || 'Grade 10-A';
          const studentHw = (data.assignments || []).filter((h) => isClassMatch(h.grade, studentClass) || h.grade === 'All Grades' || !h.grade);
          const mySubmissions = (data.assignmentSubmissions || []).filter(
            (s) => s.studentRoll === studentRoll || (s.studentRoll && s.studentRoll.toLowerCase() === String(studentRoll).toLowerCase())
          );

          const displayedHw = studentHw.filter((hw) => {
            const isSub = mySubmissions.some((s) => s.assignmentId === hw.id);
            if (homeworkFilterStatus === 'Pending') return !isSub;
            if (homeworkFilterStatus === 'Submitted') return isSub;
            return true;
          });

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="sa-schools-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
                <div className="sa-filter-segment" style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`sa-filter-tab ${homeworkFilterStatus === 'All' ? 'active' : ''}`}
                    onClick={() => setHomeworkFilterStatus('All')}
                  >
                    All Assignments ({studentHw.length})
                  </button>
                  <button
                    type="button"
                    className={`sa-filter-tab ${homeworkFilterStatus === 'Pending' ? 'active' : ''}`}
                    onClick={() => setHomeworkFilterStatus('Pending')}
                  >
                    Pending Action ({studentHw.filter((h) => !mySubmissions.some((s) => s.assignmentId === h.id)).length})
                  </button>
                  <button
                    type="button"
                    className={`sa-filter-tab ${homeworkFilterStatus === 'Submitted' ? 'active' : ''}`}
                    onClick={() => setHomeworkFilterStatus('Submitted')}
                  >
                    Submitted & Done ({studentHw.filter((h) => mySubmissions.some((s) => s.assignmentId === h.id)).length})
                  </button>
                </div>
                {role === 'student' && setActiveTab && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab('submit-assignments')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                  >
                    Go to Submission Portal →
                  </button>
                )}
              </div>

              {displayedHw.length === 0 ? (
                <div className="portal-card" style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b', borderRadius: '12px' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📚</div>
                  <h4>No Homework In This Category</h4>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>All homework assignments for {studentClass} are up to date.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                  {displayedHw.map((hw) => {
                    const mySub = mySubmissions.find((s) => s.assignmentId === hw.id);
                    const isSubmitted = !!mySub;

                    return (
                      <div
                        key={hw.id}
                        className="portal-card"
                        style={{
                          margin: 0,
                          borderLeft: `4px solid ${isSubmitted ? '#10b981' : '#f59e0b'}`,
                          borderRadius: '10px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                            <span className="badge badge-info" style={{ fontSize: '0.8rem' }}>{hw.subject || 'General'}</span>
                            <span className={`badge ${isSubmitted ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                              {isSubmitted ? `✓ Submitted (${mySub.submittedDate})` : `⏳ Due: ${hw.due}`}
                            </span>
                          </div>
                          <h4 style={{ margin: '0 0 8px 0', fontSize: '1.08rem', color: '#0f172a', fontWeight: 700 }}>{hw.title}</h4>
                          <p style={{ margin: '0 0 12px 0', color: '#475569', fontSize: '0.88rem', lineHeight: '1.5' }}>{hw.instructions}</p>

                          {hw.attachmentName && (
                            <div style={{ background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', fontSize: '0.82rem', color: '#047857', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>📎</span> Reference Sheet: <strong>{hw.attachmentName}</strong>
                            </div>
                          )}

                          {isSubmitted && (
                            <div style={{ background: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#166534', fontWeight: 700 }}>
                                <span>Evaluation: {mySub.status === 'Reviewed' ? mySub.grade : 'Under Teacher Review'}</span>
                                <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>{mySub.status}</span>
                              </div>
                              {mySub.teacherRemarks && (
                                <div style={{ fontSize: '0.78rem', color: '#15803d', marginTop: '4px', fontStyle: 'italic' }}>
                                  Teacher Remarks: "{mySub.teacherRemarks}"
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#64748b', marginBottom: '10px' }}>
                            <span>Given: <strong style={{ color: '#0f172a' }}>{hw.givenDate || hw.assignedDate || 'Recent'}</strong></span>
                            <span>Assigned By: <strong style={{ color: '#1e293b' }}>{hw.assignedBy || 'Faculty'}</strong></span>
                          </div>

                          {role === 'student' && (
                            <button
                              type="button"
                              className={`btn ${isSubmitted ? 'btn-outline' : 'btn-primary'} btn-sm`}
                              style={{ width: '100%', fontSize: '0.82rem', padding: '7px 12px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                              onClick={() => {
                                setSubmissionForm((prev) => ({ ...prev, assignmentId: hw.id }));
                                if (setActiveTab) {
                                  setActiveTab('submit-assignments');
                                } else {
                                  setFeedback({
                                    title: 'Submit Homework Solution',
                                    body: `Navigate to "Submit Homework & Assignments" tab to upload your answers for ${hw.title}.`
                                  });
                                }
                              }}
                            >
                              {isSubmitted ? '✏️ Re-upload / Update Solution' : '📤 Submit Solution Now →'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        
        {/* Exam Schedules and Dates View */}
        {activeTab === 'track-exams' && (() => {
          const allExams = data.exams || [];
          const canManageExams = role === 'principal' || role === 'teacher';

          const filteredExams = allExams
            .filter((x) => {
              if (role === 'student' || role === 'parent') {
                const targetCls = activeStudentRecord?.class || user?.class || 'Grade 10-A';
                return isClassMatch(x.grade, targetCls) || x.grade === 'All Grades' || !x.grade;
              }
              if (examGradeFilter === 'All') return true;
              return isClassMatch(x.grade, examGradeFilter);
            });

          // Group exams into distinct Timetable Series
          const examGroupsMap = new Map();
          filteredExams.forEach((ex) => {
            const seriesKey = `${(ex.name || 'Examination').trim()}___${(ex.grade || 'All Grades').trim()}`;
            if (!examGroupsMap.has(seriesKey)) {
              examGroupsMap.set(seriesKey, {
                seriesKey,
                name: ex.name || 'Examination',
                grade: ex.grade || 'All Grades',
                uploadedBy: ex.uploadedBy || 'Principal Office',
                papers: []
              });
            }
            examGroupsMap.get(seriesKey).papers.push(ex);
          });

          const examGroups = Array.from(examGroupsMap.values()).map((grp) => {
            const sortedPapers = [...grp.papers].sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
            const dates = sortedPapers.map((p) => p.date).filter(Boolean);
            const startDate = dates.length > 0 ? dates[0] : '';
            const endDate = dates.length > 0 ? dates[dates.length - 1] : '';
            const allCompleted = sortedPapers.length > 0 && sortedPapers.every((p) => p.status === 'Completed' || p.status === 'Finished');
            const anyOngoing = sortedPapers.some((p) => p.status === 'In Progress' || p.status === 'Ongoing');
            const seriesStatus = allCompleted ? 'Completed' : (anyOngoing ? 'Ongoing' : 'Scheduled');
            return {
              ...grp,
              papers: sortedPapers,
              startDate,
              endDate,
              seriesStatus
            };
          });

          return (
            <div>
              <div className="sa-schools-header-bar" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div className="sa-filter-segment" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.92rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                     Examination Timetables & Schedules
                  </span>
                  {canManageExams && (
                    <div style={{ display: 'inline-flex', gap: '4px', marginLeft: '6px', flexWrap: 'wrap' }}>
                      {['All', ...schoolClasses].map((grd) => (
                        <button
                          key={grd}
                          type="button"
                          className={`sa-filter-tab ${examGradeFilter === grd ? 'active' : ''}`}
                          onClick={() => setExamGradeFilter(grd)}
                          style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                        >
                          {grd}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {canManageExams && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setEditingExamId(null);
                        setEditingExamSeriesKey(null);
                        setExamForm({
                          name: `Midterm Examination ${examGroups.length + 1}`,
                          grade: examGradeFilter !== 'All' ? examGradeFilter : (schoolClasses[0] || 'Grade 10-A'),
                          syllabus: '',
                          subjectsList: defaultExamSubjects
                        });
                        setIsExamModalOpen(true);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '6px' }}
                    >
                      <span>+</span>
                      <span>Schedule New Exam Timetable</span>
                    </button>
                  )}
                </div>
              </div>

              {(role === 'student' || role === 'parent') && (
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.3rem' }}>📋</span>
                  <div style={{ fontSize: '0.86rem', color: '#1e40af' }}>
                    <strong>Official Notice:</strong> Showing all published examination timetables for <strong>{user?.class || 'Grade 10-A'}</strong>. Hall tickets will be issued 3 days prior. Exam starts promptly at designated timings.
                  </div>
                </div>
              )}

              {/* Grouped Timetable Tables */}
              {examGroups.length === 0 ? (
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    padding: '48px 24px',
                    textAlign: 'center',
                    color: '#64748b'
                  }}
                >
                  <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📅</div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', color: '#0f172a' }}>
                    No Examination Timetables Found {examGradeFilter !== 'All' ? `for ${examGradeFilter}` : ''}
                  </h4>
                  <p style={{ margin: '0 0 16px 0', fontSize: '0.86rem' }}>
                    Click below to create and publish a new examination schedule in structured table format.
                  </p>
                  {canManageExams && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setEditingExamId(null);
                        setEditingExamSeriesKey(null);
                        setExamForm({
                          name: 'Midterm Examination 2026',
                          grade: examGradeFilter !== 'All' ? examGradeFilter : (schoolClasses[0] || 'Grade 10-A'),
                          syllabus: '',
                          subjectsList: defaultExamSubjects
                        });
                        setIsExamModalOpen(true);
                      }}
                    >
                      + Schedule New Exam Timetable
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  {examGroups.map((grp, gIdx) => {
                    const isFinished = grp.seriesStatus === 'Completed';
                    const getDayOfWeek = (dStr) => {
                      if (!dStr) return '—';
                      try {
                        const dt = new Date(dStr);
                        return isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('en-US', { weekday: 'short' });
                      } catch (e) {
                        return '—';
                      }
                    };

                    return (
                      <div
                        key={grp.seriesKey || gIdx}
                        style={{
                          background: '#ffffff',
                          borderRadius: '12px',
                          border: isFinished ? '1.5px solid #86efac' : '1px solid #cbd5e1',
                          boxShadow: '0 4px 15px rgba(0,0,0,0.04)',
                          overflow: 'hidden'
                        }}
                      >
                        {/* Timetable Header Bar */}
                        <div
                          style={{
                            background: isFinished ? '#f0fdf4' : '#f8fafc',
                            borderBottom: isFinished ? '1.5px solid #86efac' : '1px solid #e2e8f0',
                            padding: '14px 20px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <div style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '8px',
                              background: isFinished ? '#dcfce7' : '#eff6ff',
                              color: isFinished ? '#15803d' : '#1d4ed8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.2rem',
                              fontWeight: 800
                            }}>
                              {isFinished ? '✓' : '📋'}
                            </div>

                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>
                                  {grp.name}
                                </h3>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 10px',
                                    borderRadius: '6px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    background: '#eff6ff',
                                    color: '#1d4ed8',
                                    border: '1px solid #bfdbfe'
                                  }}
                                >
                                  {grp.grade}
                                </span>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 10px',
                                    borderRadius: '20px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    background: isFinished ? '#dcfce7' : '#fef3c7',
                                    color: isFinished ? '#15803d' : '#b45309',
                                    border: isFinished ? '1px solid #86efac' : '1px solid #fde68a'
                                  }}
                                >
                                  {isFinished ? '✓ Finished / Completed' : '⏳ Scheduled / Upcoming'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '3px' }}>
                                Date Range: <strong style={{ color: '#1e293b' }}>{grp.startDate || 'TBA'}</strong> to <strong style={{ color: '#1e293b' }}>{grp.endDate || 'TBA'}</strong> &bull; {grp.papers.length} Papers &bull; By: {grp.uploadedBy || 'Principal Office'}
                              </div>
                            </div>
                          </div>

                          {/* Series Quick Actions */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {canManageExams && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleExamSeriesStatus(grp.name, grp.grade, grp.seriesStatus)}
                                  style={{
                                    padding: '6px 12px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    borderRadius: '6px',
                                    border: isFinished ? '1px solid #cbd5e1' : '1px solid #86efac',
                                    background: isFinished ? '#ffffff' : '#dcfce7',
                                    color: isFinished ? '#475569' : '#15803d',
                                    cursor: 'pointer'
                                  }}
                                  title="Toggle exam completion status"
                                >
                                  {isFinished ? '⏳ Reopen as Scheduled' : '✓ Mark Midterm as Finished'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleEditExamSeries(grp)}
                                  style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: '6px' }}
                                  title="Edit all subjects, dates, and times for this examination"
                                >
                                  ✎ Edit Timetable
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExamSeries(grp.name, grp.grade)}
                                  style={{
                                    padding: '6px 10px',
                                    fontSize: '0.78rem',
                                    borderRadius: '6px',
                                    border: '1px solid #fecaca',
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    cursor: 'pointer'
                                  }}
                                  title="Delete this entire examination timetable"
                                >
                                  🗑️ Delete
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => window.print()}
                              style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: '6px' }}
                              title="Print or Save Timetable as PDF"
                            >
                              🖨️ Print
                            </button>
                          </div>
                        </div>

                        {/* Timetable Table */}
                        <div className="table-responsive" style={{ margin: 0 }}>
                          <table className="sa-schools-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '780px' }}>
                            <thead>
                              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                <th style={{ padding: '12px 14px', width: '40px', color: '#64748b', fontSize: '0.78rem', textAlign: 'center' }}>#</th>
                                <th style={{ padding: '12px 14px', color: '#1e3a8a', fontSize: '0.78rem', textTransform: 'uppercase' }}>Subject / Exam Paper</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>Exam Date</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>Day</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>Time Slot</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>Hall / Room</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', textAlign: 'center' }}>Max / Pass</th>
                                <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', textAlign: 'center' }}>Status</th>
                                {canManageExams && (
                                  <th style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {grp.papers.map((ex, pIdx) => {
                                const paperFinished = ex.status === 'Completed' || ex.status === 'Finished' || isFinished;
                                return (
                                  <tr
                                    key={ex.id || pIdx}
                                    style={{
                                      borderBottom: '1px solid #f1f5f9',
                                      background: pIdx % 2 === 0 ? '#ffffff' : '#fafafa'
                                    }}
                                  >
                                    <td data-label="#" style={{ padding: '12px 14px', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
                                      {pIdx + 1}
                                    </td>
                                    <td data-label="Subject / Paper" style={{ padding: '12px 14px' }}>
                                      <div className="school-meta-line">
                                        <strong style={{ color: '#1e3a8a', fontSize: '0.94rem' }}>
                                          {ex.subject}
                                        </strong>
                                        {ex.syllabus && (
                                          <small style={{ color: '#64748b', fontSize: '0.76rem' }}>
                                            <em>{ex.syllabus}</em>
                                          </small>
                                        )}
                                      </div>
                                    </td>
                                    <td data-label="Exam Date" style={{ padding: '12px 14px', fontWeight: 700, color: '#0f172a' }}>
                                      📅 {ex.date}
                                    </td>
                                    <td data-label="Day" style={{ padding: '12px 14px', color: '#475569', fontWeight: 600 }}>
                                      {getDayOfWeek(ex.date)}
                                    </td>
                                    <td data-label="Time Slot" style={{ padding: '12px 14px', color: '#334155' }}>
                                      ⏰ {ex.time || '09:30 AM - 12:30 PM'}
                                    </td>
                                    <td data-label="Hall / Room" style={{ padding: '12px 14px' }}>
                                      <span style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                                        🏛️ {ex.room || 'Main Hall'}
                                      </span>
                                    </td>
                                    <td data-label="Max / Pass" style={{ padding: '12px 14px', textAlign: 'center' }}>
                                      <span style={{ fontWeight: 800, color: '#059669' }}>{ex.maxMarks || 100}</span>
                                      <span style={{ color: '#94a3b8', margin: '0 2px' }}>/</span>
                                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{ex.passMarks || 35}</span>
                                    </td>
                                    <td data-label="Status" style={{ padding: '12px 14px', textAlign: 'center' }}>
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          padding: '3px 8px',
                                          borderRadius: '12px',
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          background: paperFinished ? '#dcfce7' : '#fef3c7',
                                          color: paperFinished ? '#15803d' : '#b45309'
                                        }}
                                      >
                                        {paperFinished ? '✓ Completed' : 'Scheduled'}
                                      </span>
                                    </td>
                                    {canManageExams && (
                                      <td data-label="Action" style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', gap: '6px', justifyContent: 'flex-end' }}>
                                          <button
                                            type="button"
                                            className="sa-tbl-action primary"
                                            onClick={() => handleOpenEditExam(ex)}
                                            style={{ padding: '4px 8px', fontSize: '0.74rem', borderRadius: '4px' }}
                                            title="Edit this paper details"
                                          >
                                            Edit ✎
                                          </button>
                                          <button
                                            type="button"
                                            className="sa-tbl-action danger"
                                            onClick={() => handleDeleteExam(ex.id)}
                                            style={{ padding: '4px 8px', fontSize: '0.74rem', borderRadius: '4px' }}
                                            title="Delete this paper"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        
        
        
        {role === 'parent' && activeTab === 'child-information' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="portal-card">
              <div className="portal-card-title">Student Profile Summary</div>
              <p><strong>Name:</strong> {activeStudentRecord?.name || 'Aishwarya Kumar'}</p>
              <p><strong>Class:</strong> {activeStudentRecord?.class || 'Grade 10-A'} (Roll No: {currentStudentRoll})</p>
              <p><strong>Emergency Contact:</strong> {activeStudentRecord?.emergencyContact || activeStudentRecord?.parentPhone || 'Ramesh Kumar (+91 98456 12301)'}</p>
            </div>

            
            {(() => {
              const myRoll = currentStudentRoll;
              let myFee = feeRecords.find(r => r.roll === myRoll || r.studentId === myRoll || (activeStudentRecord && (r.name === activeStudentRecord.name || r.studentName === activeStudentRecord.name)));
              if (!myFee && activeStudentRecord) {
                const rawTotal = (activeStudentRecord.feeItems || []).reduce((acc, it) => acc + (parseFloat(it.netAmount || it.amount) || 0), 0) || (parseFloat(activeStudentRecord.totalFees) || 128000);
                const rawPaid = (activeStudentRecord.feeItems || []).reduce((acc, it) => acc + (parseFloat(it.paidAmount) || 0), 0);
                const rawDue = Math.max(0, rawTotal - rawPaid);
                myFee = {
                  roll: myRoll,
                  name: activeStudentRecord.name || 'Student',
                  class: activeStudentRecord.class || 'Grade 10-A',
                  parent: activeStudentRecord.parentName || user?.name || 'Parent / Guardian',
                  phone: activeStudentRecord.parentPhone || user?.phone || '+91 98456 12301',
                  totalFee: `₹${rawTotal.toLocaleString('en-IN')}`,
                  paid: `₹${rawPaid.toLocaleString('en-IN')}`,
                  due: `₹${rawDue.toLocaleString('en-IN')}`,
                  status: rawDue === 0 ? 'PAID' : (rawPaid > 0 ? 'PARTIAL' : 'PENDING'),
                  dueDate: '2026-11-15'
                };
              } else if (!myFee) {
                myFee = {
                  roll: myRoll,
                  name: activeStudentRecord?.name || 'Student',
                  class: activeStudentRecord?.class || 'Grade 10-A',
                  parent: activeStudentRecord?.parentName || 'Parent / Guardian',
                  phone: activeStudentRecord?.parentPhone || '+91 98456 12301',
                  totalFee: '₹0',
                  paid: '₹0',
                  due: '₹0',
                  status: 'PAID',
                  dueDate: '2026-10-15'
                };
              }
              const hasDue = myFee.status !== 'PAID';
              const dueAmount = myFee.due;

              return (
                <div
                  className="portal-card"
                  style={{
                    borderLeftColor: hasDue ? '#dc2626' : '#10b981',
                    background: '#ffffff',
                    borderRadius: '14px',
                    padding: '22px 24px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.05)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a', fontWeight: 800 }}>
                        Fee Collection & Dues
                      </h3>
                      <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                        Academic Year 2026-27 &bull; Student: {myFee.name} ({myFee.class} &bull; Roll: {myFee.roll})
                      </p>
                    </div>
                    <span className={`badge ${hasDue ? 'badge-warning' : 'badge-success'}`} style={{ fontSize: '0.8rem', padding: '5px 12px', fontWeight: 700 }}>
                      {hasDue ? `Due Date: ${myFee.dueDate || '15 Oct 2026'}` : 'All Fees Paid ✓'}
                    </span>
                  </div>

                  <div style={{ background: hasDue ? '#fef2f2' : '#f0fdf4', padding: '18px 20px', borderRadius: '12px', border: `1px solid ${hasDue ? '#fecaca' : '#bbf7d0'}`, marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: hasDue ? '#991b1b' : '#166534', fontWeight: 800, letterSpacing: '0.5px' }}>
                        {hasDue ? 'Student Pending Fee' : 'Payment Status'}
                      </span>
                      <div style={{ fontSize: '1.85rem', fontWeight: 900, color: hasDue ? '#dc2626' : '#16a34a', marginTop: '2px' }}>
                        {hasDue ? dueAmount : '₹0 (No Dues)'}
                      </div>
                      <span style={{ fontSize: '0.8rem', color: hasDue ? '#7f1d1d' : '#15803d' }}>
                        {hasDue ? 'Term Academic & Facility Fee Outstanding' : 'All installments cleared for this term'}
                      </span>
                    </div>
                    {hasDue ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setActivePayRecord(myFee);
                          setPayAmountInput(String(myFee.due).replace(/[^0-9]/g, ''));
                          setIsPaymentModalOpen(true);
                        }}
                        style={{ padding: '8px 18px', fontWeight: 700 }}
                      >
                         Pay Pending Fee ({dueAmount}) &rarr;
                      </button>
                    ) : (
                      <span className="badge badge-success" style={{ padding: '8px 16px', fontSize: '0.88rem' }}>
                        ✓ Cleared
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '10px' }}>
                    <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      Complete official payment receipts and transaction records are maintained securely.
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setActiveTab && setActiveTab('fee-reminders')}
                      style={{ fontWeight: 700, borderColor: '#1e3a8a', color: '#1e3a8a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      View Fee Register & Dues &rarr;
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {role === 'parent' && activeTab === 'exam-results' && (() => {
          const targetStudent = activeStudentRecord || data.students[0] || {};
          const marksList = (targetStudent.marks && targetStudent.marks.length > 0)
            ? targetStudent.marks
            : [
                { subject: 'Mathematics', max: 100, scored: 88, grade: 'A' },
                { subject: 'Physics', max: 100, scored: 85, grade: 'A' },
                { subject: 'Chemistry', max: 100, scored: 82, grade: 'A' },
                { subject: 'Tamil', max: 100, scored: 90, grade: 'A+' },
                { subject: 'English', max: 100, scored: 86, grade: 'A' }
              ];
          const totalScored = marksList.reduce((acc, m) => acc + (Number(m.scored) || 0), 0);
          const totalMax = marksList.reduce((acc, m) => acc + (Number(m.max) || 100), 0);
          const overallPct = totalMax > 0 ? ((totalScored / totalMax) * 100).toFixed(1) : '86.2';

          return (
            <div>
              <div className="portal-card" style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h4>Exam Results & Evaluation &mdash; {targetStudent.name || 'Student Ward'} ({overallPct}% Overall)</h4>
                  <p style={{ margin: 0 }}>Class: {targetStudent.class || 'Grade 10-A'} &bull; Roll No: {targetStudent.roll || currentStudentRoll}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setReportCardStudent(targetStudent)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /></svg>
                  View & Print Official Term Report Card
                </button>
              </div>
              <div className="table-responsive">
                <table className="sa-schools-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Max Marks</th>
                      <th>Scored Marks</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marksList.map((m, idx) => (
                      <tr key={idx}>
                        <td data-label="Subject"><strong>{m.subject}</strong></td>
                        <td data-label="Max Marks">{m.max}</td>
                        <td data-label="Scored Marks"><strong>{m.scored}</strong></td>
                        <td data-label="Grade"><span className="badge badge-success">{m.grade || 'A'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {(role === 'parent' || role === 'student') && activeTab === 'fee-reminders' && (
          <div>
            {(() => {
              const myRoll = currentStudentRoll;
              let myFee = feeRecords.find(r => r.roll === myRoll || r.studentId === myRoll || (activeStudentRecord && (r.name === activeStudentRecord.name || r.studentName === activeStudentRecord.name)));
              if (!myFee && activeStudentRecord) {
                const rawTotal = (activeStudentRecord.feeItems || []).reduce((acc, it) => acc + (parseFloat(it.netAmount || it.amount) || 0), 0) || (parseFloat(activeStudentRecord.totalFees) || 128000);
                const rawPaid = (activeStudentRecord.feeItems || []).reduce((acc, it) => acc + (parseFloat(it.paidAmount) || 0), 0);
                const rawDue = Math.max(0, rawTotal - rawPaid);
                myFee = {
                  roll: myRoll,
                  name: activeStudentRecord.name || (role === 'student' ? user?.name : 'Student'),
                  class: activeStudentRecord.class || 'Grade 10-A',
                  parent: activeStudentRecord.parentName || 'Parent / Guardian',
                  phone: activeStudentRecord.parentPhone || '+91 98456 12301',
                  totalFee: `₹${rawTotal.toLocaleString('en-IN')}`,
                  paid: `₹${rawPaid.toLocaleString('en-IN')}`,
                  due: `₹${rawDue.toLocaleString('en-IN')}`,
                  status: rawDue === 0 ? 'PAID' : (rawPaid > 0 ? 'PARTIAL' : 'PENDING'),
                  invoiceNumber: 'INV-2026-' + myRoll,
                  dueDate: '2026-11-15',
                  billingMonth: new Date().toLocaleString('en-US', { month: 'long' }),
                  feeItems: activeStudentRecord.feeItems
                };
              } else if (!myFee) {
                myFee = {
                  roll: myRoll,
                  name: activeStudentRecord?.name || (role === 'student' ? user?.name : 'Student'),
                  class: activeStudentRecord?.class || 'Grade 10-A',
                  parent: activeStudentRecord?.parentName || 'Parent / Guardian',
                  phone: activeStudentRecord?.parentPhone || '+91 98456 12301',
                  totalFee: '₹0',
                  paid: '₹0',
                  due: '₹0',
                  status: 'PAID',
                  invoiceNumber: 'INV-2026-' + myRoll,
                  dueDate: '2026-10-15',
                  billingMonth: 'October'
                };
              }
              const hasDue = myFee.status !== 'PAID';
              const dueAmount = myFee.due;

              return (
                <div>
                  
                  <div className="portal-card" style={{ borderLeftColor: hasDue ? '#dc2626' : '#10b981', marginBottom: '20px', padding: '22px 24px' }}>
                    <div className="portal-card-header" style={{ marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>Student Fee & Dues Account</h4>
                        <div style={{ fontSize: '0.86rem', color: '#64748b' }}>
                          Student: <strong>{myFee.name}</strong> &bull; Class: {myFee.class} &bull; Roll: <code>{myFee.roll}</code> &bull; Invoice: <code>{myFee.invoiceNumber || 'INV-2026-001'}</code>
                        </div>
                      </div>
                      <span className={`badge ${hasDue ? 'badge-warning' : 'badge-success'}`} style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 700 }}>
                        {hasDue ? `Due Date: ${myFee.dueDate || '15 Oct 2026'}` : 'Fee Fully Settled ✓'}
                      </span>
                    </div>

                    <div style={{ background: hasDue ? '#fef2f2' : '#f0fdf4', padding: '18px 20px', borderRadius: '12px', border: `1px solid ${hasDue ? '#fecaca' : '#bbf7d0'}`, marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                      <div>
                        <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: hasDue ? '#991b1b' : '#166534', fontWeight: 800, letterSpacing: '0.5px' }}>
                          {hasDue ? 'Outstanding Pending Dues' : 'Fee Status'}
                        </span>
                        <div style={{ fontSize: '2.1rem', fontWeight: 900, color: hasDue ? '#dc2626' : '#16a34a', margin: '4px 0 2px' }}>
                          {hasDue ? dueAmount : '₹0'}
                        </div>
                        <div style={{ fontSize: '0.84rem', color: hasDue ? '#7f1d1d' : '#15803d' }}>
                          {hasDue ? `${myFee.billingMonth || 'October'} Fee Assessment • Please clear before due date` : 'No pending dues. Receipt acknowledgement confirmed.'}
                        </div>
                      </div>
                      {hasDue ? (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setActivePayRecord(myFee);
                            setPayAmountInput(String(myFee.due).replace(/[^0-9]/g, ''));
                            setIsPaymentModalOpen(true);
                          }}
                          style={{ padding: '10px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem' }}
                        >
                           Pay Pending Fee ({dueAmount}) via UPI / Gateway
                        </button>
                      ) : (
                        <span className="badge badge-success" style={{ padding: '10px 20px', fontSize: '0.92rem' }}>
                          ✓ Fully Paid
                        </span>
                      )}
                    </div>
                  </div>

                  
                  <div className="portal-card" style={{ padding: '20px 24px', marginBottom: '20px' }}>
                    <h4 style={{ margin: '0 0 14px 0', fontSize: '1.05rem', color: '#1e3a8a', fontWeight: 700 }}>
                       Fee Structure Breakdown ({myFee.billingMonth || 'October'} 2026-2027)
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '18px' }}>
                      <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Total Fee Amount</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{myFee.totalFee}</div>
                      </div>
                      <div style={{ background: '#f0fdf4', padding: '14px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                        <div style={{ fontSize: '0.74rem', color: '#166534', textTransform: 'uppercase', fontWeight: 700 }}>Amount Paid</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{myFee.paid}</div>
                      </div>
                      <div style={{ background: hasDue ? '#fef2f2' : '#f0fdf4', padding: '14px', borderRadius: '10px', border: `1px solid ${hasDue ? '#fecaca' : '#bbf7d0'}` }}>
                        <div style={{ fontSize: '0.74rem', color: hasDue ? '#991b1b' : '#166534', textTransform: 'uppercase', fontWeight: 700 }}>Balance Due</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: hasDue ? '#dc2626' : '#16a34a', marginTop: '4px' }}>{dueAmount}</div>
                      </div>
                      <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                        <div style={{ fontSize: '0.74rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Overall Status</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1d4ed8', marginTop: '4px' }}>{myFee.status}</div>
                      </div>
                    </div>

                    
                    <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '10px' }}>
                        Categorized Fee Breakdown & Live Payment Status:
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                        {((myFee.feeItems && myFee.feeItems.length > 0)
                          ? myFee.feeItems.map(it => ({
                              name: it.feeType,
                              description: it.description,
                              amount: Number(it.netAmount || it.amount || 0),
                              isPaid: it.status ? it.status === 'Paid' : myFee.status === 'PAID'
                            }))
                          : [
                              { name: 'Admission Fees', amount: 5000, isPaid: myFee.status === 'PAID' },
                              { name: 'Transport Fees', amount: 5000, isPaid: myFee.status === 'PAID' },
                              { name: 'Books Fees', amount: 4000, isPaid: myFee.status === 'PAID' },
                              { name: 'Co-curricular Fees', amount: 3000, isPaid: myFee.status === 'PAID' },
                              { name: 'Exam Fees', amount: 3000, isPaid: myFee.status === 'PAID' }
                            ]
                        ).map((cat, catIdx) => {
                          const amt = cat.amount || 0;
                          const isPaid = cat.isPaid;
                          return (
                            <div key={cat.name + '_' + catIdx} style={{
                              background: '#ffffff',
                              border: `1px solid ${isPaid ? '#bbf7d0' : '#fecaca'}`,
                              borderRadius: '8px',
                              padding: '12px 14px',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                            }}>
                              <div>
                                <div style={{ fontSize: '0.74rem', color: '#1e3a8a', fontWeight: 700, textTransform: 'uppercase' }}>
                                  {cat.name}
                                </div>
                                {cat.description && (
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                                    {cat.description}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                                  ₹{amt.toLocaleString()}
                                </span>
                                <span style={{
                                  fontSize: '0.72rem',
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  fontWeight: 800,
                                  background: isPaid ? '#dcfce7' : '#fee2e2',
                                  color: isPaid ? '#15803d' : '#b91c1c'
                                }}>
                                  {isPaid ? '✓ Paid' : '✕ Unpaid'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  
                  <div className="table-responsive">
                    <table className="sa-schools-table">
                      <thead>
                        <tr>
                          <th>Receipt / Invoice No</th>
                          <th>Fee Description</th>
                          <th>Amount Paid</th>
                          <th>Date</th>
                          <th>Payment Mode</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td data-label="Receipt No"><code>{myFee.invoiceNumber || 'INV-2026-001'}</code></td>
                          <td data-label="Fee Description">Term-I Tuition & Facility Assessment</td>
                          <td data-label="Amount Paid"><strong>{myFee.paid}</strong></td>
                          <td data-label="Date">2026-10-01</td>
                          <td data-label="Payment Mode">UPI / Online Gateway</td>
                          <td data-label="Status">
                            <span className={`badge ${myFee.status === 'PAID' ? 'badge-success' : 'badge-warning'}`}>
                              {myFee.status}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td data-label="Receipt No"><code>REC-2026-012</code></td>
                          <td data-label="Fee Description">Annual Sports & Library Fee</td>
                          <td data-label="Amount Paid">₹3,500</td>
                          <td data-label="Date">2026-04-10</td>
                          <td data-label="Payment Mode">Net Banking</td>
                          <td data-label="Status"><span className="badge badge-success">PAID</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        
        {role === 'student' && activeTab === 'transport-tracking' && (
          <div>
            <div className="sa-schools-header-bar" style={{ marginBottom: '16px' }}>
              <div className="sa-filter-segment">
                <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.92rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                   Route #14 &mdash; Kodumudi Central to SSV Girls High School
                </span>
              </div>
              <div className="sa-toolbar-right">
                <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }}></span>
                  Live GPS Broadcasting (Speed: 38 km/h)
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Assigned Bus & Driver</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1e3a8a', marginTop: '4px' }}>TN 33 BM 4521</div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>Driver: Mr. K. Murugesan (+91 97890 23145)</div>
              </div>
              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Next Designated Stop</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#047857', marginTop: '4px' }}>Anna Nagar Junction (Stop #5)</div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>Estimated Arrival: In 6 Minutes (08:24 AM)</div>
              </div>
              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Campus Distance</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#6366f1', marginTop: '4px' }}>3.4 Kilometers Away</div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>On-Time Schedule: Morning Pickup</div>
              </div>
            </div>

            
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '24px' }}>
              <h4 style={{ margin: '0 0 20px 0', color: '#1e3a8a' }}>Route Stops & Timestamp Progress</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}>✓</div>
                  <div style={{ flex: 1 }}>
                    <strong>Starting Depot — Railway Colony</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Departed at 07:50 AM</div>
                  </div>
                  <span className="badge badge-success">Completed</span>
                </div>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}>✓</div>
                  <div style={{ flex: 1 }}>
                    <strong>Stop #3 — Main Bazaar & Clock Tower</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Passed at 08:10 AM (Boarded 8 students)</div>
                  </div>
                  <span className="badge badge-success">Completed</span>
                </div>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}></div>
                  <div style={{ flex: 1 }}>
                    <strong>Stop #5 — Anna Nagar Junction (Your Child's Stop)</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Approaching now &bull; Expected at 08:24 AM</div>
                  </div>
                  <span className="badge badge-warning">En Route</span>
                </div>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#f1f5f9', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}>4</div>
                  <div style={{ flex: 1 }}>
                    <strong>Destination — Sri Sankara Vidhyasala School Gate</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Expected arrival 08:35 AM</div>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Upcoming</span>
                </div>
              </div>
            </div>
          </div>
        )}

        
        {(activeTab === 'school-announcements' || activeTab === 'announcements' || activeTab === 'receive-announcements') && (
          <div>
            <div className="sa-schools-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
              <div className="sa-filter-segment">
                {['All', 'Academic', 'Sports', 'General', 'Holidays'].map((cat) => (
                  <button
                    key={cat}
                    className={`sa-filter-tab ${filterCategory === cat ? 'active' : ''}`}
                    onClick={() => setFilterCategory(cat)}
                  >
                    {cat === 'All' ? 'All Notices' : cat}
                  </button>
                ))}
              </div>
              {(role === 'principal' || role === 'teacher' || role === 'schooladmin') && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsAnnouncementOpen(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, padding: '7px 18px', boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}
                >
                  + Post Announcement
                </button>
              )}
            </div>
            <div id="announcement-list">
              {(() => {
                const studentClass = activeStudentRecord?.class || user?.class || 'Grade 10-A';
                const list = (data.announcements || []).filter((a) => {
                  if (filterCategory !== 'All' && a.category !== filterCategory) return false;
                  if (role === 'student') {
                    const t = (a.target || 'All').toLowerCase();
                    if (t.includes('all') || t.includes('student') || t.includes('pupil') || t.includes('campus') || t.includes('school')) return true;
                    if (isClassMatch(a.target, studentClass)) return true;
                    return false;
                  }
                  return true;
                });

                if (list.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '48px 20px', background: '#ffffff', borderRadius: '14px', border: '1.5px dashed #cbd5e1', color: '#64748b', marginTop: '14px' }}>
                      <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>📢</div>
                      <h4 style={{ margin: 0, color: '#0f172a' }}>No Announcements Found</h4>
                      <p style={{ margin: '6px 0 16px', fontSize: '0.85rem' }}>No circular notices published under "{filterCategory}".</p>
                      {(role === 'principal' || role === 'teacher' || role === 'schooladmin') && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsAnnouncementOpen(true)}>
                          + Post New Announcement
                        </button>
                      )}
                    </div>
                  );
                }
                return list.map((a, idx) => (
                  <div key={a.id || idx} className="portal-card announcement-card" data-category={a.category || 'General'} style={{ borderRadius: '14px', marginBottom: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.04)' }}>
                    {a.image && (
                      <div style={{ marginBottom: '14px', borderRadius: '10px', overflow: 'hidden', maxHeight: '200px' }}>
                        <img src={a.image} alt={a.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                    <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <span className="portal-card-title" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a' }}>{a.title}</span>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span className="badge badge-info">{a.category || 'Notice'}</span>
                        {a.priority && a.priority !== 'Normal' && (
                          <span className="badge badge-danger" style={{ fontWeight: 700 }}>{a.priority}</span>
                        )}
                        <span className="badge badge-warning" style={{ fontWeight: 600 }}>{a.date}</span>
                      </div>
                    </div>
                    <p style={{ marginTop: '10px', fontSize: '0.92rem', lineHeight: 1.6, color: '#334155' }}>{a.content}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', fontSize: '0.8rem', color: '#64748b' }}>
                      <span>Target Audience: <strong style={{ color: '#1e3a8a' }}>{a.target || 'All'}</strong></span>
                      <span>Published By: <strong>{a.author || 'School Administration'}</strong></span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        )}

        
        {(activeTab === 'communication-teachers' ||
          activeTab === 'chat-teachers' ||
          activeTab === 'messaging-teachers' ||
          activeTab === 'secure-messaging') && (
          <ChatBox />
        )}
      </div>

      
      
      

      
      {selectedStudentDetail && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content wizard-modal-lg" style={{ maxWidth: '680px', borderRadius: '14px', overflow: 'hidden' }}>
            <div className="modal-header teacher-student-modal-header" style={{ background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: '#ffffff' }}>
              <div>
                <h3 style={{ margin: 0, color: '#ffffff', fontSize: '1.2rem', fontWeight: 800 }}>
                  Student Profile & Exam Results
                </h3>
                <span style={{ fontSize: '0.82rem', opacity: 0.9 }}>
                  {selectedStudentDetail.name} &bull; Roll: {selectedStudentDetail.roll} &bull; {selectedStudentDetail.class}
                </span>
              </div>
              <button
                className="modal-close"
                onClick={() => setSelectedStudentDetail(null)}
                style={{ color: '#ffffff', opacity: 0.8 }}
              >
                &times;
              </button>
            </div>

            <div className="teacher-student-modal-body" style={{ padding: '24px' }}>
              
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #10b981',
                  borderRadius: '10px',
                  padding: '16px 20px',
                  marginBottom: '20px'
                }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                   Parent / Guardian Contact Details
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  <div>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Parent Name</span>
                    <strong style={{ fontSize: '1rem', color: '#0f172a' }}>
                      {selectedStudentDetail.parentName || 'Mr. Kumarasamy (Father)'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Contact Phone Number</span>
                    <a
                      href={`tel:${selectedStudentDetail.parentPhone || '+91 98401 55210'}`}
                      style={{
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: '#2563eb',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        textDecoration: 'none'
                      }}
                    >
                       {selectedStudentDetail.parentPhone || '+91 98401 55210'}
                    </a>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>School Attendance Rate</span>
                    <strong style={{ fontSize: '0.98rem', color: '#059669' }}>
                      {selectedStudentDetail.attendance || '96%'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Overall Performance</span>
                    <span className="badge badge-success">
                      {selectedStudentDetail.performance || 'Outstanding'}
                    </span>
                  </div>
                </div>
              </div>

              
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--color-primary)', fontWeight: 700 }}>
                     Academic Midterm Exam Results
                  </h4>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const st = selectedStudentDetail;
                      setSelectedStudentDetail(null);
                      handleOpenMarks(st);
                    }}
                    style={{ fontSize: '0.8rem', padding: '4px 10px' }}
                  >
                     Edit / Enter Marks
                  </button>
                </div>

                <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <table className="student-scorecard-table" style={{ width: '100%', minWidth: '480px', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>
                        <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700 }}>Subject</th>
                        <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, textAlign: 'center' }}>Max Marks</th>
                        <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, textAlign: 'center' }}>Scored</th>
                        <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, textAlign: 'center' }}>Grade</th>
                        <th style={{ padding: '10px 12px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Result Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedStudentDetail.marks || [
                        { subject: 'Mathematics', max: 100, scored: 98, grade: 'A+' },
                        { subject: 'Physics', max: 100, scored: 92, grade: 'A+' },
                        { subject: 'Chemistry', max: 100, scored: 86, grade: 'A' },
                        { subject: 'Tamil', max: 100, scored: 94, grade: 'A+' },
                        { subject: 'English', max: 100, scored: 90, grade: 'A+' }
                      ]).map((m, idx) => {
                        const isAbsent = m.scored === 'AB' || m.scored === 'Absent';
                        const isPass = !isAbsent && Number(m.scored) >= 35;
                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td data-label="Subject" style={{ padding: '10px 12px', fontWeight: 600, color: '#0f172a' }}>{m.subject}</td>
                            <td data-label="Max Marks" style={{ padding: '10px 12px', textAlign: 'center', color: '#64748b' }}>{m.max || 100}</td>
                            <td data-label="Scored" style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, color: isAbsent ? '#ef4444' : '#0f172a' }}>
                              {m.scored}
                            </td>
                            <td data-label="Grade" style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <span className={`badge ${isAbsent ? 'badge-danger' : m.grade === 'A+' || m.grade === 'A' ? 'badge-success' : 'badge-primary'}`}>
                                {m.grade}
                              </span>
                            </td>
                            <td data-label="Result Status" style={{ padding: '10px 12px', textAlign: 'right' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.84rem', color: isAbsent ? '#ef4444' : isPass ? '#059669' : '#dc2626' }}>
                                {isAbsent ? 'ABSENT' : isPass ? 'PASS ✓' : 'FAIL ✕'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              
              {(() => {
                const marksList = selectedStudentDetail.marks || [];
                const validMarks = marksList.filter(m => m.scored !== 'AB' && !isNaN(Number(m.scored)));
                const totalScored = validMarks.reduce((acc, curr) => acc + Number(curr.scored), 0);
                const totalMax = validMarks.length * 100;
                const percentage = validMarks.length > 0 ? (totalScored / validMarks.length).toFixed(1) : 0;

                return (
                  <div
                    style={{
                      marginTop: '20px',
                      padding: '14px 18px',
                      background: '#f8fafc',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.82rem', color: '#64748b' }}>Cumulative Total Score:</span>
                      <strong style={{ fontSize: '1.1rem', color: '#0f172a', marginLeft: '6px' }}>
                        {totalScored} / {totalMax}
                      </strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.82rem', color: '#64748b' }}>Aggregate Percentage:</span>
                      <strong style={{ fontSize: '1.25rem', color: '#2563eb', marginLeft: '6px' }}>
                        {percentage}%
                      </strong>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedStudentDetail(null)}
                style={{ padding: '8px 22px' }}
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      
      {marksStudent && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content wizard-modal-lg" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3>Academic Marks &mdash; {marksStudent.name} ({marksStudent.roll})</h3>
              <button className="modal-close" onClick={() => setMarksStudent(null)}>&times;</button>
            </div>
            <form onSubmit={handleSaveMarks}>
              <div className="wizard-form-box">
                <div className="wizard-header-strip">
                  <div className="wizard-header-icon" style={{ background: 'rgba(30, 58, 138, 0.08)', color: 'var(--color-primary)' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
                  </div>
                  <div className="wizard-header-titles">
                    <h4>Academic Evaluation & Marks Entry</h4>
                    <p>Record exam marks or assign Absent (AB) designation for official evaluation.</p>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px', marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div><span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Student Name</span><strong style={{ color: 'var(--color-primary)', fontSize: '1rem' }}>{marksStudent.name}</strong></div>
                  <div><span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Roll Number</span><code style={{ fontSize: '0.95rem', color: '#334155', fontWeight: 700 }}>{marksStudent.roll}</code></div>
                  <div><span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Standard Class</span><span className="badge badge-info">{marksStudent.class}</span></div>
                  <div><span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Current Standing</span><span className="badge badge-success">{marksStudent.performance || 'Good'}</span></div>
                </div>

                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-light)', marginBottom: '14px' }}>
                  Enter score (0-100) for each subject or click <strong>Mark AB</strong> if student was absent.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', marginBottom: '10px' }}>
                  {['Mathematics', 'Physics', 'Chemistry', 'Tamil', 'English'].map((sub) => (
                    <div key={sub} className="wizard-field" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '12px', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <label style={{ margin: 0, fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.88rem' }}>{sub}</label>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, background: '#e2e8f0', padding: '2px 8px', borderRadius: '10px' }}>Max: 100</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="0-100 or AB"
                          value={marksInputs[sub] !== undefined ? marksInputs[sub] : ''}
                          onChange={(e) => setMarksInputs({ ...marksInputs, [sub]: e.target.value })}
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setMarksInputs({ ...marksInputs, [sub]: 'AB' })}
                          style={{ whiteSpace: 'nowrap', padding: '7px 12px', fontSize: '0.78rem', borderColor: '#ef4444', color: '#ef4444', fontWeight: 600 }}
                        >
                          Mark AB
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setMarksStudent(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '8px 22px' }}>Save All Subject Marks ✓</button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isHomeworkOpen && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content wizard-modal-lg" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3>Give New Homework Assignment</h3>
              <button className="modal-close" onClick={() => setIsHomeworkOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSaveHomework}>
              <div className="wizard-form-box">
                <div className="wizard-header-strip">
                  <div className="wizard-header-icon" style={{ background: 'rgba(30, 58, 138, 0.08)', color: 'var(--color-primary)' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
                  </div>
                  <div className="wizard-header-titles">
                    <h4>Assign Homework & Tasks</h4>
                    <p>Publish homework assignment, instructions, and target submission deadline.</p>
                  </div>
                </div>
                <div className="wizard-grid-2">
                  <div className="wizard-field span-2">
                    <label>Assignment Headline / Topic <span className="req">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. Chapter 4 Trigonometry Problem Set (Q1 - Q15)"
                      required
                      value={homeworkForm.title}
                      onChange={(e) => setHomeworkForm({ ...homeworkForm, title: e.target.value })}
                    />
                  </div>
                  <div className="wizard-field span-2">
                    <label>Target Classroom / Section <span className="req">*</span></label>
                    <select
                      required
                      value={homeworkForm.grade}
                      onChange={(e) => setHomeworkForm({ ...homeworkForm, grade: e.target.value })}
                    >
                      {currentTeacherClass && (
                        <option value={currentTeacherClass}>{currentTeacherClass} (My Assigned Class)</option>
                      )}
                      {schoolClasses
                        .filter((c) => !isClassMatch(c, currentTeacherClass))
                        .map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      <option value="All Grades">All Grades</option>
                    </select>
                  </div>
                  <div className="wizard-field">
                    <label>Given Date (Assigned Date) <span className="req">*</span></label>
                    <input
                      type="date"
                      required
                      value={homeworkForm.givenDate}
                      onChange={(e) => setHomeworkForm({ ...homeworkForm, givenDate: e.target.value })}
                    />
                  </div>
                  <div className="wizard-field">
                    <label>End Date (Submission Deadline) <span className="req">*</span></label>
                    <input
                      type="date"
                      required
                      value={homeworkForm.due}
                      onChange={(e) => setHomeworkForm({ ...homeworkForm, due: e.target.value })}
                    />
                  </div>
                  <div className="wizard-field span-2">
                    <label>Instructions & Resource Guidelines <span className="req">*</span></label>
                    <textarea
                      rows="4"
                      placeholder="Detail the step-by-step instructions or chapters to study..."
                      required
                      value={homeworkForm.instructions}
                      onChange={(e) => setHomeworkForm({ ...homeworkForm, instructions: e.target.value })}
                    ></textarea>
                  </div>
                  <div className="wizard-field span-2">
                    <label>Attach Assignment Worksheet / Reference PDF (Optional)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        id="hw-attachment-file"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setHomeworkForm({ ...homeworkForm, attachmentName: e.target.files[0].name });
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => document.getElementById('hw-attachment-file').click()}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
                        Choose Worksheet File
                      </button>
                      <span style={{ fontSize: '0.85rem', color: homeworkForm.attachmentName ? '#047857' : '#94a3b8', fontWeight: homeworkForm.attachmentName ? 600 : 'normal' }}>
                        {homeworkForm.attachmentName ? `✓ ${homeworkForm.attachmentName}` : 'No file selected (Supports PDF, DOCX, JPG)'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsHomeworkOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '8px 22px' }}>Post Homework Assignment ✓</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Review Student Submission Modal */}
      {reviewSubmissionModal && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content wizard-modal-lg" style={{ maxWidth: '600px' }}>
            <div className="modal-header" style={{ background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: '#ffffff' }}>
              <div>
                <h3 style={{ margin: 0, color: '#ffffff', fontSize: '1.2rem', fontWeight: 800 }}>Evaluate Student Homework</h3>
                <p style={{ margin: '3px 0 0', color: 'rgba(255,255,255,0.85)', fontSize: '0.84rem' }}>
                  Student: {reviewSubmissionModal.studentName} (Roll: {reviewSubmissionModal.studentRoll}) &bull; {reviewSubmissionModal.studentClass}
                </p>
              </div>
              <button className="modal-close" onClick={() => setReviewSubmissionModal(null)} style={{ color: '#ffffff' }}>&times;</button>
            </div>
            <form onSubmit={handleSaveSubmissionReview}>
              <div className="wizard-form-box" style={{ padding: '20px' }}>
                <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                  <div style={{ fontWeight: 700, color: '#1e3a8a', fontSize: '0.95rem' }}>{reviewSubmissionModal.assignmentTitle}</div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                    Subject: <strong>{reviewSubmissionModal.subject}</strong> &bull; Submitted: <strong>{reviewSubmissionModal.submittedDate}</strong>
                  </div>
                  {reviewSubmissionModal.studentNotes && (
                    <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '8px', padding: '8px', background: '#ffffff', borderRadius: '6px', border: '1px dashed #cbd5e1' }}>
                      <strong>Student Note:</strong> "{reviewSubmissionModal.studentNotes}"
                    </div>
                  )}
                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="badge badge-success" style={{ fontSize: '0.8rem', padding: '4px 10px' }}>
                      📄 {reviewSubmissionModal.fileName} ({reviewSubmissionModal.fileSize || '1.8 MB'})
                    </span>
                  </div>
                </div>

                <div className="wizard-grid-2">
                  <div className="wizard-field span-2">
                    <label>Award Grade / Marks <span className="req">*</span></label>
                    <select
                      value={reviewGradeInput}
                      onChange={(e) => setReviewGradeInput(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 700, color: '#1e3a8a' }}
                    >
                      <option value="Grade A+ (98%)">Grade A+ (98% - Outstanding)</option>
                      <option value="Grade A (92%)">Grade A (92% - Excellent)</option>
                      <option value="Grade B+ (85%)">Grade B+ (85% - Very Good)</option>
                      <option value="Grade B (78%)">Grade B (78% - Good Working)</option>
                      <option value="Grade C (65%)">Grade C (65% - Needs Revision)</option>
                      <option value="Resubmission Requested">Resubmission Requested</option>
                    </select>
                  </div>

                  <div className="wizard-field span-2">
                    <label>Teacher Feedback & Remarks <span className="req">*</span></label>
                    <textarea
                      rows="3"
                      required
                      placeholder="Write constructive evaluation notes, areas of strength, or corrections..."
                      value={reviewRemarksInput}
                      onChange={(e) => setReviewRemarksInput(e.target.value)}
                      style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    ></textarea>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setReviewSubmissionModal(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '8px 22px', fontWeight: 700 }}>Save & Publish Grade ✓</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isMaterialModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content wizard-modal-lg" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3>Upload Course Study Material</h3>
              <button className="modal-close" onClick={() => setIsMaterialModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSaveStudyMaterial}>
              <div className="wizard-form-box">
                <div className="wizard-header-strip">
                  <div className="wizard-header-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#059669' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
                  </div>
                  <div className="wizard-header-titles">
                    <h4>Upload Study Notes & Resources</h4>
                    <p>Share textbook summaries, formulas, and revision documents with students.</p>
                  </div>
                </div>

                <div className="wizard-grid-2">
                  <div className="wizard-field span-2">
                    <label>Resource Title / Document Topic <span className="req">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. Complete Trigonometry Formulas & Proofs"
                      required
                      value={materialForm.title}
                      onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
                    />
                  </div>

                  <div className="wizard-field">
                    <label>Target Class / Standard <span className="req">*</span></label>
                    <select
                      value={materialForm.grade}
                      onChange={(e) => setMaterialForm({ ...materialForm, grade: e.target.value })}
                    >
                      {currentTeacherClass && (
                        <option value={currentTeacherClass}>{currentTeacherClass} (My Assigned Class)</option>
                      )}
                      {schoolClasses
                        .filter((c) => !isClassMatch(c, currentTeacherClass))
                        .map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      <option value="All Grades">All Grades</option>
                    </select>
                  </div>

                  <div className="wizard-field">
                    <label>Academic Subject <span className="req">*</span></label>
                    <select
                      value={materialForm.subject}
                      onChange={(e) => setMaterialForm({ ...materialForm, subject: e.target.value })}
                    >
                      {currentTeacherSubject && (
                        <option value={currentTeacherSubject}>{currentTeacherSubject}</option>
                      )}
                      <option value="Mathematics">Mathematics</option>
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Biology">Biology</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Tamil">Tamil</option>
                      <option value="English">English</option>
                      <option value="General Science">General Science</option>
                    </select>
                  </div>

                  <div className="wizard-field span-2">
                    <label>Document Description / Topics Covered <span className="req">*</span></label>
                    <textarea
                      rows="3"
                      placeholder="Explain key concepts or chapter references included in this document..."
                      required
                      value={materialForm.description}
                      onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="wizard-field span-2">
                    <label>Choose File (PDF, DOCX, PPT, Sheet) <span className="req">*</span></label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        ref={studyMaterialFileInputRef}
                        style={{ display: 'none' }}
                        accept=".pdf, .docx, .doc, .pptx, .ppt, .xlsx, .xls, .zip"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const f = e.target.files[0];
                            const sizeMb = (f.size / (1024 * 1024)).toFixed(1) + ' MB';
                            const ext = f.name.split('.').pop().toUpperCase();
                            setMaterialForm({
                              ...materialForm,
                              fileName: f.name,
                              fileSize: sizeMb,
                              fileType: ext || 'PDF'
                            });
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => studyMaterialFileInputRef.current && studyMaterialFileInputRef.current.click()}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                        Select Document File
                      </button>
                      <span style={{ fontSize: '0.85rem', color: materialForm.fileName ? '#047857' : '#64748b', fontWeight: materialForm.fileName ? 600 : 'normal' }}>
                        {materialForm.fileName ? `✓ ${materialForm.fileName} (${materialForm.fileSize})` : 'No file chosen (PDF, PPT, DOCX supported)'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsMaterialModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '8px 22px' }}>Upload Material to Students ✓</button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isAnnouncementOpen && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100000,
            padding: '16px',
            boxSizing: 'border-box'
          }}
          onClick={() => setIsAnnouncementOpen(false)}
        >
          <div
            style={{
              maxWidth: '680px',
              width: '100%',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              background: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                flexShrink: 0,
                background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                color: '#ffffff',
                padding: '18px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                    Post Campus Announcement
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                    Broadcast circular notice to Students, Teachers, and Parents across this campus.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAnnouncementOpen(false)}
                style={{
                  color: '#ffffff',
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontSize: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700
                }}
              >
                &times;
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              onSubmit={handleSaveAnnouncement}
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '24px',
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}
            >
              <div>
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  Notice Headline / Title <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Annual Sports Meet 2026 - Schedule Released"
                  required
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.92rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', marginBottom: '6px' }}>
                    Target Audience <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={announcementForm.target}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, target: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.88rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      background: '#ffffff'
                    }}
                  >
                    <option value="All">All Campus Stakeholders</option>
                    <option value="Students">Students Only</option>
                    <option value="Teachers">Faculty & Staff</option>
                    <option value="Parents">Parents Only</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', marginBottom: '6px' }}>
                    Notice Category <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={announcementForm.category}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, category: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.88rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      background: '#ffffff'
                    }}
                  >
                    <option value="General">General Campus Notice</option>
                    <option value="Academic">Academic / Examinations</option>
                    <option value="Sports">Sports & Cultural Events</option>
                    <option value="Holidays">Official Holidays</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', marginBottom: '6px' }}>
                    Broadcast Priority
                  </label>
                  <select
                    value={announcementForm.priority || 'Normal'}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.88rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      background: '#ffffff'
                    }}
                  >
                    <option value="Normal">Normal Notice</option>
                    <option value="High">High Priority</option>
                    <option value="Urgent">Urgent / Important</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  Detailed Announcement Notice <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  rows="5"
                  placeholder="Enter complete circular notice text, instructions, timings, or venue..."
                  required
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                    lineHeight: 1.5
                  }}
                ></textarea>
              </div>

              {/* Actions Footer */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  paddingTop: '16px',
                  borderTop: '1px solid #e2e8f0',
                  marginTop: '4px'
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setIsAnnouncementOpen(false)}
                  style={{ padding: '8px 18px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  style={{
                    padding: '9px 24px',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                    color: '#ffffff',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                    cursor: 'pointer'
                  }}
                >
                  Publish Announcement ✓
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isExamModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsExamModalOpen(false)} style={{ zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)' }}>
          <div
            className="modal-content"
            style={{
              maxWidth: '920px',
              width: '95%',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '16px',
              overflow: 'hidden',
              padding: 0,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              background: '#ffffff'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                color: '#ffffff',
                padding: '18px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                  {editingExamId ? '✎ Update Examination Details' : ' Schedule Class Examination Timetable'}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                  {editingExamId
                    ? 'Changes will update live across Student & Parent dashboards immediately.'
                    : 'Fill all subjects, exam dates, timings, and rooms for the chosen class in one schedule.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExamModalOpen(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                }}
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={handleSaveExam}
              style={{
                padding: '24px',
                overflowY: 'auto',
                flex: 1,
              }}
            >
              
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '16px', marginBottom: '20px', background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
                    Exam Series Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Midterm Examination 2026 / Term-II Final Board Mock"
                    value={examForm.name}
                    onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
                    Target Class / Section <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={examForm.grade}
                    onChange={(e) => setExamForm({ ...examForm, grade: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '2px solid #2563eb', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a', background: '#ffffff' }}
                  >
                    {schoolClasses.map((cls) => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              </div>

              
              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span></span> Subject Exam Papers Schedule ({examForm.subjectsList?.length || 0} Subjects for {examForm.grade})
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const updated = [...(examForm.subjectsList || []), { subject: '', date: new Date().toISOString().split('T')[0], time: '09:30 AM - 12:30 PM', room: 'Hall A-1', maxMarks: 100, passMarks: 35 }];
                      setExamForm({ ...examForm, subjectsList: updated });
                    }}
                    style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: '6px' }}
                  >
                    + Add Subject Row
                  </button>
                </div>

                <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', overflowX: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <table style={{ width: '100%', minWidth: '780px', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                        <th style={{ padding: '10px 12px', color: '#1e3a8a', width: '22%' }}>Subject Name *</th>
                        <th style={{ padding: '10px 12px', color: '#1e3a8a', width: '20%' }}>Exam Date *</th>
                        <th style={{ padding: '10px 12px', color: '#1e3a8a', width: '22%' }}>Exam Timing *</th>
                        <th style={{ padding: '10px 12px', color: '#1e3a8a', width: '16%' }}>Hall / Room</th>
                        <th style={{ padding: '10px 12px', color: '#1e3a8a', width: '14%' }}>Max / Pass</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', width: '6%' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(examForm.subjectsList || []).map((subRow, sIdx) => (
                        <tr key={sIdx} style={{ borderBottom: '1px solid #f1f5f9', background: sIdx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Mathematics"
                              value={subRow.subject}
                              onChange={(e) => {
                                const copy = [...examForm.subjectsList];
                                copy[sIdx].subject = e.target.value;
                                setExamForm({ ...examForm, subjectsList: copy });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700 }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="date"
                              required
                              value={subRow.date}
                              onChange={(e) => {
                                const copy = [...examForm.subjectsList];
                                copy[sIdx].date = e.target.value;
                                setExamForm({ ...examForm, subjectsList: copy });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="text"
                              required
                              placeholder="09:30 AM - 12:30 PM"
                              value={subRow.time}
                              onChange={(e) => {
                                const copy = [...examForm.subjectsList];
                                copy[sIdx].time = e.target.value;
                                setExamForm({ ...examForm, subjectsList: copy });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="text"
                              placeholder="Hall A-1"
                              value={subRow.room}
                              onChange={(e) => {
                                const copy = [...examForm.subjectsList];
                                copy[sIdx].room = e.target.value;
                                setExamForm({ ...examForm, subjectsList: copy });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <input
                                type="number"
                                title="Max Marks"
                                value={subRow.maxMarks}
                                onChange={(e) => {
                                  const copy = [...examForm.subjectsList];
                                  copy[sIdx].maxMarks = e.target.value;
                                  setExamForm({ ...examForm, subjectsList: copy });
                                }}
                                style={{ width: '48px', padding: '6px 4px', border: '1px solid #cbd5e1', borderRadius: '6px', textAlign: 'center' }}
                              />
                              <span>/</span>
                              <input
                                type="number"
                                title="Pass Marks"
                                value={subRow.passMarks}
                                onChange={(e) => {
                                  const copy = [...examForm.subjectsList];
                                  copy[sIdx].passMarks = e.target.value;
                                  setExamForm({ ...examForm, subjectsList: copy });
                                }}
                                style={{ width: '45px', padding: '6px 4px', border: '1px solid #cbd5e1', borderRadius: '6px', textAlign: 'center' }}
                              />
                            </div>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            {examForm.subjectsList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = examForm.subjectsList.filter((_, i) => i !== sIdx);
                                  setExamForm({ ...examForm, subjectsList: copy });
                                }}
                                style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '1.1rem', cursor: 'pointer', padding: '2px 6px' }}
                                title="Remove Subject"
                              >
                                &times;
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #e2e8f0',
                  position: 'sticky',
                  bottom: 0,
                  background: '#ffffff',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsExamModalOpen(false)}
                  style={{ padding: '8px 20px', borderRadius: '6px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '8px 24px', borderRadius: '6px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>✓</span>
                  <span>{editingExamId ? 'Update & Sync to Student / Parent Dashboards ✓' : `Publish All ${examForm.subjectsList?.length || 0} Subjects for ${examForm.grade}`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {/* Principal Assign & Modify Period Modal */}
      {assignSlotModal && (
        <div className="modal-backdrop" onClick={() => setAssignSlotModal(null)} style={{ zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            className="modal-content"
            style={{ maxWidth: '560px', width: '95%', borderRadius: '16px', overflow: 'hidden', background: '#ffffff', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', color: '#ffffff', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  Assign Period Schedule &bull; {assignSlotModal.day} Period {assignSlotModal.period}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                  Assigned periods synchronize live to the Teacher Dashboard and Classroom Timetable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignSlotModal(null)}
                style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: '#ffffff', fontSize: '1.2rem', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSavePrincipalAssignSlot} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Classroom / Section <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={assignSlotModal.className}
                    onChange={(e) => setAssignSlotModal({ ...assignSlotModal, className: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  >
                    {(data.classes || []).map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} (Room {c.room})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Day of Week <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={assignSlotModal.day}
                    onChange={(e) => setAssignSlotModal({ ...assignSlotModal, day: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  >
                    {days.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Academic Period <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={assignSlotModal.period}
                    onChange={(e) => setAssignSlotModal({ ...assignSlotModal, period: parseInt(e.target.value) })}
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  >
                    {periods.map((p) => (
                      <option key={p.period} value={p.period}>
                        Period {p.period} ({p.time})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Subject / Course <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={assignSlotModal.subject}
                    onChange={(e) => {
                      const subName = e.target.value;
                      const matchedSub = (data.subjects || []).find((s) => s.name === subName);
                      const suggestedTeacher = matchedSub && matchedSub.teacher ? matchedSub.teacher : assignSlotModal.teacherName;
                      setAssignSlotModal({
                        ...assignSlotModal,
                        subject: subName,
                        teacherName: assignSlotModal.lockedTeacher || suggestedTeacher
                      });
                    }}
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  >
                    <option value="">-- Choose Subject Course --</option>
                    {(data.subjects || []).map((s) => (
                      <option key={s.code || s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  Assigned Faculty / Teacher <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={assignSlotModal.teacherName}
                  onChange={(e) => setAssignSlotModal({ ...assignSlotModal, teacherName: e.target.value })}
                  required
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '2px solid #2563eb', fontWeight: 800, color: '#1e3a8a', background: '#eff6ff' }}
                >
                  <option value="">-- Choose Assigned Teacher --</option>
                  {(data.teachers || []).map((t) => (
                    <option key={t.id || t.name} value={t.name}>
                      {t.name} &bull; {t.subject || 'Faculty'} (Class Teacher: {t.class || 'None'})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: '#ef4444', borderColor: '#fca5a5' }}
                  onClick={() => handleClearPrincipalAssignSlot(assignSlotModal.className, assignSlotModal.day, assignSlotModal.period)}
                >
                  Clear Slot
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setAssignSlotModal(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '8px 22px', fontWeight: 800 }}>
                    Save & Sync to Teacher Dashboard
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {feedback && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content" style={{ maxWidth: '440px', textAlign: 'center', padding: '30px 24px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '1.8rem' }}>
              ✓
            </div>
            <h3 style={{ color: 'var(--color-primary)', marginBottom: '10px' }}>{feedback.title}</h3>
            <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.5, marginBottom: '24px' }}>{feedback.body}</p>
            <button className="btn btn-primary" onClick={() => setFeedback(null)} style={{ padding: '8px 30px', borderRadius: '50px' }}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      
      {isPaymentModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3>Secure Online Fee Checkout</h3>
              <button className="modal-close" onClick={() => setIsPaymentModalOpen(false)}>&times;</button>
            </div>
            <div style={{ padding: '20px' }}>
              {(() => {
                const rec = activePayRecord || feeRecords[0] || {
                  roll: 'S101',
                  name: 'Aishwarya Kumar',
                  class: 'Grade 10-A',
                  due: '₹12,500',
                  paid: '₹0',
                  totalFee: '₹28,000',
                  invoiceNumber: 'INV-2026-001'
                };
                const maxDue = parseInt(String(rec.due || '').replace(/[^0-9]/g, ''), 10) || 12500;
                const amtToPay = parseInt(String(payAmountInput || maxDue).replace(/[^0-9]/g, ''), 10) || maxDue;

                return (
                  <div>
                    <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Student Fee Due:</span>
                        <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#dc2626' }}>{rec.due}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                        Student: <strong>{rec.name}</strong> ({rec.class} &bull; Roll: <code>{rec.roll}</code>) &bull; Inv: <code>{rec.invoiceNumber || 'INV-2026-001'}</code>
                      </div>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                        Enter Amount to Pay (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={maxDue}
                        value={payAmountInput}
                        onChange={(e) => setPayAmountInput(e.target.value)}
                        placeholder={`Max ₹${maxDue.toLocaleString('en-IN')}`}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          color: '#0f172a',
                          outline: 'none'
                        }}
                      />
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                        You can pay in full (₹{maxDue.toLocaleString('en-IN')}) or make a partial installment.
                      </div>
                    </div>

                    <div style={{ marginBottom: '18px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>Select Payment Mode</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                        {['UPI', 'Card', 'NetBanking'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            className={`btn btn-sm ${paymentMethod === m ? 'btn-primary' : 'btn-outline'}`}
                            style={{ padding: '10px 4px', fontSize: '0.85rem' }}
                            onClick={() => setPaymentMethod(m)}
                          >
                            {m === 'UPI' ? ' UPI / GPay' : m === 'Card' ? ' Debit/Credit' : ' Net Banking'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {paymentMethod === 'UPI' && (
                      <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '8px', textAlign: 'center', marginBottom: '20px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#047857', marginBottom: '4px' }}>Instant UPI VPA</div>
                        <code>zenschool.ssv@hdfcbank</code>
                        <div style={{ fontSize: '0.75rem', color: '#065f46', marginTop: '4px' }}>Supports Google Pay, PhonePe, Paytm, BHIM</div>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsPaymentModalOpen(false)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={async () => {
                          const currentPaid = parseInt(String(rec.paid || '0').replace(/[^0-9]/g, ''), 10) || 0;
                          const totalVal = parseInt(String(rec.totalFee || '0').replace(/[^0-9]/g, ''), 10) || (currentPaid + maxDue);
                          const newPaidNum = currentPaid + amtToPay;
                          const newDueNum = Math.max(0, totalVal - newPaidNum);

                          const updatedBill = {
                            _id: rec.id,
                            rollNo: rec.roll,
                            studentId: rec.roll,
                            studentName: rec.name,
                            grade: rec.class?.split('-')[0] || 'Grade 10',
                            section: rec.class?.split('-')[1] || 'A',
                            totalFees: totalVal,
                            paidAmount: newPaidNum,
                            pendingAmount: newDueNum,
                            invoiceNumber: rec.invoiceNumber || 'INV-2026-001',
                            dueDate: rec.dueDate || '2026-10-15',
                            parentName: rec.parent || 'Parent',
                            parentPhone: rec.phone || '+91 98456 12301'
                          };

                          
                          try {
                            if (rec.id || rec.invoiceNumber) {
                              await api.recordStudentBillPayment(rec.id || rec.invoiceNumber, {
                                amount: amtToPay,
                                paymentMethod: paymentMethod === 'UPI' ? 'UPI / NetBanking' : 'Bank Transfer',
                                paymentDate: new Date().toISOString().split('T')[0],
                                remarks: `Online portal checkout by ${role}`
                              });
                            }
                          } catch (e) {
                            console.warn('API bill payment fallback:', e);
                          }

                          syncBillToPortalFeeRecords(updatedBill);
                          setIsPaymentModalOpen(false);
                          setFeedback({
                            title: 'Payment Successful',
                            body: `₹${amtToPay.toLocaleString('en-IN')}/- received successfully via Razorpay/UPI gateway for ${rec.name}.\nRemaining Pending Dues: ₹${newDueNum.toLocaleString('en-IN')}.\nReceipt REC-2026-${Math.floor(100 + Math.random() * 900)} generated & SMS acknowledgement sent.`,
                          });
                        }}
                      >
                        Pay ₹{amtToPay.toLocaleString('en-IN')} Securely ✓
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      
      {reportCardStudent && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content" style={{ maxWidth: '640px', padding: 0, overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e3a8a' }}>Official Academic Term Report Card</h3>
              <button className="modal-close" onClick={() => setReportCardStudent(null)}>&times;</button>
            </div>
            <div style={{ padding: '24px 28px' }} id="printable-report-card">
              <div style={{ textAlign: 'center', borderBottom: '2px solid #1e3a8a', paddingBottom: '14px', marginBottom: '18px' }}>
                <h3 style={{ margin: '0 0 4px 0', color: '#1e3a8a', fontSize: '1.3rem' }}>Sri Sankara Vidhyasala Girls High School</h3>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Affiliated to State Board &bull; Kodumudi, Tamil Nadu</div>
                <div style={{ fontWeight: 700, marginTop: '8px', fontSize: '0.95rem', color: '#0f172a' }}>
                  CONTINUOUS & COMPREHENSIVE EVALUATION (CCE) REPORT — 2026-27
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', background: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '18px', fontSize: '0.88rem' }}>
                <div>Student Name: <strong>{reportCardStudent.name}</strong></div>
                <div>Roll Number: <strong>{reportCardStudent.roll}</strong></div>
                <div>Standard / Section: <strong>{reportCardStudent.class}</strong></div>
                <div>Overall Attendance: <strong style={{ color: '#047857' }}>{reportCardStudent.attendance || '96%'}</strong></div>
              </div>

              <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '18px' }}>
                <table className="student-scorecard-table" style={{ width: '100%', minWidth: '460px', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                      <th style={{ textAlign: 'left', padding: '8px 10px' }}>Subject</th>
                      <th style={{ textAlign: 'center', padding: '8px 10px' }}>Maximum</th>
                      <th style={{ textAlign: 'center', padding: '8px 10px' }}>Marks Scored</th>
                      <th style={{ textAlign: 'center', padding: '8px 10px' }}>Grade</th>
                    </tr>
                  </thead>
                <tbody>
                  {(reportCardStudent.marks || []).map((m) => (
                    <tr key={m.subject} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '8px 10px' }}><strong>{m.subject}</strong></td>
                      <td style={{ textAlign: 'center', padding: '8px 10px' }}>{m.max}</td>
                      <td style={{ textAlign: 'center', padding: '8px 10px', fontWeight: 700 }}>{m.scored}</td>
                      <td style={{ textAlign: 'center', padding: '8px 10px' }}>
                        <span className={`badge ${m.grade === 'A+' || m.grade === 'A' ? 'badge-success' : 'badge-primary'}`}>
                          {m.grade}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '20px', fontSize: '0.85rem' }}>
                <strong>Class Teacher Remarks:</strong>
                <p style={{ margin: '4px 0 0 0', color: '#475569', fontStyle: 'italic' }}>
                  "Exemplary dedication in STEM and languages. Demonstrates keen analytical understanding and active participation."
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '20px', borderTop: '1px dashed #cbd5e1', fontSize: '0.8rem', color: '#64748b' }}>
                <div>Class Teacher: <strong>Mrs. Priya Krishnan</strong></div>
                <div>Principal: <strong>Dr. Savithri Raman</strong></div>
                <div>Date of Issue: <strong>{new Date().toLocaleDateString()}</strong></div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', padding: '12px 20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setReportCardStudent(null)}>
                Close
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
                Print / Save PDF Report Card
              </button>
            </div>
          </div>
        </div>
      )}

      
      
      
      {analyticsModal && (
        <div className="modal-backdrop" onClick={() => setAnalyticsModal(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '850px', width: '92%', borderRadius: '14px', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            
            <div
              style={{
                background:
                  analyticsModal === 'attendance'
                    ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                    : analyticsModal === 'students'
                    ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
                    : analyticsModal === 'staff'
                    ? 'linear-gradient(135deg, #b45309 0%, #f59e0b 100%)'
                    : analyticsModal === 'non-teaching'
                    ? 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)'
                    : analyticsModal === 'operations-works'
                    ? 'linear-gradient(135deg, #be185d 0%, #ec4899 100%)'
                    : 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 100%)',
                color: '#ffffff',
                padding: '20px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.01em' }}>
                  {analyticsModal === 'attendance' && ' Daily Attendance — Class-Wise Detailed Report'}
                  {analyticsModal === 'students' && ' Enrolled Students — Section Distribution & Class Strength'}
                  {analyticsModal === 'staff' && ' Teaching Faculty — Attendance & Leave Roster'}
                  {analyticsModal === 'non-teaching' && ' Non-Teaching & Administrative Staff — Duty Register'}
                  {analyticsModal === 'operations-works' && ' Campus Operations & Administrative Works Pipeline'}
                  {analyticsModal === 'results' && ' Board Exam & Academic Performance by Subject'}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                  {analyticsModal === 'attendance' && `Live morning session roll call audit • Date: ${new Date().toLocaleDateString()}`}
                  {analyticsModal === 'students' && 'Academic Year 2026-27 Active Enrollment Register'}
                  {analyticsModal === 'staff' && 'Daily faculty attendance log and substitute coverage map'}
                  {analyticsModal === 'non-teaching' && 'Non-academic staff duty deployment, office admin & lab support'}
                  {analyticsModal === 'operations-works' && 'Real-time tracking of institutional daily tasks, audits & compliance'}
                  {analyticsModal === 'results' && 'Comprehensive subject-wise pass percentage and distinction count'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAnalyticsModal(null)}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ✕
              </button>
            </div>

            
            <div style={{ padding: '24px', maxHeight: '72vh', overflowY: 'auto' }}>
              
              {analyticsModal === 'attendance' && (() => {
                const selDateObj = new Date(selectedAttendanceDate);
                const dayOfWeek = selDateObj.getDay();
                const isSunday = dayOfWeek === 0;
                const formattedDateStr = selDateObj.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });

                
                const dateSeed = (selDateObj.getDate() * 3 + selDateObj.getMonth()) % 5;
                const absenteeDelta = isSunday ? 0 : (dateSeed - 2); 
                const totalStudents = 482;
                const totalAbsent = isSunday ? 0 : Math.max(8, 22 + absenteeDelta);
                const totalPresent = isSunday ? 0 : totalStudents - totalAbsent;
                const overallPct = isSunday ? '0.0%' : ((totalPresent / totalStudents) * 100).toFixed(1) + '%';

                const classRows = [
                  { cls: 'Grade 10-A', teacher: 'Mrs. Priya Krishnan', total: 38, basePresent: 36 },
                  { cls: 'Grade 10-B', teacher: 'Mr. Ramanathan K.', total: 37, basePresent: 36 },
                  { cls: 'Grade 11-A', teacher: 'Dr. Anandhi Rajan', total: 40, basePresent: 39 },
                  { cls: 'Grade 11-B', teacher: 'Mrs. Jayanthi S.', total: 39, basePresent: 37 },
                  { cls: 'Grade 12-A', teacher: 'Mr. Vijay Ananth', total: 42, basePresent: 41 },
                  { cls: 'Grade 12-B', teacher: 'Mrs. Chitra Devi', total: 41, basePresent: 39 },
                  { cls: 'Grade 9-A', teacher: 'Mrs. Selvi Murugan', total: 36, basePresent: 34 },
                  { cls: 'Grade 9-B', teacher: 'Mr. V. Balaji', total: 35, basePresent: 33 },
                  { cls: 'Grade 8-A', teacher: 'Ms. Meena Kumari', total: 36, basePresent: 35 },
                  { cls: 'Grade 8-B', teacher: 'Ms. K. Suganthi', total: 35, basePresent: 33 },
                  { cls: 'Grade 7-A', teacher: 'Mrs. Lakshmi Narayanan', total: 34, basePresent: 33 },
                  { cls: 'Grade 6-A', teacher: 'Mr. K. Parthiban', total: 33, basePresent: 31 },
                ].map((c, i) => {
                  if (isSunday) {
                    return { ...c, present: 0, absent: 0, pct: '—', status: 'Holiday (Sunday)' };
                  }
                  const offset = ((i + dateSeed) % 3 === 0) ? 1 : 0;
                  const present = Math.min(c.total, Math.max(c.total - 4, c.basePresent + (offset === 1 ? -1 : 0)));
                  const absent = c.total - present;
                  const pctNum = ((present / c.total) * 100).toFixed(1);
                  const status = pctNum >= 97 ? 'Top Performing' : pctNum >= 94 ? 'Normal' : 'Attention';
                  return { ...c, present, absent, pct: `${pctNum}%`, status };
                });

                return (
                  <div>
                    
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '14px 18px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        marginBottom: '20px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>
                          Select Attendance Date:
                        </span>
                        <input
                          type="date"
                          value={selectedAttendanceDate}
                          onChange={(e) => setSelectedAttendanceDate(e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          style={{
                            padding: '6px 12px',
                            border: '1.5px solid #10b981',
                            borderRadius: '8px',
                            fontWeight: 700,
                            color: '#047857',
                            background: '#ffffff',
                            fontSize: '0.92rem',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedAttendanceDate(new Date().toISOString().split('T')[0])}
                          style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          Today
                        </button>
                      </div>

                      <div style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 600 }}>
                        Viewing: <strong style={{ color: '#047857' }}>{formattedDateStr}</strong>
                      </div>
                    </div>

                    {isSunday ? (
                      <div
                        style={{
                          padding: '30px',
                          textAlign: 'center',
                          background: '#fffbeb',
                          borderRadius: '12px',
                          border: '1px solid #fde68a',
                          marginBottom: '20px',
                        }}
                      >
                        <div style={{ fontSize: '2rem', marginBottom: '8px' }}></div>
                        <h4 style={{ margin: '0 0 4px 0', color: '#92400e' }}>School Holiday (Sunday)</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#b45309' }}>
                          No classes scheduled for Sunday. Select a weekday (Monday to Saturday) to view class-wise attendance register.
                        </p>
                      </div>
                    ) : (
                      <>
                        
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                            gap: '12px',
                            marginBottom: '20px',
                          }}
                        >
                          <div style={{ background: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                            <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>
                              Date Attendance Rate
                            </span>
                            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>{overallPct}</div>
                            <span style={{ fontSize: '0.72rem', color: '#059669' }}>
                              {totalPresent} Present / {totalStudents} Total
                            </span>
                          </div>

                          <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                            <span style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>
                              Highest Section
                            </span>
                            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1d4ed8' }}>
                              {classRows[4].pct}
                            </div>
                            <span style={{ fontSize: '0.72rem', color: '#2563eb' }}>
                              Grade 12-A ({classRows[4].present}/{classRows[4].total})
                            </span>
                          </div>

                          <div style={{ background: '#fef3c7', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                            <span style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>
                              Total Absentees
                            </span>
                            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309' }}>{totalAbsent}</div>
                            <span style={{ fontSize: '0.72rem', color: '#d97706' }}>Parent SMS Notifications Dispatched ✓</span>
                          </div>
                        </div>

                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>
                            All Classes & Sections Breakdown for {formattedDateStr}:
                          </h4>
                          <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
                            12 Active Sections
                          </span>
                        </div>

                        <div className="table-responsive">
                          <table className="sa-schools-table">
                            <thead>
                              <tr>
                                <th>Class & Section</th>
                                <th>Class Teacher</th>
                                <th>Total Strength</th>
                                <th>Present</th>
                                <th>Absent</th>
                                <th>Attendance %</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'center' }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {classRows.map((row, idx) => (
                                <tr
                                  key={idx}
                                  style={{ cursor: 'pointer', transition: 'background 0.15s ease' }}
                                  title={`Click to view student attendance for ${row.cls}`}
                                  onClick={() => setAttendanceClassModal({ ...row, date: formattedDateStr })}
                                >
                                  <td data-label="Class & Section"><strong style={{ color: '#1e40af' }}>{row.cls}</strong></td>
                                  <td data-label="Class Teacher">{row.teacher}</td>
                                  <td data-label="Total Strength">{row.total}</td>
                                  <td data-label="Present"><span style={{ color: '#16a34a', fontWeight: 700 }}>{row.present}</span></td>
                                  <td data-label="Absent"><span style={{ color: '#dc2626', fontWeight: 700 }}>{row.absent}</span></td>
                                  <td data-label="Attendance %">
                                    <span className={`badge ${parseFloat(row.pct) >= 97 ? 'badge-success' : parseFloat(row.pct) >= 94 ? 'badge-primary' : 'badge-warning'}`}>
                                      {row.pct}
                                    </span>
                                  </td>
                                  <td data-label="Status">
                                    <span style={{ fontSize: '0.78rem', color: row.status.includes('Top') ? '#16a34a' : row.status === 'Normal' ? '#2563eb' : '#d97706', fontWeight: 600 }}>
                                      {row.status}
                                    </span>
                                  </td>
                                  <td data-label="Action" style={{ textAlign: 'center' }}>
                                    <span style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700 }}>
                                      View Roll Call &rarr;
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}

              
              {analyticsModal === 'students' && (
                <div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '12px',
                      marginBottom: '20px',
                    }}
                  >
                    <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                      <span style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Total Enrolled</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e3a8a' }}>482 Students</div>
                      <span style={{ fontSize: '0.72rem', color: '#2563eb' }}>16 Sections Active</span>
                    </div>

                    <div style={{ background: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                      <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Girl Students Ratio</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>54.2%</div>
                      <span style={{ fontSize: '0.72rem', color: '#059669' }}>261 Girls / 221 Boys</span>
                    </div>

                    <div style={{ background: '#faf5ff', padding: '14px', borderRadius: '10px', border: '1px solid #e9d5ff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>New Admissions (2026-27)</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#7e22ce' }}>+84 Fresh Admissions</div>
                      <span style={{ fontSize: '0.72rem', color: '#9333ea' }}>+12% Annual Growth</span>
                    </div>
                  </div>

                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#1e293b' }}>
                    Section Capacity & Enrolled Strength Matrix:
                  </h4>
                  <div className="table-responsive">
                    <table className="sa-schools-table">
                      <thead>
                        <tr>
                          <th>Grade / Standard</th>
                          <th>Sections</th>
                          <th>Total Students</th>
                          <th>Boys</th>
                          <th>Girls</th>
                          <th>Class Capacity</th>
                          <th>Occupancy</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { grade: 'Grade 12 (Higher Secondary)', sections: '12-A (Sci), 12-B (Com)', total: 83, boys: 38, girls: 45, cap: 90, occ: '92.2%' },
                          { grade: 'Grade 11 (Higher Secondary)', sections: '11-A (Sci), 11-B (Arts)', total: 79, boys: 36, girls: 43, cap: 90, occ: '87.7%' },
                          { grade: 'Grade 10 (Secondary Board)', sections: '10-A, 10-B', total: 75, boys: 34, girls: 41, cap: 80, occ: '93.7%' },
                          { grade: 'Grade 9 (Secondary)', sections: '9-A, 9-B', total: 71, boys: 32, girls: 39, cap: 80, occ: '88.7%' },
                          { grade: 'Grade 8 (Middle School)', sections: '8-A, 8-B', total: 71, boys: 33, girls: 38, cap: 80, occ: '88.7%' },
                          { grade: 'Grade 7 (Middle School)', sections: '7-A, 7-B', total: 68, boys: 31, girls: 37, cap: 80, occ: '85.0%' },
                          { grade: 'Grade 6 (Upper Primary)', sections: '6-A', total: 35, boys: 17, girls: 18, cap: 40, occ: '87.5%' },
                        ].map((row, idx) => (
                          <tr key={idx}>
                            <td data-label="Grade / Standard"><strong>{row.grade}</strong></td>
                            <td data-label="Sections">{row.sections}</td>
                            <td data-label="Total Students"><strong>{row.total}</strong></td>
                            <td data-label="Boys">{row.boys}</td>
                            <td data-label="Girls">{row.girls}</td>
                            <td data-label="Class Capacity">{row.cap}</td>
                            <td data-label="Occupancy">
                              <span className="badge badge-success">{row.occ}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              
              {analyticsModal === 'staff' && (() => {
                const sDate = new Date(staffAttendanceDate);
                const dayNum = sDate.getDay();
                const isSunday = dayNum === 0;
                const formattedDate = sDate.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });

                const allLeaves = (staffLeaves && staffLeaves.length > 0) ? staffLeaves : (getPortalData()?.staffLeaves || []);
                const facultyPool = [
                  { name: 'Mrs. Priya Krishnan', dept: 'Mathematics', cls: 'Grade 10-A', punch: '08:15 AM', periods: '5 Periods', phone: '+91 98401 23451' },
                  { name: 'Dr. Anandhi Rajan', dept: 'Physics', cls: 'Grade 11-A', punch: '08:20 AM', periods: '4 Periods + Lab', phone: '+91 98401 23452' },
                  { name: 'Mr. Vijay Ananth', dept: 'Computer Science', cls: 'Grade 12-A', punch: '08:12 AM', periods: '5 Periods', phone: '+91 98401 23455' },
                  { name: 'Mrs. Selvi Murugan', dept: 'Chemistry', cls: 'Grade 9-A', punch: '—', periods: 'Substituted by Dr. Rajan', phone: '+91 98401 23455' },
                  { name: 'Mr. Ramanathan K.', dept: 'Computer Science', cls: 'Grade 10-B', punch: '08:25 AM', periods: '4 Lab Sessions', phone: '+91 98401 23457' },
                  { name: 'Mrs. Jayanthi S.', dept: 'English', cls: 'Grade 11-B', punch: '08:18 AM', periods: '5 Periods', phone: '+91 98401 23458' },
                  { name: 'Ms. K. Suganthi', dept: 'Social Science', cls: 'Grade 8-B', punch: '08:22 AM', periods: '4 Periods', phone: '+91 98401 23459' },
                  { name: 'Mr. V. Balaji', dept: 'Biology', cls: 'Grade 9-B', punch: '—', periods: 'Substituted by Ms. Meena', phone: '+91 98401 23460' },
                ];

                const baseList = (data.teachers && data.teachers.length > 0) ? data.teachers.map((t) => ({
                  name: t.name,
                  dept: t.subject || t.onboardSubject || 'General',
                  cls: t.class || 'Grade 10-A',
                  punch: '08:15 AM',
                  periods: '5 Periods',
                  phone: t.phone || '+91 98401 23450',
                  status: t.status
                })) : facultyPool;

                const computedFaculty = baseList.map((f) => {
                  if (isSunday) {
                    return { ...f, status: 'Holiday (Sunday)', punch: '—', isPresent: false };
                  }
                  const leaveRec = getStaffLeaveOnDate(f.name, staffAttendanceDate, allLeaves);
                  const isPresent = !leaveRec && f.status !== 'On Leave';
                  return {
                    ...f,
                    status: isPresent ? 'On Duty' : (leaveRec ? (leaveRec.status === 'Approved' ? `On Approved Leave (${leaveRec.type || 'Casual'})` : `On Leave (${leaveRec.type || 'Applied'})`) : 'On Leave'),
                    punch: isPresent ? f.punch : '—',
                    periods: leaveRec && leaveRec.substituteTeacher ? `Substituted by ${leaveRec.substituteTeacher}` : f.periods,
                    isPresent
                  };
                });

                const presentCount = isSunday ? 0 : computedFaculty.filter(f => f.isPresent).length;
                const leaveCount = isSunday ? 0 : computedFaculty.length - presentCount;

                return (
                  <div>
                    
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 18px',
                        background: '#fffbeb',
                        border: '1.5px solid #fde68a',
                        borderRadius: '10px',
                        marginBottom: '18px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#92400e' }}>
                           Check Teaching Attendance by Date:
                        </span>
                        <input
                          type="date"
                          value={staffAttendanceDate}
                          onChange={(e) => setStaffAttendanceDate(e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          style={{
                            padding: '6px 12px',
                            border: '1.5px solid #d97706',
                            borderRadius: '8px',
                            fontWeight: 700,
                            color: '#92400e',
                            background: '#ffffff',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setStaffAttendanceDate(new Date().toISOString().split('T')[0])}
                          style={{ fontSize: '0.78rem', padding: '4px 10px', borderColor: '#d97706', color: '#92400e' }}
                        >
                          Today
                        </button>
                      </div>
                      <span className="badge badge-amber" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        {formattedDate} {isSunday ? '• Institutional Holiday' : ''}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                        marginBottom: '20px',
                      }}
                    >
                      <div style={{ background: '#fef3c7', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                        <span style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>Present on Duty</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309' }}>
                          {presentCount} / {computedFaculty.length} Faculty
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#d97706' }}>
                          {computedFaculty.length ? ((presentCount / computedFaculty.length) * 100).toFixed(1) : 0}% Attendance Rate
                        </span>
                      </div>

                      <div style={{ background: '#fee2e2', padding: '14px', borderRadius: '10px', border: '1px solid #fca5a5' }}>
                        <span style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 700, textTransform: 'uppercase' }}>On Approved Leave / Absent</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626' }}>{leaveCount} Faculty</div>
                        <span style={{ fontSize: '0.72rem', color: '#b91c1c' }}>Roster Substitute Active ✓</span>
                      </div>

                      <div style={{ background: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                        <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Classes Coverage</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>{isSunday ? 'Holiday' : '100%'}</div>
                        <span style={{ fontSize: '0.72rem', color: '#059669' }}>All periods manned</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 10px 0' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>
                        Teaching Faculty Daily Log &bull; <span style={{ color: '#b45309', fontWeight: 800 }}>Click any teacher's name</span> to view past attendance:
                      </h4>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}> Click row for timetable / Click name for attendance</span>
                    </div>

                    <div className="table-responsive">
                      <table className="sa-schools-table">
                        <thead>
                          <tr>
                            <th>Faculty Name (Click for History)</th>
                            <th>Department</th>
                            <th>Assigned Class</th>
                            <th>Morning Punch</th>
                            <th>Duty Status</th>
                            <th>Periods</th>
                            <th style={{ textAlign: 'center' }}>Timetable</th>
                          </tr>
                        </thead>
                        <tbody>
                          {computedFaculty.map((t, idx) => {
                            const isSelected = activeTimetableStaff?.name === t.name;
                            return (
                              <tr
                                key={idx}
                                onClick={() => {
                                  setActiveTimetableStaff(isSelected ? null : t);
                                  setStaffTimetableModal(t);
                                }}
                                style={{
                                  cursor: 'pointer',
                                  transition: 'background-color 0.15s ease',
                                  background: isSelected ? '#eff6ff' : 'transparent',
                                }}
                                title={`Click to view ${t.name}'s details`}
                              >
                                <td data-label="Faculty Name">
                                  <div
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedStaffHistory({
                                        name: t.name,
                                        type: 'Teaching Staff',
                                        role: `${t.dept} Teacher`,
                                        department: t.dept,
                                        phone: t.phone,
                                        baseDate: staffAttendanceDate,
                                        currentStatus: t.status,
                                        currentPunch: t.punch,
                                      });
                                    }}
                                    style={{
                                      color: '#1d4ed8',
                                      fontWeight: 800,
                                      textDecoration: 'underline',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      cursor: 'pointer',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      background: '#eff6ff'
                                    }}
                                    title="Click to view full attendance history for this teacher"
                                  >
                                     {t.name}
                                    <span style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: 600 }}></span>
                                  </div>
                                </td>
                                <td data-label="Department">{t.dept}</td>
                                <td data-label="Assigned Class">{t.cls}</td>
                                <td data-label="Morning Punch"><code>{t.punch}</code></td>
                                <td data-label="Duty Status">
                                  <span className={`badge ${t.status === 'On Duty' ? 'badge-success' : t.status.includes('Holiday') ? 'badge-info' : 'badge-danger'}`}>
                                    {t.status}
                                  </span>
                                </td>
                                <td data-label="Periods Assigned">{t.periods}</td>
                                <td data-label="Timetable" style={{ textAlign: 'center' }}>
                                  <button
                                    type="button"
                                    className={`btn ${isSelected ? 'btn-success' : 'btn-primary'} btn-sm`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveTimetableStaff(isSelected ? null : t);
                                      setStaffTimetableModal(t);
                                    }}
                                    style={{
                                      padding: '4px 10px',
                                      fontSize: '0.78rem',
                                      borderRadius: '6px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}
                                  >
                                     {isSelected ? 'Viewing Timetable ✓' : 'View Timetable →'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    
                    {activeTimetableStaff && (() => {
                      const staff = activeTimetableStaff;
                      const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
                      const allPeriods = [
                        { period: 1, time: '09:00 - 10:00' },
                        { period: 2, time: '10:15 - 11:15' },
                        { period: 3, time: '11:30 - 12:30' },
                        { period: 4, time: '01:30 - 02:30' },
                        { period: 5, time: '02:45 - 03:45' },
                      ];

                      const assignedSlots = (data.classTimetables || []).filter(
                        (s) => s.teacherName === staff.name
                      );

                      const getInlineSlot = (day, pNum) => {
                        const match = assignedSlots.find(
                          (s) => s.day === day && parseInt(s.period) === pNum
                        );
                        if (match) return match;
                        const hash = (staff.name.charCodeAt(0) + day.charCodeAt(0) + pNum) % 6;
                        if (hash === 0 || hash === 3) return null;
                        const gradeFallback = staff.cls && staff.cls.includes('Grade') ? staff.cls : 'Grade 10-B';
                        return {
                          className: gradeFallback,
                          subject: staff.dept || 'Core Subject',
                          room: 'Room ' + (100 + (pNum * 2))
                        };
                      };

                      return (
                        <div
                          style={{
                            marginTop: '20px',
                            border: '2px solid #3b82f6',
                            borderRadius: '12px',
                            background: '#ffffff',
                            overflow: 'hidden',
                            boxShadow: '0 8px 24px rgba(37,99,235,0.12)',
                            animation: 'fadeIn 0.2s ease-in-out'
                          }}
                        >
                          <div
                            style={{
                              background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                              color: '#ffffff',
                              padding: '12px 18px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '1.3rem' }}></span>
                              <div>
                                <strong style={{ fontSize: '1rem' }}>
                                  Weekly Teaching Timetable &mdash; {staff.name}
                                </strong>
                                <span style={{ fontSize: '0.8rem', opacity: 0.9, marginLeft: '8px' }}>
                                  ({staff.dept} &bull; {staff.cls})
                                </span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => window.print()}
                                style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', fontSize: '0.78rem' }}
                              >
                                 Print
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTimetableStaff(null)}
                                style={{
                                  background: 'rgba(255,255,255,0.25)',
                                  border: 'none',
                                  color: '#ffffff',
                                  borderRadius: '50%',
                                  width: '26px',
                                  height: '26px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 700
                                }}
                                title="Close Timetable"
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          <div className="table-responsive" style={{ padding: '16px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                            <table className="timetable-grid timetable-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', minWidth: '600px' }}>
                              <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                  <th style={{ padding: '10px 8px', fontSize: '0.82rem', textAlign: 'left', color: '#1e3a8a', width: '130px' }}>
                                    Period / Time
                                  </th>
                                  {allDays.map((d) => (
                                    <th key={d} style={{ padding: '10px 8px', fontSize: '0.82rem', color: '#1e3a8a' }}>
                                      {d}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {allPeriods.map((p) => (
                                  <tr key={p.period} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                    <td style={{ padding: '8px 10px', textAlign: 'left', background: '#f8fafc', borderRight: '1px solid #e2e8f0' }}>
                                      <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.82rem' }}>
                                        Period {p.period}
                                      </div>
                                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                        {p.time}
                                      </div>
                                    </td>
                                    {allDays.map((d) => {
                                      const slot = getInlineSlot(d, p.period);
                                      return (
                                        <td key={d} style={{ padding: '6px', verticalAlign: 'top' }}>
                                          {slot ? (
                                            <div
                                              style={{
                                                background: '#eff6ff',
                                                borderLeft: '3px solid #2563eb',
                                                padding: '6px 8px',
                                                borderRadius: '5px',
                                                textAlign: 'left',
                                              }}
                                            >
                                              <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.78rem' }}>
                                                {slot.subject}
                                              </div>
                                              <div style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: 600 }}>
                                                 {slot.className}
                                              </div>
                                            </div>
                                          ) : (
                                            <div
                                              style={{
                                                background: '#f8fafc',
                                                border: '1px dashed #cbd5e1',
                                                padding: '6px 8px',
                                                borderRadius: '5px',
                                                color: '#94a3b8',
                                                fontSize: '0.72rem',
                                              }}
                                            >
                                              Free Period
                                            </div>
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              
              {analyticsModal === 'results' && (
                <div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '12px',
                      marginBottom: '20px',
                    }}
                  >
                    <div style={{ background: '#faf5ff', padding: '14px', borderRadius: '10px', border: '1px solid #e9d5ff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>Overall Pass Rate</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#6d28d9' }}>98.2%</div>
                      <span style={{ fontSize: '0.72rem', color: '#7c3aed' }}>State Board Mock Exam Series</span>
                    </div>

                    <div style={{ background: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                      <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Distinctions (A+)</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>148 Students</div>
                      <span style={{ fontSize: '0.72rem', color: '#059669' }}>38% of total student body</span>
                    </div>

                    <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                      <span style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Centum Scores (100/100)</span>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e3a8a' }}>18 Centums</div>
                      <span style={{ fontSize: '0.72rem', color: '#2563eb' }}>Math (9), Physics (6), CS (3)</span>
                    </div>
                  </div>

                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#1e293b' }}>
                    Subject-Wise Academic Performance & Distinctions:
                  </h4>
                  <div className="table-responsive">
                    <table className="sa-schools-table">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Department Head</th>
                          <th>Students Appeared</th>
                          <th>Pass Rate %</th>
                          <th>Class Average Score</th>
                          <th>Centums (100)</th>
                          <th>Performance Rating</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { subject: 'Mathematics', hod: 'Mrs. Priya Krishnan', appeared: 78, pass: '99.1%', avg: '88.5%', centum: 9, rating: 'Outstanding' },
                          { subject: 'Physics', hod: 'Dr. Anandhi Rajan', appeared: 78, pass: '98.5%', avg: '86.2%', centum: 6, rating: 'Excellent' },
                          { subject: 'Chemistry', hod: 'Mrs. Selvi Murugan', appeared: 78, pass: '97.4%', avg: '83.7%', centum: 2, rating: 'Very Good' },
                          { subject: 'Computer Science', hod: 'Mr. Ramanathan K.', appeared: 45, pass: '100%', avg: '92.4%', centum: 3, rating: 'Exceptional' },
                          { subject: 'English Literature', hod: 'Mrs. Jayanthi S.', appeared: 78, pass: '98.8%', avg: '85.6%', centum: 1, rating: 'Excellent' },
                          { subject: 'Tamil Language', hod: 'Mr. K. Parthiban', appeared: 78, pass: '99.5%', avg: '89.1%', centum: 4, rating: 'Outstanding' },
                        ].map((row, idx) => (
                          <tr key={idx}>
                            <td data-label="Subject"><strong>{row.subject}</strong></td>
                            <td data-label="Department Head">{row.hod}</td>
                            <td data-label="Students Appeared">{row.appeared}</td>
                            <td data-label="Pass Rate %"><strong style={{ color: '#16a34a' }}>{row.pass}</strong></td>
                            <td data-label="Class Average">{row.avg}</td>
                            <td data-label="Centums (100)"><span className="badge badge-success">{row.centum} Centum</span></td>
                            <td data-label="Rating">
                              <span className="badge badge-primary">{row.rating}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              
              {analyticsModal === 'non-teaching' && (() => {
                const sDate = new Date(staffAttendanceDate);
                const dayNum = sDate.getDay();
                const isSunday = dayNum === 0;
                const formattedDate = sDate.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });

                const rawList = data.nonTeachingStaff || [];
                const allLeaves = (staffLeaves && staffLeaves.length > 0) ? staffLeaves : (getPortalData()?.staffLeaves || []);

                const computedNonTeaching = rawList.map((st) => {
                  if (isSunday) {
                    return { ...st, status: 'Holiday (Sunday)', isPresent: false };
                  }
                  const leaveRec = getStaffLeaveOnDate(st.name, staffAttendanceDate, allLeaves);
                  const isPresent = !leaveRec && st.status !== 'On Leave';
                  return {
                    ...st,
                    status: isPresent ? 'On Duty' : (leaveRec ? (leaveRec.status === 'Approved' ? `On Approved Leave (${leaveRec.type || 'Casual'})` : `On Leave (${leaveRec.type || 'Applied'})`) : 'On Leave'),
                    isPresent
                  };
                });

                const presentCount = isSunday ? 0 : computedNonTeaching.filter(s => s.isPresent).length;
                const leaveCount = isSunday ? 0 : computedNonTeaching.length - presentCount;

                return (
                  <div>
                    
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 18px',
                        background: '#ecfeff',
                        border: '1.5px solid #a5f3fc',
                        borderRadius: '10px',
                        marginBottom: '18px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0e7490' }}>
                           Check Non-Teaching Attendance by Date:
                        </span>
                        <input
                          type="date"
                          value={staffAttendanceDate}
                          onChange={(e) => setStaffAttendanceDate(e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          style={{
                            padding: '6px 12px',
                            border: '1.5px solid #0891b2',
                            borderRadius: '8px',
                            fontWeight: 700,
                            color: '#0e7490',
                            background: '#ffffff',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setStaffAttendanceDate(new Date().toISOString().split('T')[0])}
                          style={{ fontSize: '0.78rem', padding: '4px 10px', borderColor: '#0891b2', color: '#0e7490' }}
                        >
                          Today
                        </button>
                      </div>
                      <span className="badge badge-teal" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        {formattedDate} {isSunday ? '• Institutional Holiday' : ''}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                        marginBottom: '20px',
                      }}
                    >
                      <div style={{ background: '#ecfeff', padding: '14px', borderRadius: '10px', border: '1px solid #a5f3fc' }}>
                        <span style={{ fontSize: '0.75rem', color: '#0e7490', fontWeight: 700, textTransform: 'uppercase' }}>Present on Duty</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0891b2' }}>
                          {presentCount} / {computedNonTeaching.length} Staff
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#06b6d4' }}>Campus Admin & Labs Operational</span>
                      </div>

                      <div style={{ background: '#fee2e2', padding: '14px', borderRadius: '10px', border: '1px solid #fca5a5' }}>
                        <span style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 700, textTransform: 'uppercase' }}>On Approved Leave / Absent</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626' }}>
                          {leaveCount} Staff
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#b91c1c' }}>Reliever Assigned ✓</span>
                      </div>

                      <div style={{ background: '#f0fdf4', padding: '14px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                        <span style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Key Functions Covered</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d' }}>{isSunday ? 'Holiday' : '100%'}</div>
                        <span style={{ fontSize: '0.72rem', color: '#16a34a' }}>Accounts, Office, Lab & Security</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 10px 0' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>
                        Non-Academic Staff Register &bull; <span style={{ color: '#0891b2', fontWeight: 800 }}>Click any name</span> to view attendance record:
                      </h4>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}> Click staff name for date-wise attendance log</span>
                    </div>

                    <div className="table-responsive">
                      <table className="sa-schools-table">
                        <thead>
                          <tr>
                            <th>Staff Name (Click for History)</th>
                            <th>Role / Title</th>
                            <th>Department</th>
                            <th>Work Shift</th>
                            <th>Primary Operational Responsibility</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {computedNonTeaching.map((st, idx) => (
                            <tr key={idx}>
                              <td data-label="Staff Name">
                                <div
                                  onClick={() => {
                                    setSelectedStaffHistory({
                                      name: st.name,
                                      type: 'Non-Teaching Staff',
                                      role: st.role,
                                      department: st.department,
                                      phone: st.phone,
                                      baseDate: staffAttendanceDate,
                                      currentStatus: st.status,
                                      currentPunch: st.shift ? st.shift.split(' - ')[0] : '08:30 AM',
                                    });
                                  }}
                                  style={{
                                    color: '#0891b2',
                                    fontWeight: 800,
                                    textDecoration: 'underline',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    cursor: 'pointer',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    background: '#ecfeff'
                                  }}
                                  title="Click to view full attendance history for this staff member"
                                >
                                   {st.name}
                                  <span style={{ fontSize: '0.7rem', color: '#0891b2', fontWeight: 600 }}></span>
                                </div>
                              </td>
                              <td data-label="Role / Title"><strong>{st.role}</strong></td>
                              <td data-label="Department">{st.department}</td>
                              <td data-label="Work Shift"><code>{st.shift}</code></td>
                              <td data-label="Primary Responsibility">{st.workAssigned}</td>
                              <td data-label="Status">
                                <span className={`badge ${st.status === 'On Duty' ? 'badge-success' : st.status.includes('Holiday') ? 'badge-info' : 'badge-danger'}`}>
                                  {st.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              
              {analyticsModal === 'operations-works' && (() => {
                const sDate = new Date(staffAttendanceDate);
                const isSunday = sDate.getDay() === 0;
                const formattedDate = sDate.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });

                const rawWorks = data.operationsWorks || [];
                const dateSeed = (sDate.getDate() + sDate.getMonth() * 3) % 4;

                const computedWorks = rawWorks.map((w, idx) => {
                  if (isSunday) {
                    return { ...w, status: 'Holiday Schedule', progress: 100, deadline: 'Sunday Routine' };
                  }
                  const offset = (idx + dateSeed) % 3;
                  const status = offset === 0 ? 'Completed' : 'In Progress';
                  const progress = status === 'Completed' ? 100 : Math.min(90, Math.max(30, 40 + (idx * 12) % 55));
                  return { ...w, status, progress, deadline: `${formattedDate}, ${w.deadline.split(', ')[1] || '04:00 PM'}` };
                });

                const completedCount = computedWorks.filter(w => w.status === 'Completed').length;
                const activeCount = computedWorks.length - completedCount;

                return (
                  <div>
                    
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 18px',
                        background: '#fdf2f8',
                        border: '1.5px solid #fbcfe8',
                        borderRadius: '10px',
                        marginBottom: '18px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#9d174d' }}>
                           Check Operations & Works by Date:
                        </span>
                        <input
                          type="date"
                          value={staffAttendanceDate}
                          onChange={(e) => setStaffAttendanceDate(e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          style={{
                            padding: '6px 12px',
                            border: '1.5px solid #db2777',
                            borderRadius: '8px',
                            fontWeight: 700,
                            color: '#9d174d',
                            background: '#ffffff',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setStaffAttendanceDate(new Date().toISOString().split('T')[0])}
                          style={{ fontSize: '0.78rem', padding: '4px 10px', borderColor: '#db2777', color: '#9d174d' }}
                        >
                          Today
                        </button>
                      </div>
                      <span className="badge" style={{ background: '#fce7f3', color: '#be185d', fontSize: '0.8rem', fontWeight: 700 }}>
                        {formattedDate} {isSunday ? '• Essential Maintenance Only' : ''}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                        marginBottom: '20px',
                      }}
                    >
                      <div style={{ background: '#fdf2f8', padding: '14px', borderRadius: '10px', border: '1px solid #fbcfe8' }}>
                        <span style={{ fontSize: '0.75rem', color: '#9d174d', fontWeight: 700, textTransform: 'uppercase' }}>Total Works Assigned</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#be185d' }}>
                          {computedWorks.length} Operational Works
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#db2777' }}>Campus Operations Roster</span>
                      </div>

                      <div style={{ background: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                        <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Completed Works</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>
                          {completedCount} Completed
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#059669' }}>Inspected & Verified ✓</span>
                      </div>

                      <div style={{ background: '#fffbeb', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                        <span style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>In Progress / Pending</span>
                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309' }}>
                          {activeCount} Active
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#d97706' }}>On Track for Selected Date</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 10px 0' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>
                        Institutional Operations, Safety & Administrative Tasks &bull; <span style={{ color: '#be185d', fontWeight: 800 }}>Click any task</span> to view staff duty:
                      </h4>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}> Click task title or staff name for live duty details</span>
                    </div>

                    <div className="table-responsive">
                      <table className="sa-schools-table">
                        <thead>
                          <tr>
                            <th>Task / Work Title (Click for Details)</th>
                            <th>Department</th>
                            <th>Assigned Staff / Team</th>
                            <th>Priority</th>
                            <th>Scheduled Target</th>
                            <th>Progress</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {computedWorks.map((w, idx) => (
                            <tr
                              key={idx}
                              onClick={() => {
                                setSelectedStaffHistory({
                                  name: w.assignedTo,
                                  type: 'Operations Work Duty',
                                  role: w.title,
                                  department: w.department,
                                  phone: '+91 98401 55600',
                                  baseDate: staffAttendanceDate,
                                  currentStatus: w.status,
                                  currentPunch: '08:00 AM',
                                  extraWork: w
                                });
                              }}
                              style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                              title={`Click to inspect task: ${w.title}`}
                            >
                              <td data-label="Work Title">
                                <span style={{ fontWeight: 800, color: '#be185d', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                   {w.title}
                                  <span style={{ fontSize: '0.7rem' }}></span>
                                </span>
                              </td>
                              <td data-label="Department">{w.department}</td>
                              <td data-label="Assigned To">
                                <span style={{ color: '#1e3a8a', fontWeight: 700 }}>
                                   {w.assignedTo}
                                </span>
                              </td>
                              <td data-label="Priority">
                                <span className={`badge ${w.priority === 'Urgent' ? 'badge-danger' : w.priority === 'High' ? 'badge-warning' : 'badge-info'}`}>
                                  {w.priority}
                                </span>
                              </td>
                              <td data-label="Target"><code>{w.deadline}</code></td>
                              <td data-label="Progress">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                                    <div
                                      style={{
                                        width: `${w.progress}%`,
                                        height: '100%',
                                        background: w.progress === 100 ? '#16a34a' : '#ec4899',
                                        borderRadius: '4px'
                                      }}
                                    ></div>
                                  </div>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>{w.progress}%</span>
                                </div>
                              </td>
                              <td data-label="Status">
                                <span className={`badge ${w.status === 'Completed' ? 'badge-success' : w.status === 'In Progress' ? 'badge-primary' : 'badge-amber'}`}>
                                  {w.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>

            
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 24px',
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                ZenSchool Principal Analytics Suite &bull; Real-time Campus Synchronized
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setAnalyticsModal(null)}
              >
                Close Drilldown
              </button>
            </div>
          </div>
        </div>
      )}

      
      
      
      {selectedStaffHistory && (() => {
        const staff = selectedStaffHistory;
        const curDateObj = new Date(staff.baseDate || staffAttendanceDate);
        const curDayName = curDateObj.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const allLeaves = (staffLeaves && staffLeaves.length > 0) ? staffLeaves : (getPortalData()?.staffLeaves || []);

        const past7Days = Array.from({ length: 7 }).map((_, i) => {
          const d = new Date(curDateObj);
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          return getStaffDailyAttendance(staff.name, dateStr, allLeaves, staff.currentStatus || staff.status);
        });

        const totalPresent7 = past7Days.filter((d) => !d.isSun && !d.isLeave).length;
        const totalLeave7 = past7Days.filter((d) => d.isLeave).length;

        const targetDateStr = staff.baseDate || staffAttendanceDate;
        const targetLog = getStaffDailyAttendance(staff.name, targetDateStr, allLeaves, staff.currentStatus || staff.status);

        return (
          <div
            className="modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.7)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              padding: '16px',
            }}
            onClick={() => setSelectedStaffHistory(null)}
          >
            <div
              className="modal-content"
              style={{
                maxWidth: '750px',
                width: '100%',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                background: '#ffffff'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              
              <div
                style={{
                  background:
                    staff.type === 'Teaching Staff'
                      ? 'linear-gradient(135deg, #b45309 0%, #f59e0b 100%)'
                      : staff.type === 'Non-Teaching Staff'
                      ? 'linear-gradient(135deg, #0e7490 0%, #06b6d4 100%)'
                      : 'linear-gradient(135deg, #be185d 0%, #ec4899 100%)',
                  color: '#ffffff',
                  padding: '20px 24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.4rem' }}>
                      {staff.type === 'Teaching Staff' ? '' : staff.type === 'Non-Teaching Staff' ? '' : ''}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                      {staff.name} &mdash; Attendance & Duty Log
                    </h3>
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', opacity: 0.9 }}>
                    {staff.role} &bull; {staff.department} &bull; {staff.phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStaffHistory(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.25)',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>

              
              <div style={{ padding: '24px', maxHeight: '70vh', overflowY: 'auto' }}>
                
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '16px',
                    marginBottom: '20px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>
                      Check Specific Date Status:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="date"
                        value={staffAttendanceDate}
                        onChange={(e) => {
                          setStaffAttendanceDate(e.target.value);
                          setSelectedStaffHistory({ ...staff, baseDate: e.target.value });
                        }}
                        max={new Date().toISOString().split('T')[0]}
                        style={{
                          padding: '6px 12px',
                          border: '1.5px solid #3b82f6',
                          borderRadius: '8px',
                          fontWeight: 700,
                          color: '#1e3a8a',
                          background: '#ffffff',
                          fontSize: '0.92rem',
                          cursor: 'pointer'
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          const today = new Date().toISOString().split('T')[0];
                          setStaffAttendanceDate(today);
                          setSelectedStaffHistory({ ...staff, baseDate: today });
                        }}
                      >
                        Today
                      </button>
                    </div>
                  </div>

                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Status on Selected Date:</span>
                      <strong style={{ fontSize: '1rem', color: '#0f172a' }}>{curDayName}</strong>
                      <div style={{ marginTop: '4px' }}>
                        {(() => {
                          const isPresentDuty = targetLog && targetLog.status.includes('Present');
                          const isHoliday = targetLog && targetLog.status.includes('Holiday');
                          const displayStatus = targetLog ? targetLog.status : (staff.currentStatus || 'Present on Duty');
                          const displayPunch = targetLog ? targetLog.inTime : (staff.currentPunch || '08:15 AM');

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                              <span
                                className={`badge ${isPresentDuty ? 'badge-success' : isHoliday ? 'badge-info' : 'badge-danger'}`}
                                style={{ fontSize: '0.86rem', padding: '5px 12px', fontWeight: 700 }}
                              >
                                ● {displayStatus} {displayPunch && displayPunch !== '—' ? `(Punch: ${displayPunch})` : ''}
                              </span>
                              {!isHoliday && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{
                                    fontSize: '0.74rem',
                                    padding: '3px 10px',
                                    fontWeight: 700,
                                    borderColor: targetLog.isLeave ? '#86efac' : '#fca5a5',
                                    color: targetLog.isLeave ? '#16a34a' : '#dc2626',
                                    background: targetLog.isLeave ? '#f0fdf4' : '#fef2f2',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => {
                                    const updatedLeaves = toggleStaffLeaveOnDate(staff.name, targetDateStr, !targetLog.isLeave);
                                    if (updatedLeaves) {
                                      setStaffLeaves([...updatedLeaves]);
                                      const p = getPortalData() || {};
                                      p.staffLeaves = updatedLeaves;
                                      savePortalData(p);
                                      setData({ ...p });
                                      setFeedback({
                                        title: targetLog.isLeave ? 'Leave Revoked / Marked Present' : 'Leave Logged & Counted',
                                        body: `${staff.name} is now marked ${targetLog.isLeave ? 'Present on Duty' : 'On Leave'} for ${targetDateStr}. Attendance & Duty Log has been updated live.`
                                      });
                                    }
                                  }}
                                >
                                  {targetLog.isLeave ? '✓ Revoke Leave & Mark Present' : '📅 Log Leave for this Date'}
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                </div>

                
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ background: '#ecfdf5', padding: '12px 16px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                    <span style={{ fontSize: '0.74rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Present (Past 7 Days)</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#065f46' }}>{totalPresent7} Days</div>
                    <span style={{ fontSize: '0.7rem', color: '#059669' }}>95%+ Attendance Track</span>
                  </div>

                  <div style={{ background: '#fee2e2', padding: '12px 16px', borderRadius: '10px', border: '1px solid #fca5a5' }}>
                    <span style={{ fontSize: '0.74rem', color: '#991b1b', fontWeight: 700, textTransform: 'uppercase' }}>Leaves (Past 7 Days)</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#dc2626' }}>{totalLeave7} Days</div>
                    <span style={{ fontSize: '0.7rem', color: '#b91c1c' }}>Authorized Leave Log</span>
                  </div>

                  <div style={{ background: '#eff6ff', padding: '12px 16px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                    <span style={{ fontSize: '0.74rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Duty Compliance</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e3a8a' }}>100%</div>
                    <span style={{ fontSize: '0.7rem', color: '#2563eb' }}>Roster Verified</span>
                  </div>
                </div>

                
                <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#1e293b' }}>
                  Daily Clock-In & Presence Audit (Relative to Selected Date):
                </h4>

                <div className="table-responsive">
                  <table className="sa-schools-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Day</th>
                        <th>Morning Clock-In</th>
                        <th>Evening Clock-Out</th>
                        <th>Attendance Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {past7Days.map((d, idx) => (
                        <tr
                          key={idx}
                          style={{
                            background: d.dateStr === staffAttendanceDate ? '#eff6ff' : 'transparent',
                            fontWeight: d.dateStr === staffAttendanceDate ? 700 : 'normal',
                          }}
                        >
                          <td data-label="Date">
                            <code>{d.dateStr}</code>
                            {d.dateStr === staffAttendanceDate && (
                              <span className="badge badge-primary" style={{ marginLeft: '6px', fontSize: '0.68rem' }}>Selected</span>
                            )}
                          </td>
                          <td data-label="Day">{d.dayName}</td>
                          <td data-label="Clock-In"><code>{d.inTime}</code></td>
                          <td data-label="Clock-Out"><code>{d.outTime}</code></td>
                          <td data-label="Status">
                            <span className={`badge ${d.status.includes('Present') ? 'badge-success' : d.status.includes('Holiday') ? 'badge-info' : 'badge-danger'}`}>
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {staff.extraWork && (
                  <div style={{ marginTop: '16px', padding: '14px', background: '#fdf2f8', borderRadius: '10px', border: '1px solid #fbcfe8' }}>
                    <strong style={{ fontSize: '0.85rem', color: '#be185d' }}> Attached Operation Work Profile:</strong>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#475569' }}>
                      <strong>Work:</strong> {staff.extraWork.title} &bull; <strong>Department:</strong> {staff.extraWork.department} &bull; <strong>Priority:</strong> {staff.extraWork.priority} &bull; <strong>Deadline:</strong> {staff.extraWork.deadline} &bull; <strong>Progress:</strong> {staff.extraWork.progress}%
                    </p>
                  </div>
                )}
              </div>

              
              <div
                style={{
                  padding: '14px 24px',
                  background: '#f8fafc',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Principal Verification Audit &bull; Bio-metric Live Parity
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedStaffHistory(null)}
                >
                  Done / Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      
      
      
      {attendanceClassModal && (() => {
        const isClassMatch = (c1, c2) => {
          if (!c1 || !c2) return false;
          const norm1 = String(c1).toLowerCase().replace(/[^a-z0-9]/g, '');
          const norm2 = String(c2).toLowerCase().replace(/[^a-z0-9]/g, '');
          return norm1 === norm2 || norm1.includes(norm2) || norm2.includes(norm1);
        };

        const existingClassStudents = (data.students || []).filter(
          (s) => isClassMatch(s.class, attendanceClassModal.cls)
        );

        const studentsList = existingClassStudents.length > 0
          ? existingClassStudents.map((st, i) => {
              const rec = attendanceClassModal.log?.records
                ? attendanceClassModal.log.records[st.roll]
                : null;
              const isAbsent = rec === 'absent';
              const status = attendanceClassModal.isLogged
                ? (isAbsent ? 'Absent' : 'Present')
                : 'Pending Entry';
              const punchTime = isAbsent ? '—' : attendanceClassModal.isLogged ? `08:${String(15 + (i % 25)).padStart(2, '0')} AM` : '—';
              const parentContact = st.parentContact || st.parentPhone || `+91 98401 ${String(23450 + (i % 90)).padStart(5, '0')}`;
              return {
                roll: st.roll || `S${i + 1}`,
                name: st.name,
                status,
                punchTime,
                parentContact,
                parentName: st.parentName || 'Parent / Guardian',
              };
            })
          : Array.from({ length: attendanceClassModal.total || 30 }).map((_, i) => {
              const roll = `S${(attendanceClassModal.cls || '10').replace(/[^0-9]/g, '') || '10'}${String(i + 1).padStart(2, '0')}`;
              const rec = attendanceClassModal.log?.records ? attendanceClassModal.log.records[roll] : null;
              const isAbsent = rec ? rec === 'absent' : (i >= (attendanceClassModal.present || 28));
              const status = attendanceClassModal.isLogged ? (isAbsent ? 'Absent' : 'Present') : 'Pending Entry';
              const punchTime = isAbsent ? '—' : '08:25 AM';
              const parentContact = `+91 98401 ${String(23450 + (i % 90)).padStart(5, '0')}`;
              return { roll, name: `Student ${roll}`, status, punchTime, parentContact, parentName: 'Parent / Guardian' };
            });

        return (
          <div className="modal-backdrop" onClick={() => setAttendanceClassModal(null)}>
            <div
              className="modal-content"
              style={{ maxWidth: '850px', width: '92%', borderRadius: '14px', overflow: 'hidden' }}
              onClick={(e) => e.stopPropagation()}
            >
              
              <div
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                  color: '#ffffff',
                  padding: '20px 24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.4rem' }}></span>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                      {attendanceClassModal.cls} &bull; Daily Attendance Register
                    </h3>
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                    Class Teacher: <strong>{attendanceClassModal.teacher}</strong> &bull; {attendanceClassModal.room} &bull; Date: <strong>{attendanceClassModal.date}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttendanceClassModal(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  ✕
                </button>
              </div>

              
              <div style={{ padding: '24px', maxHeight: '72vh', overflowY: 'auto' }}>
                
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ background: '#eff6ff', padding: '12px 16px', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                    <span style={{ fontSize: '0.74rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Total Enrolled</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e3a8a' }}>{attendanceClassModal.total}</div>
                  </div>

                  <div style={{ background: '#ecfdf5', padding: '12px 16px', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                    <span style={{ fontSize: '0.74rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Present Today</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#065f46' }}>{attendanceClassModal.present}</div>
                  </div>

                  <div style={{ background: '#fee2e2', padding: '12px 16px', borderRadius: '10px', border: '1px solid #fca5a5' }}>
                    <span style={{ fontSize: '0.74rem', color: '#991b1b', fontWeight: 700, textTransform: 'uppercase' }}>Absent Today</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#dc2626' }}>{attendanceClassModal.absent}</div>
                  </div>

                  <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700, textTransform: 'uppercase' }}>Attendance Rate</span>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>{attendanceClassModal.pct}</div>
                  </div>
                </div>

                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>
                    Student Roll Call & Daily In-Time Status:
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Morning Biometric / QR Attendance Sync
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="sa-schools-table">
                    <thead>
                      <tr>
                        <th>Roll No</th>
                        <th>Student Full Name</th>
                        <th>Class & Section</th>
                        <th>Parent Contact</th>
                        <th style={{ textAlign: 'center' }}>Attendance Status</th>
                        <th style={{ textAlign: 'center' }}>Parent Notification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentsList.map((st) => (
                        <tr key={st.roll}>
                          <td data-label="Roll No"><code>{st.roll}</code></td>
                          <td data-label="Student Name"><strong>{st.name}</strong></td>
                          <td data-label="Class">
                            <span className="badge badge-info" style={{ fontWeight: 700 }}>
                              {attendanceClassModal.cls}
                            </span>
                          </td>
                          <td data-label="Parent Contact" style={{ fontSize: '0.85rem', color: '#475569' }}>{st.parentContact}</td>
                          <td data-label="Status" style={{ textAlign: 'center' }}>
                            <span className={`badge ${st.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                              {st.status}
                            </span>
                          </td>
                          <td data-label="Notification" style={{ textAlign: 'center' }}>
                            {st.status === 'Absent' ? (
                              <span style={{ fontSize: '0.78rem', color: '#dc2626', fontWeight: 600 }}>
                                 SMS Alert Sent
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: '#16a34a', fontWeight: 600 }}>
                                ✓ Verified Present
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 24px',
                  background: '#f8fafc',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => window.print()}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                   Print Class Roll Call
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setAttendanceClassModal(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      
      
      
      {staffTimetableModal && (() => {
        const staff = staffTimetableModal;
        const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const allPeriods = [
          { period: 1, time: '09:00 - 10:00' },
          { period: 2, time: '10:15 - 11:15' },
          { period: 3, time: '11:30 - 12:30' },
          { period: 4, time: '01:30 - 02:30' },
          { period: 5, time: '02:45 - 03:45' },
        ];

        
        const assignedSlots = (data.classTimetables || []).filter(
          (s) => s.teacherName === staff.name
        );

        
        const getSlot = (day, periodNum) => {
          const directMatch = assignedSlots.find(
            (s) => s.day === day && parseInt(s.period) === periodNum
          );
          if (directMatch) return directMatch;

          
          
          
          const teacherHash = (staff.name.charCodeAt(0) + day.charCodeAt(0) + periodNum) % 6;
          if (teacherHash === 0 || teacherHash === 3) {
            return null; 
          }
          const gradeFallback = staff.cls && staff.cls.includes('Grade') ? staff.cls : 'Grade 10-B';
          return {
            className: gradeFallback,
            subject: staff.dept || 'Core Subject',
            room: 'Room ' + (100 + (periodNum * 2))
          };
        };

        
        let totalAssignedPeriods = 0;
        allDays.forEach((day) => {
          allPeriods.forEach((p) => {
            if (getSlot(day, p.period)) totalAssignedPeriods++;
          });
        });

        return (
          <div className="modal-backdrop" onClick={() => setStaffTimetableModal(null)} style={{ zIndex: 9999 }}>
            <div
              className="modal-content"
              style={{ maxWidth: '920px', width: '94%', borderRadius: '14px', overflow: 'hidden' }}
              onClick={(e) => e.stopPropagation()}
            >
              
              <div
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                  color: '#ffffff',
                  padding: '20px 24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.6rem' }}></span>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>
                        {staff.name} &bull; Weekly Teaching Timetable
                      </h3>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', opacity: 0.9 }}>
                        Department: <strong>{staff.dept}</strong> &bull; Primary Class: <strong>{staff.cls || 'All Grades'}</strong> &bull; Status: <span className="badge badge-success" style={{ marginLeft: '4px' }}>{staff.status || 'Active'}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStaffTimetableModal(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  title="Close modal"
                >
                  &times;
                </button>
              </div>

              
              <div style={{ padding: '20px 24px', maxHeight: '72vh', overflowY: 'auto' }}>
                
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div
                    style={{
                      background: '#eff6ff',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontSize: '1.5rem' }}></span>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>
                        Weekly Teaching Hours
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e3a8a' }}>
                        {totalAssignedPeriods} Periods / Week
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#f0fdf4',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      border: '1px solid #bbf7d0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontSize: '1.5rem' }}></span>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>
                        Preparation & Free Slots
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#15803d' }}>
                        {25 - totalAssignedPeriods} Free Slots
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#fef3c7',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      border: '1px solid #fde68a',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontSize: '1.5rem' }}></span>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>
                        Department / Lab Assigned
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#b45309' }}>
                        {staff.dept} Department
                      </div>
                    </div>
                  </div>
                </div>

                
                <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <table className="timetable-grid timetable-table" style={{ width: '100%', minWidth: '780px', borderCollapse: 'collapse', textAlign: 'center' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                        <th style={{ padding: '12px 10px', minWidth: '130px', textAlign: 'left', color: '#1e3a8a' }}>
                          Period / Time
                        </th>
                        {allDays.map((d) => (
                          <th key={d} style={{ padding: '12px 10px', minWidth: '130px', color: '#1e3a8a' }}>
                            {d}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {allPeriods.map((p) => (
                        <tr key={p.period} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td
                            style={{
                              padding: '12px 10px',
                              textAlign: 'left',
                              background: '#f8fafc',
                              borderRight: '1px solid #e2e8f0'
                            }}
                          >
                            <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.88rem' }}>
                              Period {p.period}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {p.time}
                            </div>
                          </td>

                          {allDays.map((day) => {
                            const slot = getSlot(day, p.period);
                            return (
                              <td key={day} style={{ padding: '8px', verticalAlign: 'top' }}>
                                {slot ? (
                                  <div
                                    onClick={() => handleOpenPrincipalAssignSlot(slot.className, day, p.period, staff.name)}
                                    style={{
                                      background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                      borderLeft: '4px solid #2563eb',
                                      padding: '8px 10px',
                                      borderRadius: '6px',
                                      textAlign: 'left',
                                      boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                      cursor: 'pointer'
                                    }}
                                    title="Click to reassign period slot"
                                  >
                                    <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.82rem' }}>
                                      {slot.subject}
                                    </div>
                                    <div style={{ fontSize: '0.74rem', color: '#2563eb', fontWeight: 600, marginTop: '2px' }}>
                                      {slot.className}
                                    </div>
                                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                                      ✏️ Edit
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => handleOpenPrincipalAssignSlot(staff.cls || 'Grade 10-A', day, p.period, staff.name)}
                                    style={{
                                      background: '#f8fafc',
                                      border: '1px dashed #cbd5e1',
                                      padding: '8px 10px',
                                      borderRadius: '6px',
                                      textAlign: 'center',
                                      color: '#94a3b8',
                                      fontSize: '0.75rem',
                                      fontStyle: 'italic',
                                      cursor: 'pointer'
                                    }}
                                    title="Click to assign period slot"
                                  >
                                    + Assign Period
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 24px',
                  background: '#f8fafc',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => window.print()}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                   Print Faculty Timetable
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setStaffTimetableModal(null)}
                >
                  Close Timetable
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Teacher Dashboard: Add Student & Fee Allocation Modal */}
      {isTeacherAddStudentOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsTeacherAddStudentOpen(false)}
          style={{
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)'
          }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '740px',
              width: '95%',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '16px',
              overflow: 'hidden',
              padding: 0,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              background: '#ffffff'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
                color: '#ffffff',
                padding: '20px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.01em', color: '#ffffff' }}>
                  Enroll New Student & Fee Allocation
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', opacity: 0.9, color: '#e0e7ff' }}>
                  Assign to school class roster, generate student credentials, and allocate academic fees in real-time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTeacherAddStudentOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '1.2rem',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveTeacherStudent} style={{ overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Section 1: Student Information */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.92rem', fontWeight: 800, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>👤</span> Student Academic Details
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Full Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Aishwarya Kumar"
                      value={teacherStudentForm.name}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, name: e.target.value })}
                      required
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Roll Number <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. S109"
                      value={teacherStudentForm.roll}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, roll: e.target.value.toUpperCase() })}
                      required
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 700 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Assign Class <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      className="form-control"
                      value={teacherStudentForm.assignedClass}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, assignedClass: e.target.value })}
                      required
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a', background: '#f8fafc' }}
                    >
                      {schoolClasses.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls} {cls === currentTeacherClass ? '(Current Class)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Gender
                    </label>
                    <select
                      className="form-control"
                      value={teacherStudentForm.gender}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, gender: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={teacherStudentForm.dob}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, dob: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Blood Group
                    </label>
                    <select
                      className="form-control"
                      value={teacherStudentForm.bloodGroup}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, bloodGroup: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    >
                      <option value="B+">B+</option>
                      <option value="A+">A+</option>
                      <option value="O+">O+</option>
                      <option value="AB+">AB+</option>
                      <option value="B-">B-</option>
                      <option value="A-">A-</option>
                      <option value="O-">O-</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Parent / Guardian Contact */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.92rem', fontWeight: 800, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>👨‍👩‍👧</span> Parent / Guardian Information
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Parent / Guardian Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Ramesh Kumar"
                      value={teacherStudentForm.parentName}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, parentName: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Parent Phone Number
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="+91 98401 23456"
                      value={teacherStudentForm.parentPhone}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, parentPhone: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Parent Email (Login ID)
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="parent@example.com"
                      value={teacherStudentForm.parentEmail}
                      onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, parentEmail: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Fee Allocation & Defined Structure */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.92rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>💰</span> Fee Allocation & Billing Record
                </h4>
                <div style={{ background: '#f0fdf4', padding: '16px', borderRadius: '12px', border: '1px solid #bbf7d0', marginBottom: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#166534', marginBottom: '4px' }}>
                        Total Allocated Fee (₹) <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="28000"
                        value={teacherStudentForm.totalFees}
                        onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, totalFees: e.target.value })}
                        required
                        min="0"
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #86efac', fontSize: '1rem', fontWeight: 800, color: '#14532d' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#166534', marginBottom: '4px' }}>
                        Initial Paid Amount (₹)
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="0"
                        value={teacherStudentForm.paidAmount}
                        onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, paidAmount: e.target.value })}
                        min="0"
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #86efac', fontSize: '1rem', fontWeight: 800, color: '#15803d' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#166534', marginBottom: '4px' }}>
                        Payment Due Date
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={teacherStudentForm.dueDate}
                        onChange={(e) => setTeacherStudentForm({ ...teacherStudentForm, dueDate: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #86efac', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>

                  {/* Real-time Calculation Preview */}
                  {(() => {
                    const totalVal = parseInt(String(teacherStudentForm.totalFees || '0').replace(/[^0-9]/g, ''), 10) || 0;
                    const paidVal = parseInt(String(teacherStudentForm.paidAmount || '0').replace(/[^0-9]/g, ''), 10) || 0;
                    const dueVal = Math.max(0, totalVal - paidVal);
                    const statusStr = dueVal === 0 ? 'PAID' : (paidVal > 0 ? 'PARTIAL' : 'OVERDUE');
                    return (
                      <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px dashed #86efac', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ fontSize: '0.82rem', color: '#166534' }}>
                          <strong>Fee Breakdown:</strong> Tuition (70%), Exams (15%), Lab (10%), Activity (5%)
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '0.85rem', color: '#166534' }}>
                            Pending Due: <strong style={{ color: dueVal > 0 ? '#b91c1c' : '#15803d' }}>₹{dueVal.toLocaleString('en-IN')}</strong>
                          </span>
                          <span className={`badge ${statusStr === 'PAID' ? 'badge-success' : statusStr === 'PARTIAL' ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: '0.8rem', padding: '4px 10px' }}>
                            {statusStr}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setIsTeacherAddStudentOpen(false)}
                  style={{ padding: '8px 18px', borderRadius: '8px', fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  style={{ padding: '8px 22px', borderRadius: '8px', fontWeight: 700, background: '#1e3a8a', borderColor: '#1e3a8a' }}
                >
                  Enroll Student & Allocate Fees ✓
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <InteractiveServicePlayerModal
        isOpen={!!activePlayService}
        service={activePlayService}
        onClose={() => setActivePlayService(null)}
      />
    </div>
  );
}
