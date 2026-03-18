import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function RoleSwitcher() {
  const { userRoles, activeRole, switchRole, getRoleLabel } = useAuth();

  if (!userRoles || userRoles.length <= 1) {
    return null;
  }

  return (
    <div className="role-switcher">
      <label htmlFor="role-switcher-select" className="role-switcher-label">Switch Role</label>
      <select
        id="role-switcher-select"
        className="role-switcher-select"
        value={activeRole}
        onChange={(event) => switchRole(event.target.value)}
      >
        {userRoles.map((roleName) => (
          <option key={roleName} value={roleName}>
            {getRoleLabel(roleName)}
          </option>
        ))}
      </select>
    </div>
  );
}
