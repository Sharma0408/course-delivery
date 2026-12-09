import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../AuthContext";

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [alertCount, setAlertCount] = useState(0);

  const loadCount = useCallback(() => {
    if (user?.role !== "instructor") return;
    api
      .get("/alerts/count")
      .then((res) => setAlertCount(res.data.count))
      .catch(() => {});
  }, [user]);

  
  useEffect(() => {
    loadCount();
  }, [loadCount, location.pathname]);

 
  useEffect(() => {
    window.addEventListener("alerts-changed", loadCount);
    return () => window.removeEventListener("alerts-changed", loadCount);
  }, [loadCount]);

  if (!user) {
    return (
      <header className="nav">
        <span className="brand">CourseHub</span>
      </header>
    );
  }

  const instructor = user.role === "instructor";
  return (
    <header className="nav">
      <Link to="/" className="brand">CourseHub</Link>
      <nav>
        {instructor && <NavLink to="/dashboard">Dashboard</NavLink>}
        <NavLink to="/courses">Courses</NavLink>
        {!instructor && <NavLink to="/my-courses">My Courses</NavLink>}
        {instructor && (
          <NavLink to="/alerts">
            Alerts{alertCount > 0 && <span className="badge">{alertCount}</span>}
          </NavLink>
        )}
      </nav>
      <div className="who">
        <span>{user.name} ({user.role})</span>
        <button
          className="link"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          Log out
        </button>
      </div>
    </header>
  );
}