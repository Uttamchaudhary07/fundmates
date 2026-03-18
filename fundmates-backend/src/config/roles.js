export const MEMBER_ROLE = 'member';

export const SYSTEM_ROLES = ['admin', 'treasurer', 'record_keeper'];

export const ALL_ROLES = [MEMBER_ROLE, ...SYSTEM_ROLES];

export const LEGACY_ROLE_MAP = {
  record_manager: 'record_keeper'
};

export const ROLE_PERMISSIONS = {
  member: [
    'contribution.submit',
    'loan.request',
    'loan.view_status',
    'activity.view'
  ],
  admin: [
    'member.add',
    'member.remove',
    'role.assign',
    'activity.view_all',
    'settings.manage',
    'contribution.approve',
    'contribution.reject',
    'loan.approve',
    'loan.reject',
    'loan.disburse',
    'records.manage',
    'repayment.update',
    'finance.view_dashboard',
    'finance.manage_balance'
  ],
  treasurer: [
    'contribution.approve',
    'contribution.reject',
    'finance.manage_balance',
    'loan.disburse',
    'loan.approve',
    'loan.reject',
    'finance.view_dashboard'
  ],
  record_keeper: [
    'records.manage',
    'repayment.update',
    'contribution.history.track',
    'contribution.verify'
  ]
};

export const normalizeRoleName = (roleName) => {
  if (!roleName) return null;
  const normalized = String(roleName).trim().toLowerCase();
  return LEGACY_ROLE_MAP[normalized] || normalized;
};

export const normalizeRoleList = (roles = []) => {
  const roleSet = new Set();

  roles.forEach((role) => {
    const normalized = normalizeRoleName(role);
    if (normalized && SYSTEM_ROLES.includes(normalized)) {
      roleSet.add(normalized);
    }
  });

  return Array.from(roleSet);
};
