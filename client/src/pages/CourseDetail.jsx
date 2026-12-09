import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../api";
import { useAuth } from "../AuthContext";
import Lessons from "../components/Lessons";
import Enrollments from "../components/Enrollments";
import Activity from "../components/Activity";

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isInstructor = user.role === "instructor";
  const [course, setCourse] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const onChange = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    api
      .get(`/courses/${id}`)
      .then((res) => {
        setCourse(res.data.course);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id, reloadKey]);

  async function changeStatus(action) {
    setMessage("");
    try {
      await api.post(`/courses/${id}/${action}`);
      onChange();
    } catch (err) {
      setMessage(errorMessage(err)); 
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!course) return <p>....Loading....</p>;

  return (
    <div>
      <p><Link to="/courses">← All courses</Link></p>

      <div className="card">
        <div className="row">
          <h1>{course.title}</h1>
          <span className={`pill ${course.status}`}>{course.status}</span>
        </div>
        <p className="meta">
          {course.category} · by {course.instructor?.name} · {course.enrollmentCount} enrolled
        </p>
        <p>{course.description}</p>
        {isInstructor && (
          <div className="actions">
            <Link className="button secondary" to={`/courses/${course._id}/edit`}>Edit details</Link>
            {course.status === "draft" && <button onClick={() => changeStatus("publish")}>Publish</button>}
            {course.status === "published" && (
              <button className="danger" onClick={() => changeStatus("archive")}>Archive</button>
            )}
            {course.status === "archived" && <button onClick={() => changeStatus("restore")}>Restore</button>}
          </div>
        )}
        {message && <p className="error">{message}</p>}
      </div>

      <h2>Lessons</h2>
      <Lessons course={course} isInstructor={isInstructor} reloadKey={reloadKey} onChange={onChange} />

      {isInstructor && (
        <>
          <h2>Learners</h2>
          <Enrollments course={course} reloadKey={reloadKey} onChange={onChange} />
        </>
      )}

      <h2>{isInstructor ? "Activity log" : "Comments"}</h2>
      <Activity course={course} reloadKey={reloadKey} onChange={onChange} />
    </div>
  );
}