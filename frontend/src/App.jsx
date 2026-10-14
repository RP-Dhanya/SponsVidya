import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { DocumentSyncProvider } from './context/DocumentSyncContext';
import Landing from './pages/Landing';
import NotFound from './pages/NotFound';
import StudentOverview from './pages/student/StudentOverview';
import StudentVerification from './pages/student/StudentVerification';
import StudentNeeds from './pages/student/StudentNeeds';
import StudentSponsors from './pages/student/StudentSponsors';
import StudentProfile from './pages/student/StudentProfile';
import SponsorOverview from './pages/sponsor/SponsorOverview';
import SponsorStudents from './pages/sponsor/SponsorStudents';
import SponsorEnrollments from './pages/sponsor/SponsorEnrollments';
import SponsorProfile from './pages/sponsor/SponsorProfile';
import AdminOverview from './pages/admin/AdminOverview';
import AdminVerifications from './pages/admin/AdminVerifications';
import AdminStudents from './pages/admin/AdminStudents';
import AdminSponsorships from './pages/admin/AdminSponsorships';

const portal = (role) => (
  <ProtectedRoute role={role}>
    <DocumentSyncProvider>
      <DashboardLayout role={role} />
    </DocumentSyncProvider>
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route path="/student" element={portal('student')}>
        <Route index element={<StudentOverview />} />
        <Route path="verification" element={<StudentVerification />} />
        <Route path="needs" element={<StudentNeeds />} />
        <Route path="sponsors" element={<StudentSponsors />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      <Route path="/sponsor" element={portal('sponsor')}>
        <Route index element={<SponsorOverview />} />
        <Route path="students" element={<SponsorStudents />} />
        <Route path="enrollments" element={<SponsorEnrollments />} />
        <Route path="profile" element={<SponsorProfile />} />
      </Route>

      <Route path="/admin" element={portal('admin')}>
        <Route index element={<AdminOverview />} />
        <Route path="verifications" element={<AdminVerifications />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="sponsorships" element={<AdminSponsorships />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
