export const MEMBER_ROLE = 'member';

export const SYSTEM_ROLES = ['platform_admin', 'community_admin', 'treasurer'];

export const ALL_ROLES = [MEMBER_ROLE, ...SYSTEM_ROLES];

export const LEGACY_ROLE_MAP = {
  admin: 'platform_admin',
  record_keeper: 'community_admin',
  record_manager: 'community_admin'
};

export const ROLE_PERMISSIONS = {
  member: [
    'contribution.submit',
    'loan.request',
    'loan.view_status',
    'activity.view'
  ],
  platform_admin: [
    'member.add',
    'member.remove',
    'role.assign',
    'activity.view_all',
    'settings.manage',
    'community.manage',
    'user.manage',
    'finance.view_dashboard'
  ],
  community_admin: [
    'community.manage',
    'member.add',
    'member.remove',
    'loan.approve',
    'loan.reject',
    'loan.disburse',
    'finance.view_dashboard',
    'finance.view_compliance'
  ],
  treasurer: [
    'contribution.verify',
    'contribution.reject',
    'loan.approve',
    'loan.reject',
    'loan.disburse',
    'loan_payment.verify',
    'loan_payment.reject',
    'finance.view_dashboard',
    'finance.manage_balance'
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
