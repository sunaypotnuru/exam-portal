import React from 'react';
import StudentApp from './components/Student/StudentApp';
import FacultyView from './components/Faculty/FacultyView';

/** Routing: anything under /faculty is the Faculty Command Center; everything else is the student kiosk. */
export default function App() {
  const path = window.location.pathname.toLowerCase();
  const isFaculty = path.startsWith('/faculty') || window.location.hash.toLowerCase().includes('faculty');
  return isFaculty ? <FacultyView /> : <StudentApp />;
}
