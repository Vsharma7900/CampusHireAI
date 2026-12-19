import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Authenticate requests strictly via the httpOnly 'token' cookie.
 * Never reads Authorization headers or client-managed storage tokens.
 */
export async function verifyToken(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token || typeof token !== 'string') {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res
        .status(500)
        .json({ message: 'Server authentication configuration error.' });
    }

    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    const userId = payload?.sub;
    if (!userId) {
      return res.status(401).json({ message: 'Invalid authentication token.' });
    }

    const user = await User.findById(userId).select('-passwordHash');
    if (!user) {
      return res
        .status(401)
        .json({ message: 'Authenticated user no longer exists.' });
    }

    req.user = user;
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: 'Invalid or expired authentication token.' });
  }
}

export default verifyToken;
