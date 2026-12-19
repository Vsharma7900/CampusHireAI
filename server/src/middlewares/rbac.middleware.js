/**
 * Role-Based Access Control (RBAC) middleware.
 * Must run after verifyToken so req.user is populated.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have permission to perform this action.',
      });
    }

    return next();
  };
}

export default authorizeRoles;
