import React, { useEffect, useState, lazy, Suspense } from 'react';

const StudentApp = lazy(() => import('./components/Student/StudentApp'));
const FacultyView = lazy(() => import('./components/Faculty/FacultyView'));
const UnlockPortal = lazy(() => import('./components/Student/UnlockPortal'));

const getRoute = () => {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/unlock') || hash.includes('unlock')) return 'unlock';
  if (path.startsWith('/faculty') || hash.includes('faculty')) return 'faculty';
  return 'student';
};

/** Routing: /faculty -> Faculty Command Center; /unlock -> Workstation Recovery; other -> Student kiosk. */
export default function App() {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const handleNavigation = () => setRoute(getRoute());
    window.addEventListener('popstate', handleNavigation);
    window.addEventListener('hashchange', handleNavigation);
    return () => {
      window.removeEventListener('popstate', handleNavigation);
      window.removeEventListener('hashchange', handleNavigation);
    };
  }, []);

  return (
    <Suspense fallback={<div className="stu-center"><div className="spinner" /></div>}>
      {route === 'unlock' ? (
        <UnlockPortal />
      ) : route === 'faculty' ? (
        <FacultyView />
      ) : (
        <StudentApp />
      )}
    </Suspense>
  );
}
