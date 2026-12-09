// Turns one value into a safe CSV cell
function csvCell(value) {
  if (value === null || value === undefined) return "";
  let text = value instanceof Date ? value.toISOString() : String(value);
  // Stop spreadsheets from running text like a formula
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  // Quote cells that contain commas, quotes or line breaks
  if (/[",\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
  return text;
}

// The leading \uFEFF makes Excel read the file as UTF-8, so non-English names display correctly
function toCsv(rows) {
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

module.exports = { toCsv };