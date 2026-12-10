import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import { formatDateTime } from "../format";
function describe(entry) {
  const d = entry.details || {};
  switch (entry.type) {
    case "created":
      return "created the course";
    case "published":
    case "archived":
    case "restored":
      return `${entry.type} the course`;
    case "edited":
      if (d.lesson === "reordered") return "reordered the lessons";
      if (d.lesson) return `${d.lesson} lesson "${d.title}"`;
      return `edited the course (${Object.keys(d).join(", ")})`;
    default:
      return entry.type;
  }
}

export default function Activity({ course, reloadKey, onChange }) {
  const courseId = course._id;
  const [entries, setEntries] = useState([]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get(`/courses/${courseId}/activity`)
      .then((res) => setEntries(res.data.entries))
      .catch((err) => setMessage(errorMessage(err)));
  }, [courseId, reloadKey]);

  async function addComment(e) {
    e.preventDefault();
    setMessage("");
    try {
      await api.post(`/courses/${courseId}/comments`, { text });
      setText("");
      onChange();
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  return (
    <div>
      <form className="card" onSubmit={addComment}>
        <label>
          Leave a comment
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} required maxLength={1000} />
        </label>
        <button>Post a comment</button>
      </form>
      {message && <p className="error">{message}</p>}
      {entries.length === 0 && <p className="muted">Nothing here yet.</p>}
      <ul className="plain">
        {entries.map((en) => (
          <li key={en._id} className="card">
            <p className="meta">{formatDateTime(en.createdAt)}</p>
            {en.type === "comment" ? (
              <p><strong>{en.actor?.name}</strong> commented: {en.details?.text}</p>
            ) : (
              <p><strong>{en.actor?.name}</strong> {describe(en)}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}


