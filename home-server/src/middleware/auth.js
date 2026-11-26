import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'synor_dev_jwt_secret_2026_local';
}

export function signUserToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      company: user.company || '',
      phone: user.phone || '',
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

/**
 * Requires either a valid Admin JWT Bearer token OR a valid X-Agent-Key header
 * (for the AI Agent PC / MCP server).
 */
export function requireAdminOrAgent(req, res, next) {
  const agentKey = req.headers['x-agent-key'];
  const expectedAgentKey = process.env.AGENT_API_KEY;

  if (agentKey && expectedAgentKey && agentKey === expectedAgentKey) {
    req.auth = { role: 'agent', via: 'api_key' };
    return next();
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'forbidden_admin_only' });
    }
    req.auth = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'invalid_token' });
  }
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    req.auth = jwt.verify(token, getJwtSecret());
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'invalid_token' });
  }
}
