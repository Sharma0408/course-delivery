import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import { PROGRESS_LABEL } from "../format";

export default function Lessons({ course, isInstructor, reloadKey, onChange }) {
  const courseId = course._id;
  const frozen = course.status === "archived";
  const base = `/courses/${courseId}/lessons`;
  const [lessons, setLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null); 
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState({ title: "", content: "" });
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    api
      .get(base)
      .then((res) => setLessons(res.data.lessons))
      .catch((err) => setMessage(errorMessage(err)));
    if (!isInstructor) {
      api
        .get("/enrollments/mine")
        .then((res) =>
          setEnrollment(res.data.enrollments.find((e) => e.course._id === courseId) || null)
        )
        .catch(() => {});
    }
  }, [base, courseId, isInstructor, reloadKey]);

  
  async function run(action) {
    setMessage("");
    try {
      await action();
      onChange();
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  const addLesson = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(base, draft);
      setDraft({ title: "", content: "" });
    });
  };

  const saveEdit = (e) => {
    e.preventDefault();
    run(async () => {
      await api.put(`${base}/${editing._id}`, { title: editing.title, content: editing.content });
      setEditing(null);
    });
  };

  const removeLesson = (lesson) => {
    if (window.confirm(`Remove "${lesson.title}"?`)) run(() => api.delete(`${base}/${lesson._id}`));
  };

  const move = (index, delta) => {
    const order = lessons.map((l) => l._id);
    [order[index], order[index + delta]] = [order[index + delta], order[index]];
    run(() => api.put(`${base}/reorder`, { order }));
  };

  const enrol = () => run(() => api.post("/enrollments/self", { courseId }));
  const complete = (lesson) =>
    run(() => api.post(`/enrollments/course/${courseId}/lessons/${lesson._id}/complete`));

  const done = new Set(enrollment?.completedLessonIds || []);

  return (
    <div>
      {message && <p className="error">{message}</p>}

      {!isInstructor && !enrollment && course.status === "published" && (
        <div className="card row">
          <span>You are not enrolled in this course.</span>
          <button onClick={enrol}>Enrol</button>
        </div>
      )}
      {!isInstructor && enrollment && (
        <p>
          Your progress: <span className={`pill ${enrollment.progress}`}>{PROGRESS_LABEL[enrollment.progress]}</span>{" "}
          <span className="meta">({enrollment.lessonsDone} of {enrollment.lessonsTotal} lessons)</span>
        </p>
      )}

      {lessons.length === 0 && (
        <p className="muted">
          No lessons yet.{isInstructor && " Add at least one before publishing."}
        </p>
      )}

      <ol className="plain">
        {lessons.map((l, i) => (
          <li key={l._id} className="card">
            {editing?._id === l._id ? (
              <form onSubmit={saveEdit}>
                <input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
                <textarea
                  rows={4}
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  required
                />
                <div className="actions">
                  <button>Save</button>
                  <button type="button" className="secondary" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h3>{i + 1}. {l.title}</h3>
                <p className="content">{l.content}</p>
                {isInstructor && !frozen && (
                  <div className="actions">
                    <button className="secondary" disabled={i === 0} onClick={() => move(i, -1)}>Up</button>
                    <button className="secondary" disabled={i === lessons.length - 1} onClick={() => move(i, 1)}>
                      Down
                    </button>
                    <button className="secondary" onClick={() => setEditing({ ...l })}>Edit</button>
                    <button className="danger" onClick={() => removeLesson(l)}>Remove</button>
                  </div>
                )}
                {!isInstructor && enrollment && (
                  <div className="actions">
                    {done.has(l._id) ? (
                      <span className="pill completed">Done ✓</span>
                    ) : (
                      enrollment.progress !== "completed" && (
                        <button onClick={() => complete(l)}>Mark complete</button>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ol>

      {isInstructor && !frozen && (
        <form className="card" onSubmit={addLesson}>
          <h3>Add a lesson</h3>
          <label>
            Title
            <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required />
          </label>
          <label>
            Content
            <textarea
              rows={4}
              value={draft.content}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              required
            />
          </label>
          <button>Add lesson</button>
        </form>
      )}
      {isInstructor && frozen && <p className="muted">Restore this course to change its lessons.</p>}
    </div>
  );
}

