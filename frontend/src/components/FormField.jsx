//here is a labelled input with its error message shown underneath 
//must use as="select" or as="textarea" for those elements; any other props
// (type, value, onChange, autoComplete...) are passed straight through.
export default function FormField({ label, name, error, hint, as: Tag = "input", children, ...inputProps }) {
  const errorId = `${name}-error`;

  return (
    <div className="field">

      <label htmlFor={name}>{label}</label>

      <Tag
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      >
        {children}
      </Tag>

      {hint && !error && <small className="hint">{hint}</small>}

      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
      
    </div>
  );
}
