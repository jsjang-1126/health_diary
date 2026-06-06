import crypto from 'crypto';

export const createRandomToken = () => crypto.randomBytes(24).toString('hex');

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
