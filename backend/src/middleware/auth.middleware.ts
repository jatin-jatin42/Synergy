import { Response, NextFunction, Request } from 'express';
import jwt from 'jsonwebtoken';

interface JwtPayload {
  id: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
}

/**
 * @middleware protect
 * @desc Verify JWT token and attach user to request
 * @access All authenticated users
 */
export const protect = (req: Request, res: Response, next: NextFunction) => {
  let token = req.header('Authorization') ?? '';
  if (token.startsWith('Bearer ')) token = token.slice(7);

  if (!token) return res.status(401).json({ msg: 'No token, auth denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ msg: 'Invalid token' });
  }
};

/**
 * @middleware managerOnly
 * @desc Allow only managers
 * @access Manager role only
 */
export const managerOnly = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user as JwtPayload | undefined;
  if (user?.role === 'MANAGER') return next();
  return res.status(403).json({ msg: 'Managers only' });
};

/**
 * @middleware adminOnly
 * @desc Allow only admins
 * @access Admin role only
 */
export const adminOnly = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user as JwtPayload | undefined;
  if (user?.role === 'ADMIN') return next();
  return res.status(403).json({ msg: 'Admins only' });
};

/**
 * @middleware employeeReadOnly
 * @desc Employees and Interns can only GET, not POST/PUT/DELETE
 * @access All roles, but EMPLOYEE/INTERN restricted to GET
 */
export const employeeReadOnly = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user as JwtPayload | undefined;
  const role = user?.role;

  // GET requests always allowed
  if (req.method === 'GET') {
    return next();
  }

  // POST, PUT, DELETE - only MANAGER & ADMIN allowed
  if (role === 'EMPLOYEE' || role === 'INTERN') {
    return res.status(403).json({ msg: 'Employees and Interns cannot modify data' });
  }

  next();
};

/**
 * @middleware internOnly
 * @desc Allow only interns
 * @access Intern role only
 */
export const internOnly = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user as JwtPayload | undefined;
  if (user?.role === 'INTERN') return next();
  return res.status(403).json({ msg: 'Interns only' });
};

/**
 * @middleware requireRoles
 * @desc Check if user has required role
 * @access Dynamic based on allowed roles
 * @example app.get('/endpoint', requireRoles('MANAGER', 'ADMIN'), controller)
 */
export const requireRoles = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as JwtPayload | undefined;
    const userRole = user?.role;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        msg: `Access denied. Required roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
};
