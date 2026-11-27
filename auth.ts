import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { User } from '../models'

export interface AuthRequest extends Request { userId?: string; userRole?: string }

export const signToken = (id: string) => jwt.sign({ id }, process.env.JWT_SECRET!, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions)

export async function protect(req: AuthRequest, res: Response, next: NextFunction) {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ success:false, message:'No token' })
  try {
    const { id } = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET!) as { id: string }
    const user = await User.findById(id).select('_id role')
    if (!user) return res.status(401).json({ success:false, message:'User not found' })
    req.userId = id; req.userRole = user.role; next()
  } catch { return res.status(401).json({ success:false, message:'Invalid token' }) }
}

export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction) =>
  req.userRole === 'admin' ? next() : res.status(403).json({ success:false, message:'Admin only' })
