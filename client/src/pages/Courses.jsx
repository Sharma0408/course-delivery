import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import { useAuth } from "../AuthContext";
const LIMIT = 8;
const SORTS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "title:asc", label: "Title A–Z" },
  { value: "title:desc", label: "Title Z–A" },
  { value: "enrollmentCount:desc", label: "Most enrolled" },
  { value: "enrollmentCount:asc", label: "Least enrolled" },
];

export default function Courses() {
  const { user } = useAuth();
  const isInstructor = user.role === "instructor";
  const [options, setOptions] = useState({ categories: [], instructors: [] });
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    category: "",
    status: "",
    instructor: "",
    sort: "createdAt",
    order: "desc",
    page: 1,
  });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // Dropdown
  useEffect(() => {
    api.get("/courses/filters").then((res) => setOptions(res.data)).catch(() => {});
  }, []);

  
  useEffect(() => {
    const params = { ...filters, limit: LIMIT };
    for (const key of Object.keys(params)) {
      if (params[key] === "") delete params[key];
    }
    api
      .get("/courses", { params })
      .then((res) => {
        setData(res.data);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)));
  }, [filters]);

  const update = (field) => (e) => setFilters({ ...filters, [field]: e.target.value, page: 1 });

  function submitSearch(e) {
    e.preventDefault();
    setFilters({ ...filters, q: search.trim(), page: 1 });
  }

  function changeSort(e) {
    const [sort, order] = e.target.value.split(":");
    setFilters({ ...filters, sort, order, page: 1 });
  }

  return (
    <div>
      <div className="row">
        <h1>Courses</h1>
        {isInstructor && <Link className="button" to="/courses/new">New course</Link>}
      </div>

      <form className="search" onSubmit={submitSearch}>
        <input
          placeholder="Search titles and descriptions"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button>Search</button>
      </form>

      <div className="filters">
        <select value={filters.category} onChange={update("category")}>
          <option value="">All categories</option>
          {options.categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={filters.instructor} onChange={update("instructor")}>
          <option value="">All instructors</option>
          {options.instructors.map((i) => (
            <option key={i._id} value={i._id}>{i.name}</option>
          ))}
        </select>
        {isInstructor && (
          <select value={filters.status} onChange={update("status")}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        )}
        <select value={`${filters.sort}:${filters.order}`} onChange={changeSort}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p>....Loading....</p>}

      {data && (
        <>
          {data.courses.length === 0 && <p className="muted">No courses match.</p>}
          <ul className="plain">
            {data.courses.map((c) => (
              <li key={c._id} className="card row">
                <div>
                  <Link to={`/courses/${c._id}`} className="title">{c.title}</Link>
                  <p className="muted clamp">{c.description}</p>
                  <p className="meta">
                    {c.category} · {c.instructor?.name} · {c.enrollmentCount} enrolled
                  </p>
                </div>
                <div>
                  {isInstructor && <span className={`pill ${c.status}`}>{c.status}</span>}
                  {!isInstructor && c.enrolled && <span className="pill published">Enrolled</span>}
                </div>
              </li>
            ))}
          </ul>
          <div className="pager">
            <button
              className="secondary"
              disabled={data.page <= 1}
              onClick={() => setFilters({ ...filters, page: data.page - 1 })}
            >
              Previous
            </button>
            <span>
              Page {data.page} of {Math.max(data.totalPages, 1)} · {data.total} matches
            </span>
            <button
              className="secondary"
              disabled={data.page >= data.totalPages}
              onClick={() => setFilters({ ...filters, page: data.page + 1 })}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

