import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../api";

export default function CourseForm() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", category: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/courses/${id}`)
      .then((res) => {
        const { title, description, category } = res.data.course;
        setForm({ title, description, category });
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = id ? await api.put(`/courses/${id}`, form) : await api.post("/courses", form);
      navigate(`/courses/${res.data.course._id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="card narrow">
      <h1>{id ? "Edit course" : "New course"}</h1>
      <form onSubmit={submit}>
        <label>
          Title
          <input value={form.title} onChange={set("title")} required />
        </label>
        <label>
          Category
          <input value={form.category} onChange={set("category")} required />
        </label>
        <label>
          Description
          <textarea rows={5} value={form.description} onChange={set("description")} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}