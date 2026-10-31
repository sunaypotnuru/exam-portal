import React, { useEffect, useState, lazy, Suspense } from 'react';

const StudentApp = lazy(() => import('./components/Student/StudentApp'));
const FacultyView = lazy(() => import('./components/Faculty/FacultyView'));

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

  return (
    <Suspense fallback={<div className="stu-center" style={{ background: '#0b1120' }}><div className="spinner" /></div>}>
      {isFaculty ? <FacultyView /> : <StudentApp />}
    </Suspense>
  );
}
