import jwt from 'jsonwebtoken';

export const generateToken = (userId, role = 'member', roles = ['member']) => {
  return jwt.sign(
    { userId, role, roles },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

export const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET || 'secret');
};
