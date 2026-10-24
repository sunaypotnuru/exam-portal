import React, { useEffect, useState } from 'react';
import StudentApp from './components/Student/StudentApp';
import FacultyView from './components/Faculty/FacultyView';

const checkIsFaculty = () => {
  const path = window.location.pathname.toLowerCase();
  return path.startsWith('/faculty') || window.location.hash.toLowerCase().includes('faculty');
};

/** Routing: anything under /faculty is the Faculty Command Center; everything else is the student kiosk. */
export default function App() {
  const [isFaculty, setIsFaculty] = useState(checkIsFaculty);

  useEffect(() => {
    const handleNavigation = () => setIsFaculty(checkIsFaculty());
    window.addEventListener('popstate', handleNavigation);
    window.addEventListener('hashchange', handleNavigation);
    return () => {
      window.removeEventListener('popstate', handleNavigation);
      window.removeEventListener('hashchange', handleNavigation);
    };
  }, []);

  return isFaculty ? <FacultyView /> : <StudentApp />;
}
