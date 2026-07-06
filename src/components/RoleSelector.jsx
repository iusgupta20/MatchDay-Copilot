export function RoleSelector({ roles, activeRole, onRoleChange, roleDescriptions }) {
  return (
    <section aria-label="Role selection" className="role-selector panel">
      <h2>Select your role</h2>
      <div className="role-grid" role="radiogroup" aria-label="User role">
        {roles.map((role) => (
          <button
            aria-checked={activeRole === role}
            className={activeRole === role ? "role-pill active" : "role-pill"}
            key={role}
            onClick={() => onRoleChange(role)}
            role="radio"
            type="button"
          >
            <span>{role}</span>
            <small>{roleDescriptions[role]}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
