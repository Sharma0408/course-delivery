import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import { formatDate, PROGRESS_LABEL } from "../format";
export default function MyCourses() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/enrollments/mine")
      .then((res) => setItems(res.data.enrollments))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!items) return <p>....Loading....</p>;

  return (
    <div>
      <h1>My courses</h1>
      {items.length === 0 && (
        <p className="muted">
          You are not enrolled in any course yet. <Link to="/courses">Browse courses</Link>
        </p>
      )}
      <ul className="plain">
        {items.map((e) => {
          const percent = e.lessonsTotal ? Math.round((e.lessonsDone / e.lessonsTotal) * 100) : 0;
          return (
            <li key={e.id} className="card">
              <div className="row">
                <Link to={`/courses/${e.course._id}`} className="title">{e.course.title}</Link>
                <span className={`pill ${e.progress}`}>{PROGRESS_LABEL[e.progress]}</span>
              </div>
              <div className="bar"><span style={{ width: `${percent}%` }} /></div>
              <p className="meta">
                {e.lessonsDone} of {e.lessonsTotal} lessons · last progress {formatDate(e.lastProgressAt)}
                {e.course.status === "archived" && " · this course is archived, so progress is paused"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

