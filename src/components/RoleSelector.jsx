export function RoleSelector({ roles, activeRole, onRoleChange, roleDescriptions, compact = false }) {
  return (
    <section aria-label="Role selection" className={compact ? "role-selector compact" : "role-selector panel"}>
      <h2>{compact ? "Role" : "Select your role"}</h2>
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
            {!compact ? <small>{roleDescriptions[role]}</small> : null}
          </button>
        ))}
      </div>
    </section>
  );
}
