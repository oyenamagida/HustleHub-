//this is a coloured message box. It renders nothing when there is no message
// `reference` is the support id from the backend's error handler: its ok to show it

export default function Alert({ type = "error", reference, children }) {

  if (!children) return null;
  
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      {children}
      {reference && <small className="alert-ref">Reference: {reference}</small>}
    </div>
  );
}
