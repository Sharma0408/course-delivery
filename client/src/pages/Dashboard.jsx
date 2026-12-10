import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from "chart.js";
import api, { errorMessage } from "../api";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip);

function weekLabel(weekStart) {
  return new Date(`${weekStart}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>....Loading....</p>;

  const h = data.headline;
  const stats = [
    ["Total learners", h.totalLearners],
    ["Published courses", h.publishedCourses],
    ["Completions this month", h.completionsThisMonth],
    ["Learners in progress", h.learnersInProgress],
  ];

  const chartData = {
    labels: data.completionsByWeek.map((w) => weekLabel(w.weekStart)),
    datasets: [
      {
        label: "Completions",
        data: data.completionsByWeek.map((w) => w.count),
        backgroundColor: "#423bd0",
      },
    ],
  };
  const chartOptions = {
    responsive: true,
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
  };

  const t = data.progressTotals;
  return (
    <div>
      <h1>Dashboard</h1>
      <div className="grid">
        {stats.map(([label, value]) => (
          <div className="card" key={label}>
            <div className="muted">{label}</div>
            <div className="stat">{value}</div>
          </div>
        ))}
      </div>

      <h2>Completions per week</h2>
      <p className="muted">Last 8 weeks, weeks start on Monday. The last bar is this week so far.</p>
      <div className="card"><Bar data={chartData} options={chartOptions} /></div>

      <h2>Enrollments by progress</h2>
      <p>
        <span className="pill not_started">Not started {t.not_started}</span>{" "}
        <span className="pill in_progress">In progress {t.in_progress}</span>{" "}
        <span className="pill completed">Completed {t.completed}</span>
      </p>

      <h2>Enrollments by course</h2>
      {data.enrollmentsByCourse.length === 0 ? (
        <p className="muted">No enrollments yet.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Course</th><th>Not started</th><th>In progress</th><th>Completed</th><th>Total</th></tr>
          </thead>
          <tbody>
            {data.enrollmentsByCourse.map((c) => (
              <tr key={c.courseId}>
                <td><Link to={`/courses/${c.courseId}`}>{c.title}</Link></td>
                <td>{c.not_started}</td>
                <td>{c.in_progress}</td>
                <td>{c.completed}</td>
                <td>{c.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}


