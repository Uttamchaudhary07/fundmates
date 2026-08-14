import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

const normalizeUserRoles = (userData) => {
  const elevatedRoles = Array.isArray(userData?.roles) ? userData.roles : [];
  const allRoles = ['member', ...elevatedRoles.filter((role) => role && role !== 'member')];
  return [...new Set(allRoles)];
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activeRole, setActiveRole] = useState('member');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load user, token and role from localStorage
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    const savedActiveRole = localStorage.getItem('activeRole');

    if (savedUser && savedToken) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setToken(savedToken);

      const allowedRoles = normalizeUserRoles(parsedUser);
      const defaultRole = savedActiveRole && allowedRoles.includes(savedActiveRole)
        ? savedActiveRole
        : 'member';
      setActiveRole(defaultRole);
    }
    setLoading(false);
  }, []);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);

    const roles = normalizeUserRoles(userData);
    const defaultRole = roles.includes('member') ? 'member' : roles[0] || 'member';
    setActiveRole(defaultRole);
    localStorage.setItem('activeRole', defaultRole);
  };

  const switchRole = (roleName) => {
    if (!user) return;

    const allowedRoles = normalizeUserRoles(user);
    if (!allowedRoles.includes(roleName)) return;

    setActiveRole(roleName);
    localStorage.setItem('activeRole', roleName);
  };

  const updateUserContext = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));

    const allowedRoles = normalizeUserRoles(updatedUser);
    if (!allowedRoles.includes(activeRole)) {
      setActiveRole('member');
      localStorage.setItem('activeRole', 'member');
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setActiveRole('member');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('activeRole');
  };

  const hasRole = (roleName) => normalizeUserRoles(user).includes(roleName);

  const canActAs = (roleName) => roleName === 'member' || hasRole(roleName);

  const getAssignableRoles = () => ['platform_admin', 'community_admin', 'treasurer'];

  const getRoleLabel = (roleName) => {
    const labels = {
      member: 'Member',
      platform_admin: 'Platform Admin',
      community_admin: 'Community Admin',
      treasurer: 'Treasurer',
      guarantor: 'Guarantor'
    };

    return labels[roleName] || roleName;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        activeRole,
        login,
        logout,
        switchRole,
        updateUserContext,
        hasRole,
        canActAs,
        getRoleLabel,
        getAssignableRoles,
        userRoles: normalizeUserRoles(user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
