import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import { formatDate, PROGRESS_LABEL } from "../format";
export default function Enrollments({ course, reloadKey, onChange }) {
  const courseId = course._id;
  const published = course.status === "published";
  const [rows, setRows] = useState([]);
  const [email, setEmail] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get(`/enrollments/course/${courseId}`)
      .then((res) => setRows(res.data.enrollments))
      .catch((err) => setMessage(errorMessage(err)));
  }, [courseId, reloadKey]);

  async function enrolOne(e) {
    e.preventDefault();
    setMessage("");
    try {
      await api.post("/enrollments", { courseId, email });
      setEmail("");
      onChange();
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  async function enrolBulk(e) {
    e.preventDefault();
    setMessage("");
    setResult(null);
    try {
      const res = await api.post("/enrollments/bulk", { courseId, text: bulkText });
      setResult(res.data);
      onChange();
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }


  function readFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setBulkText(String(reader.result));
    reader.readAsText(file);
  }

  async function exportCsv() {
    setMessage("");
    try {
      const res = await api.get(`/enrollments/course/${courseId}/export`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `progress-${course.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  return (
    <div>
      {message && <p className="error">{message}</p>}

      {published ? (
        <div className="grid">
          <form className="card" onSubmit={enrolOne}>
            <h3>Enrol one learner</h3>
            <label>
              Learner email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button>Enrol</button>
          </form>
          <form className="card" onSubmit={enrolBulk}>
            <h3>Bulk enrol</h3>
            <label>
              Paste emails, or choose a text or CSV file
              <textarea rows={4} value={bulkText} onChange={(e) => setBulkText(e.target.value)} required />
            </label>
            <input type="file" accept=".txt,.csv" onChange={readFile} />
            <div className="actions"><button>Enrol all</button></div>
          </form>
        </div>
      ) : (
        <p className="muted">Publish the course to enrol learners.</p>
      )}

      {result && (
        <div className="card">
          <h3>Bulk result</h3>
          <p>
            {result.summary.enrolled} enrolled · {result.summary.already_enrolled} already enrolled ·{" "}
            {result.summary.unknown} unknown
            {result.duplicatesIgnored > 0 && ` · ${result.duplicatesIgnored} repeated in your list`}
          </p>
          <table>
            <thead><tr><th>Address</th><th>Result</th></tr></thead>
            <tbody>
              {result.results.map((r) => (
                <tr key={r.email}>
                  <td>{r.email}</td>
                  <td>
                    {r.status.replace("_", " ")}
                    {r.reason && <span className="muted"> ({r.reason})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="row">
        <h3>{rows.length} enrolled</h3>
        <button className="secondary" onClick={exportCsv}>(CSV) Export progress</button>
      </div>
      {rows.length > 0 && (
        <table>
          <thead>
            <tr><th>Learner</th><th>Email</th><th>Progress</th><th>Lessons</th><th>Last progress</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.learner?.name}</td>
                <td>{r.learner?.email}</td>
                <td><span className={`pill ${r.progress}`}>{PROGRESS_LABEL[r.progress]}</span></td>
                <td>{r.lessonsDone} / {r.lessonsTotal}</td>
                <td>{formatDate(r.lastProgressAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}


