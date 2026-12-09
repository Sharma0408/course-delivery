import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Nav from "./components/Nav";
import Login from "./pages/Login";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import CourseForm from "./pages/CourseForm";
import MyCourses from "./pages/MyCourses";
import Alerts from "./pages/Alerts";
import Dashboard from "./pages/Dashboard";

// Sends logged-out people to /login, and people with the wrong role to the start page

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function Home() {
  const { user } = useAuth();
  return <Navigate to={user.role === "instructor" ? "/dashboard" : "/my-courses"} replace />;
}

export default function App() {
  return (
    <>
      <Nav />
      <main className="page">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Protected><Home /></Protected>} />
          <Route path="/dashboard" element={<Protected role="instructor"><Dashboard /></Protected>} />
          <Route path="/courses" element={<Protected><Courses /></Protected>} />
          <Route path="/courses/new" element={<Protected role="instructor"><CourseForm /></Protected>} />
          <Route path="/courses/:id" element={<Protected><CourseDetail /></Protected>} />
          <Route path="/courses/:id/edit" element={<Protected role="instructor"><CourseForm /></Protected>} />
          <Route path="/my-courses" element={<Protected role="learner"><MyCourses /></Protected>} />
          <Route path="/alerts" element={<Protected role="instructor"><Alerts /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}