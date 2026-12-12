import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getPortalData, isSchoolActive, isUserActive } from '../services/portalData';
import SuperAdminView from './portal/SuperAdminView';
import SchoolAdminView from './portal/SchoolAdminView';
import AcademicRolesView from './portal/AcademicRolesView';
import SchoolFinanceModule from './portal/SchoolFinanceModule';
import ChatBox from './portal/ChatBox';


const saIcons = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect>
    </svg>
  ),
  schools: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21h18"></path><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"></path><path d="M9 7h1"></path><path d="M14 7h1"></path><path d="M9 11h1"></path><path d="M14 11h1"></path><path d="M9 15h1"></path><path d="M14 15h1"></path><path d="M10 21v-4h4v4"></path>
    </svg>
  ),
  admins: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
    </svg>
  ),
  services: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line>
    </svg>
  ),
  subscriptions: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>
    </svg>
  ),
  billing: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
    </svg>
  ),

  settings: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
  ),
};

const schIcons = {
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
  principal: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>,
  teachers: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>,
  students: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>,
  parents: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"></circle><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"></path></svg>,
  classes: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>,
  subjects: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>,
  announcements: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
  reports: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>,
  messaging: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>,
};

export default function Portal() {
  const { user, logout, exitImpersonation, isImpersonating } = useAuth();
  const navigate = useNavigate();

  const currentRole = user ? user.role.toLowerCase() : 'superadmin';

  const checkDeactivation = () => {
    try {
      if (currentRole === 'superadmin' || ['principal', 'teacher', 'student', 'parent'].includes(currentRole)) return false;
      const sId = user?.schoolId;
      if (sId && sId !== 'ALL' && !isSchoolActive(sId)) {
        return true;
      }
      const uId = user?.userId || user?.id;
      const uName = user?.username;
      if (!isUserActive(uId, uName)) {
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const [isDeactivated, setIsDeactivated] = useState(() => checkDeactivation());

  useEffect(() => {
    const handleUpdate = () => {
      setIsDeactivated(checkDeactivation());
    };

    window.addEventListener('portal_data_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('portal_data_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, currentRole]);

  

const finIcons = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <polyline points="14 2 14 8 20 8"></polyline>
      <line x1="16" y1="13" x2="8" y2="13"></line>
      <line x1="16" y1="17" x2="8" y2="17"></line>
    </svg>
  ),
  billing: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4"></circle>
      <line x1="19" y1="8" x2="19" y2="14"></line>
      <line x1="22" y1="11" x2="16" y2="11"></line>
    </svg>
  ),
  salary: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2"></rect>
      <line x1="2" y1="10" x2="22" y2="10"></line>
    </svg>
  ),
  expenses: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path>
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path>
      <path d="M18 12a2 2 0 0 0 0 4h4v-4z"></path>
    </svg>
  ),
  reports: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"></line>
      <line x1="12" y1="20" x2="12" y2="4"></line>
      <line x1="6" y1="20" x2="6" y2="14"></line>
    </svg>
  ),
  history: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  ),
  messaging: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
  ),
};

  const menuConfig = {
    superadmin: [
      { id: 'sa-dashboard', label: 'Dashboard', icon: saIcons.dashboard },
      { id: 'sa-schools', label: 'Schools', icon: saIcons.schools },
      { id: 'sa-admin-management', label: 'Admin Management', icon: saIcons.admins },
      { id: 'sa-services', label: 'Services', icon: saIcons.services },
      { id: 'sa-subscriptions', label: 'Subscription', icon: saIcons.subscriptions },
      { id: 'sa-billing', label: 'Bills / Billing', icon: saIcons.billing },
      { id: 'sa-messaging', label: 'Messages', icon: schIcons.messaging },
      { id: 'sa-settings', label: 'Settings', icon: saIcons.settings },
    ],
    schooladmin: [
      { id: 'school-admin-users', label: 'DashBoard', icon: saIcons.dashboard },
      { id: 'school-services-tab', label: 'Campus Services & Activities', icon: saIcons.services },
      { id: 'manage-staff', label: 'Manage Staff', icon: schIcons.teachers },
      { id: 'manage-students', label: 'Manage Students', icon: schIcons.students },
      { id: 'manage-parents', label: 'Manage Parents', icon: schIcons.parents },
      { id: 'manage-classes', label: 'Manage Classes', icon: schIcons.classes },
      { id: 'manage-subjects', label: 'Manage Subjects', icon: schIcons.subjects },
      { id: 'financial-manage', label: 'Financial Manage', icon: saIcons.billing },
      { id: 'publish-announcements', label: 'Announcements', icon: schIcons.announcements },
      { id: 'view-reports', label: 'School Reports', icon: schIcons.reports },
      { id: 'secure-messaging', label: 'Messages', icon: schIcons.messaging },
    ],
    finance: [
      { id: 'dashboard', label: 'Finance Dashboard', icon: finIcons.dashboard },
      { id: 'student-billing', label: 'Student Billing', icon: finIcons.billing },
      { id: 'staff-salary', label: 'Staff Salary', icon: finIcons.salary },
      { id: 'school-expenses', label: 'School Expenses', icon: finIcons.expenses },
      { id: 'finance-reports', label: 'Finance Reports', icon: finIcons.reports },
      { id: 'payment-history', label: 'Payment History', icon: finIcons.history },
          ],
    financemanager: [
      { id: 'dashboard', label: 'Finance Dashboard', icon: finIcons.dashboard },
      { id: 'student-billing', label: 'Student Billing', icon: finIcons.billing },
      { id: 'staff-salary', label: 'Staff Salary', icon: finIcons.salary },
      { id: 'school-expenses', label: 'School Expenses', icon: finIcons.expenses },
      { id: 'finance-reports', label: 'Finance Reports', icon: finIcons.reports },
      { id: 'payment-history', label: 'Payment History', icon: finIcons.history },
          ],
    principal: [
      { id: 'dashboard-analytics', label: 'Dashboard Analytics', icon: saIcons.dashboard },
      { id: 'fee-collection-tracker', label: 'Fee Collection & Dues', icon: saIcons.billing },
      { id: 'attendance-reports', label: 'Attendance Reports', icon: schIcons.reports },
      { id: 'track-exams', label: 'Examination Schedule & Dates', icon: schIcons.reports },
      { id: 'academic-timetable', label: 'Faculty & Class Timetables', icon: schIcons.classes },
      { id: 'principal-services-tab', label: 'Enrichment Programs & Services', icon: saIcons.services },
      { id: 'staff-leave-approvals', label: 'Staff Leave Approvals', icon: schIcons.users },
      { id: 'school-announcements', label: 'School Announcements', icon: schIcons.announcements },
      { id: 'communication-teachers', label: 'Communication with Teachers', icon: schIcons.messaging },
    ],
    teacher: [
      { id: 'my-classes', label: 'My Classes', icon: schIcons.classes },
      { id: 'fee-collection-tracker', label: 'Fee Collection & Dues', icon: saIcons.billing },
      { id: 'teacher-services-tab', label: 'Activities & Service Labs', icon: saIcons.services },
      { id: 'student-list', label: 'Student List', icon: schIcons.students },
      { id: 'attendance-management', label: 'Attendance Management', icon: schIcons.users },
      { id: 'track-exams', label: 'Exam Schedule & Dates', icon: schIcons.reports },
      { id: 'assignments', label: 'Homework & Assignments', icon: schIcons.subjects },
      { id: 'study-materials', label: 'Study Materials', icon: schIcons.subjects },
      { id: 'announcements', label: 'Announcements', icon: schIcons.announcements },
      { id: 'leave-request', label: 'Leave Requests & Approvals', icon: schIcons.reports },
      { id: 'secure-messaging', label: 'Messages', icon: schIcons.messaging },
      { id: 'timetable', label: 'Timetable', icon: saIcons.dashboard },
    ],
    student: [
      { id: 'view-dashboard', label: 'View Dashboard', icon: saIcons.dashboard },
      { id: 'student-services-tab', label: 'My Active Services & Play', icon: saIcons.services },
      { id: 'check-attendance', label: 'Check Attendance', icon: schIcons.reports },
      { id: 'view-timetable', label: 'View Timetable', icon: saIcons.dashboard },
      { id: 'download-materials', label: 'Study Materials', icon: schIcons.subjects },
      { id: 'submit-assignments', label: 'Submit Homework & Assignments', icon: schIcons.subjects },
      { id: 'view-homework', label: 'View Homework', icon: schIcons.subjects },
      { id: 'receive-announcements', label: 'Announcements', icon: schIcons.announcements },
      { id: 'chat-teachers', label: 'Chat with Teachers', icon: schIcons.messaging },
      { id: 'track-exams', label: 'Track Upcoming Exams', icon: schIcons.reports },
      { id: 'fee-reminders', label: 'Fee Collection & Dues', icon: saIcons.billing },
    ],
    parent: [
      { id: 'child-information', label: 'Child Information', icon: schIcons.students },
      { id: 'parent-services-tab', label: 'Student Enrolled Services', icon: saIcons.services },
      { id: 'attendance-tracking', label: 'Attendance Tracking', icon: schIcons.reports },
      { id: 'homework', label: 'Homework & Assignments', icon: schIcons.subjects },
      { id: 'track-exams', label: 'Upcoming Exam Schedule', icon: schIcons.reports },
      { id: 'exam-results', label: 'Exam Results & Report Card', icon: schIcons.reports },
      { id: 'fee-reminders', label: 'Fee Collection & Dues', icon: saIcons.billing },
      { id: 'school-announcements', label: 'School Announcements', icon: schIcons.announcements },
      { id: 'messaging-teachers', label: 'Messaging with Teachers', icon: schIcons.messaging },
    ],
    staff: [
      { id: 'timetable', label: 'Staff Timetable', icon: saIcons.dashboard },
      { id: 'attendance-management', label: 'Attendance Management', icon: schIcons.users },
      { id: 'leave-request', label: 'Leave Requests & Approvals', icon: schIcons.reports },
      { id: 'announcements', label: 'Announcements', icon: schIcons.announcements },
      { id: 'secure-messaging', label: 'Messages', icon: schIcons.messaging },
    ],
    nonteaching: [
      { id: 'timetable', label: 'Staff Timetable', icon: saIcons.dashboard },
      { id: 'attendance-management', label: 'Attendance Management', icon: schIcons.users },
      { id: 'leave-request', label: 'Leave Requests & Approvals', icon: schIcons.reports },
      { id: 'announcements', label: 'Announcements', icon: schIcons.announcements },
      { id: 'secure-messaging', label: 'Messages', icon: schIcons.messaging },
    ],
  };

  const currentMenu = menuConfig[currentRole] || menuConfig.superadmin;
  const [activeTab, setActiveTab] = useState(currentMenu[0]?.id || 'sa-dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const newMenu = menuConfig[currentRole] || menuConfig.superadmin;
    setActiveTab(newMenu[0]?.id || 'sa-dashboard');
  }, [currentRole]);

  
  useEffect(() => {
    if (!user) return;

    const recordPresence = () => {
      try {
        api.sendHeartbeat();
        const rawId = user.userId || user.id || (user.name ? `USR_${user.name.replace(/\s+/g, '')}` : '');
        const uname = (user.username || '').toLowerCase();
        const name = (user.name || '').trim().toLowerCase();
        const store = JSON.parse(localStorage.getItem('ssv_presence_map') || '{}');
        const now = Date.now();
        if (rawId) store[rawId] = now;
        if (uname) store[uname] = now;
        if (name) store[name] = now;
        // Purge entries older than 12 seconds
        Object.keys(store).forEach((k) => {
          if (now - store[k] > 12000) delete store[k];
        });
        localStorage.setItem('ssv_presence_map', JSON.stringify(store));
      } catch (e) {}
    };

    recordPresence();
    const hbInterval = setInterval(recordPresence, 3500);

    const handleUnload = () => {
      try {
        api.sendOffline();
        const rawId = user.userId || user.id || (user.name ? `USR_${user.name.replace(/\s+/g, '')}` : '');
        const uname = (user.username || '').toLowerCase();
        const name = (user.name || '').trim().toLowerCase();
        const store = JSON.parse(localStorage.getItem('ssv_presence_map') || '{}');
        if (rawId) delete store[rawId];
        if (uname) delete store[uname];
        if (name) delete store[name];
        localStorage.setItem('ssv_presence_map', JSON.stringify(store));
      } catch (e) {}
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(hbInterval);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [user]);

  const getRoleDisplayName = () => {
    if (currentRole === 'superadmin') return 'Super Administrator';
    if (currentRole === 'schooladmin') return 'School Administrator';
    if (currentRole === 'finance' || currentRole === 'financemanager') return 'School Finance Manager';
    if (currentRole === 'principal') return 'Principal';
    if (currentRole === 'teacher') return 'Faculty Teacher';
    if (currentRole === 'staff' || currentRole === 'nonteaching') return 'Campus Staff';
    if (currentRole === 'student') return 'Student';
    if (currentRole === 'parent') return 'Parent / Guardian';
    return user?.role || 'User';
  };

  const getSchoolDisplayName = () => {
    if (currentRole === 'superadmin') return 'Zenith Central Trust';
    if (user && user.schoolName) return user.schoolName;
    try {
      const store = getPortalData();
      if (user && user.schoolId && store && store.schools) {
        const found = store.schools.find((s) => s.id === user.schoolId);
        if (found && found.name) return found.name;
      }
    } catch (e) {}
    return user?.schoolName || 'School Campus';
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : (currentRole === 'superadmin' ? 'S' : 'U');

  return (
    <>
      
      <header className="header" style={{ position: 'sticky', top: 0, zIndex: 100, background: '#ffffff', borderBottom: '2px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <div className="container nav-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '70px', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link to="/" className="logo" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
              <img
                src="/images/zenschool_logo.png"
                alt="ZenSkool Logo"
                className="portal-navbar-logo"
                style={{ height: '52px', maxWidth: '180px', width: 'auto', objectFit: 'contain', display: 'block' }}
              />
            </Link>
            {currentRole !== 'superadmin' && (
              <div
                className="portal-user-header-badge"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  padding: '6px 12px',
                  borderRadius: '8px'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#1e3a8a', lineHeight: 1.2 }}>
                    {user?.name ? `${user.name} • ${getRoleDisplayName()}` : getSchoolDisplayName()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                    {getSchoolDisplayName()} &bull; ID: <code>{user?.schoolId || 'CAMPUS'}</code> {user?.class ? `&bull; Section: ${user.class}` : ''}
                  </div>
                </div>
              </div>
            )}
          </div>
          <button 
            className="mobile-menu-btn" 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'none', marginLeft: 'auto', padding: '10px' }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </header>

      {/* MOBILE CAMPUS & ROLE SUB-STRIP (CLEAN & NON-OVERLAPPING) */}
      {currentRole !== 'superadmin' && (
        <div className="portal-mobile-user-strip">
          <div style={{
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            padding: '7px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '0.76rem',
          }}>
            <div style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <span style={{ fontWeight: 800, color: '#1e3a8a' }}>
                {user?.name || getSchoolDisplayName()}
              </span>
              <span style={{ color: '#b45309', fontWeight: 700, marginLeft: '6px' }}>
                • {getRoleDisplayName()}
              </span>
            </div>
            <div style={{ flexShrink: 0, fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
              ID: <code style={{ color: '#0284c7', fontWeight: 700, background: '#e0f2fe', padding: '1px 5px', borderRadius: '4px' }}>{user?.schoolId || 'CAMPUS'}</code>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE SIDEBAR BACKDROP */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(3px)',
            zIndex: 998,
          }}
          aria-hidden="true"
        />
      )}

      
      <div className="portal-section">
        <div className="container portal-layout" style={{ height: '100%' }}>
          
          <aside className={`portal-sidebar ${isMobileMenuOpen ? 'active' : ''}`}>
            <div className="sidebar-close-btn" onClick={() => setIsMobileMenuOpen(false)} style={{ position: 'absolute', top: '15px', right: '15px', cursor: 'pointer', display: 'none' }}>
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </div>
            <div className="user-badge">
              <div className="user-avatar" id="avatar-initials">
                {userInitial}
              </div>
              <div className="user-info">
                {currentRole === 'superadmin' ? (
                  <>
                    <h3 id="user-display-name" style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                      Super Administrator
                    </h3>
                  </>
                ) : (
                  <>
                    <h3 id="user-display-name" style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#1e3a8a', lineHeight: 1.3 }}>
                      {user?.name || getSchoolDisplayName()}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-secondary, #b45309)', fontWeight: 700, marginTop: '2px' }}>
                      {getRoleDisplayName()} {user?.class ? `• ${user.class}` : ''}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600, marginTop: '1px' }}>
                      {getSchoolDisplayName()} &bull; {user?.schoolId || 'CAMPUS'}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="sidebar-menu" id="portal-menu">
              {isDeactivated && currentRole !== 'superadmin' ? (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '14px',
                  color: '#991b1b',
                  fontSize: '0.82rem',
                  lineHeight: '1.5',
                  margin: '10px 0'
                }}>
                  <strong style={{ display: 'block', marginBottom: '4px' }}>🔒 Navigation Locked</strong>
                  School operations are suspended by Super Admin. All modules are disabled.
                </div>
              ) : (
                currentMenu.map((item) => (
                  <button
                    key={item.id}
                    className={`menu-item ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
                  >
                    <span className="menu-icon">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))
              )}
            </div>

            <button
              className="btn logout-btn"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              style={{ width: '100%', borderRadius: '50px', fontWeight: 600 }}
            >
              Sign Out
            </button>
          </aside>

          
          <main className="portal-main">
            {currentRole === 'superadmin' && <SuperAdminView activeTab={activeTab} setActiveTab={setActiveTab} />}
            {currentRole !== 'superadmin' && isDeactivated ? (
              <div style={{
                background: '#ffffff',
                border: '1px solid #fecaca',
                borderRadius: '16px',
                padding: '48px 32px',
                maxWidth: '720px',
                margin: '40px auto',
                textAlign: 'center',
                boxShadow: '0 10px 25px -5px rgba(220, 38, 38, 0.1), 0 8px 10px -6px rgba(220, 38, 38, 0.1)'
              }}>
                <div style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '50%',
                  background: '#fef2f2',
                  color: '#dc2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                  border: '2px solid #fca5a5'
                }}>
                  <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    <line x1="12" y1="15" x2="12" y2="18"></line>
                  </svg>
                </div>
                <div style={{
                  display: 'inline-block',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  border: '1px solid #f87171',
                  padding: '5px 16px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  marginBottom: '14px'
                }}>
                  Institutional Access Revoked
                </div>
                <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a', margin: '0 0 12px', letterSpacing: '-0.3px' }}>
                  {!isUserActive(user?.userId || user?.id, user?.username)
                    ? 'Administrator Account Deactivated'
                    : `${getSchoolDisplayName()} is Deactivated`}
                </h2>
                <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: '1.6', maxWidth: '580px', margin: '0 auto 24px' }}>
                  {!isUserActive(user?.userId || user?.id, user?.username)
                    ? 'Your administrator credentials have been deactivated by the Central Super Administrator. All management operations and portal privileges for this account are currently suspended.'
                    : 'This school campus has been deactivated by the Central Super Administrator (Zenith Central Trust). All teacher classroom portals, biometric attendance registers, fee collections, homework assignments, and student access for this entire institution have been temporarily disabled.'}
                </p>

                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'left',
                  maxWidth: '540px',
                  margin: '0 auto 28px',
                  fontSize: '0.88rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Campus Identifier:</span>
                    <strong style={{ color: '#0f172a' }}>{user?.schoolId || 'CAMPUS'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Account Status:</span>
                    <strong style={{ color: '#dc2626' }}>DEACTIVATED / INACTIVE</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Your User Role:</span>
                    <strong style={{ color: '#1e3a8a' }}>{getRoleDisplayName()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Data Sovereignty:</span>
                    <span style={{ color: '#059669', fontWeight: 700 }}>Records Securely Preserved</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    style={{
                      background: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      padding: '12px 28px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      cursor: 'pointer'
                    }}
                  >
                    Sign Out
                  </button>
                  <a
                    href="mailto:support@zenschool.com?subject=Reactivate%20Campus%20Access%20Request"
                    style={{
                      background: '#f1f5f9',
                      color: '#334155',
                      border: '1px solid #cbd5e1',
                      padding: '12px 24px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    Contact Central Admin
                  </a>
                </div>
              </div>
            ) : (
              <>
                {currentRole === 'schooladmin' && <SchoolAdminView activeTab={activeTab} setActiveTab={setActiveTab} user={user} />}
                {(currentRole === 'finance' || currentRole === 'financemanager') && (
                  <SchoolFinanceModule
                    user={user}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                  />
                )}
                {['principal', 'teacher', 'staff', 'nonteaching', 'student', 'parent'].includes(currentRole) && (
                  <AcademicRolesView role={currentRole} user={user} activeTab={activeTab} setActiveTab={setActiveTab} />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
