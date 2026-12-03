//here are the helpers taht are  used across the pages.
//some formatting validations
//4500 -> "R 4,500.00"
export function formatCurrency(amount) {
  return (
    "R\u00a0" +
    Number(amount).toLocaleString("en-US", {
      minimumFractionDigits: 2,

      maximumFractionDigits: 2,
    })
  );
}

//"2026-10-20" will go to "20 Oct 2026"
export function formatDate(value) {
  if (!value) return "-"; // e.g. an older record with no date: show a dash, don't crash
  //YYYY-MM-DD is read as local time
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return date.toLocaleDateString("en-ZA", {

    day: "numeric",
    month: "short",
    year: "numeric",

  });
}

// has todays date as "YYYY-MM-DD" in the user's own time zone,
// this is the format <input type="date"> uses
export function localISODate(date = new Date()) {
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}
