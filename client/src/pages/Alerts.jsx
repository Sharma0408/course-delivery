import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import { formatDate } from "../format";

export default function Alerts() {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    api
      .get("/alerts")
      .then((res) => {
        setAlerts(res.data.alerts);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)));
  }, [reloadKey]);

  async function dismiss(alert) {
    try {
      await api.post("/alerts/dismiss", { learnerId: alert.learner._id, courseId: alert.course._id });
      window.dispatchEvent(new Event("alerts-changed")); 
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!alerts) return <p>....Loading....</p>;

  return (
    <div>
      <h1>Inactivity alerts</h1>
      <p className="muted">
        Learners who are in progress but have not made any progress for more than 14 days.
      </p>
      {alerts.length === 0 && <p>Nobody has gone quiet🥳.</p>}
      {alerts.length > 0 && (
        <table>
          <thead>
            <tr><th>Learner</th><th>Course</th><th>Last progress</th><th>Quiet days</th><th></th></tr>
          </thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={`${a.learner._id}:${a.course._id}`}>
                <td>{a.learner.name}<br /><span className="muted">{a.learner.email}</span></td>
                <td><Link to={`/courses/${a.course._id}`}>{a.course.title}</Link></td>
                <td>{formatDate(a.lastProgressAt)}</td>
                <td>{a.daysInactive}</td>
                <td><button className="secondary" onClick={() => dismiss(a)}>Dismiss ❌</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

z