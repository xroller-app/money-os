'use strict';
const C = require('./core');

const ROLES = ['admin', 'member', 'viewer'];
const KINDS = ['family', 'business'];

async function roleFor(userId, spaceId) {
  const { rows } = await C.db.q('SELECT role FROM fin_members WHERE space_id = ? AND user_id = ?', [spaceId, userId]);
  return rows[0] ? rows[0].role : null;
}

async function listSpaces(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT s.id, s.name, s.kind, s.owner_user_id, m.role,
            (SELECT COUNT(*) FROM fin_members mm WHERE mm.space_id = s.id) AS member_count
       FROM fin_spaces s JOIN fin_members m ON m.space_id = s.id AND m.user_id = ?
      ORDER BY CASE s.kind WHEN 'personal' THEN 0 ELSE 1 END, s.created_at ASC`,
    [user.id]
  );
  const role = await roleFor(user.id, user.space_id);
  C.json(res, 200, {
    spaces: rows.map((r) => ({ id: r.id, name: r.name, kind: r.kind, role: r.role, member_count: r.member_count, active: r.id === user.space_id })),
    active_space_id: user.space_id,
    role,
    can_manage: role === 'owner' || role === 'admin',
  });
}

async function createSpace(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const kind = String(body.kind || '');
  if (!KINDS.includes(kind)) return C.fail(res, 400, 'kind_invalid');
  const name = C.clean(body.name, 60);
  if (name.length < 2) return C.fail(res, 400, 'name_required');
  const { rows } = await C.db.q('SELECT COUNT(*) AS n FROM fin_members WHERE user_id = ?', [user.id]);
  if (Number(rows[0].n) >= 10) return C.fail(res, 400, 'too_many_spaces');
  const spaceId = await C.seedSpace(user.id, name);
  await C.db.q('UPDATE fin_spaces SET kind = ? WHERE id = ?', [kind, spaceId]);
  C.json(res, 201, { id: spaceId, name, kind, role: 'owner' });
}

async function switchSpace(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = String(req.params.id || '');
  const role = await roleFor(user.id, id);
  if (!role) return C.fail(res, 404, 'space_not_found');
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/fin_sid=([^;]+)/);
  if (!m) return C.fail(res, 401, 'unauthorized');
  await C.db.q('UPDATE fin_sessions SET space_id = ? WHERE token_hash = ?', [id, C.hashToken(decodeURIComponent(m[1]))]);
  C.json(res, 200, { active_space_id: id, role });
}

async function updateSpace(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const role = await roleFor(user.id, user.space_id);
  if (role !== 'owner' && role !== 'admin') return C.fail(res, 403, 'forbidden');
  const body = await C.readBody(req);
  const name = C.clean(body.name, 60);
  if (name.length < 2) return C.fail(res, 400, 'name_required');
  await C.db.q('UPDATE fin_spaces SET name = ? WHERE id = ?', [name, user.space_id]);
  C.json(res, 200, { id: user.space_id, name });
}

async function listMembers(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const role = await roleFor(user.id, user.space_id);
  const { rows } = await C.db.q(
    `SELECT m.user_id, m.role, m.created_at, u.name, u.email
       FROM fin_members m JOIN fin_users u ON u.id = m.user_id
      WHERE m.space_id = ?
      ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'member' THEN 2 ELSE 3 END, m.created_at ASC`,
    [user.space_id]
  );
  C.json(res, 200, { members: rows, role, can_manage: role === 'owner' || role === 'admin' });
}

async function addMember(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const role = await roleFor(user.id, user.space_id);
  if (role !== 'owner' && role !== 'admin') return C.fail(res, 403, 'forbidden');
  const body = await C.readBody(req);
  const email = String(body.email || '').trim().toLowerCase();
  const newRole = ROLES.includes(String(body.role)) ? String(body.role) : 'member';
  if (!C.isEmail(email)) return C.fail(res, 400, 'email_invalid');
  const { rows } = await C.db.q('SELECT id, name, email FROM fin_users WHERE lower(email) = ?', [email]);
  const target = rows[0];
  if (!target) return C.fail(res, 404, 'user_not_found');
  const existing = await roleFor(target.id, user.space_id);
  if (existing) return C.fail(res, 409, 'already_member');
  if (newRole === 'admin' && role !== 'owner') return C.fail(res, 403, 'forbidden');
  await C.db.q('INSERT INTO fin_members (space_id, user_id, role, created_at) VALUES (?,?,?,?)',
    [user.space_id, target.id, newRole, C.nowIso()]);
  C.json(res, 201, { user_id: target.id, name: target.name, email: target.email, role: newRole });
}

async function updateMember(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const role = await roleFor(user.id, user.space_id);
  if (role !== 'owner' && role !== 'admin') return C.fail(res, 403, 'forbidden');
  const targetId = String(req.params.userId || '');
  const body = await C.readBody(req);
  const newRole = String(body.role || '');
  if (!ROLES.includes(newRole)) return C.fail(res, 400, 'role_invalid');
  const targetRole = await roleFor(targetId, user.space_id);
  if (!targetRole) return C.fail(res, 404, 'member_not_found');
  if (targetRole === 'owner') return C.fail(res, 403, 'cannot_change_owner');
  if (role === 'admin' && (targetRole === 'admin' || newRole === 'admin')) return C.fail(res, 403, 'forbidden');
  await C.db.q('UPDATE fin_members SET role = ? WHERE space_id = ? AND user_id = ?', [newRole, user.space_id, targetId]);
  C.json(res, 200, { user_id: targetId, role: newRole });
}

async function removeMember(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const role = await roleFor(user.id, user.space_id);
  const targetId = String(req.params.userId || '');
  const targetRole = await roleFor(targetId, user.space_id);
  if (!targetRole) return C.fail(res, 404, 'member_not_found');
  if (targetRole === 'owner') return C.fail(res, 403, 'cannot_remove_owner');
  const selfLeave = targetId === user.id;
  if (!selfLeave && role !== 'owner' && role !== 'admin') return C.fail(res, 403, 'forbidden');
  if (!selfLeave && role === 'admin' && targetRole === 'admin') return C.fail(res, 403, 'forbidden');
  await C.db.q('DELETE FROM fin_members WHERE space_id = ? AND user_id = ?', [user.space_id, targetId]);
  if (selfLeave) {
    const { rows } = await C.db.q(
      "SELECT space_id FROM fin_members WHERE user_id = ? ORDER BY CASE role WHEN 'owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1",
      [user.id]
    );
    const next = rows[0] ? rows[0].space_id : null;
    const cookies = req.headers.cookie || '';
    const m = cookies.match(/fin_sid=([^;]+)/);
    if (m && next) await C.db.q('UPDATE fin_sessions SET space_id = ? WHERE token_hash = ?', [next, C.hashToken(decodeURIComponent(m[1]))]);
  }
  C.json(res, 200, { removed: targetId, left: selfLeave });
}

module.exports = { roleFor, listSpaces, createSpace, switchSpace, updateSpace, listMembers, addMember, updateMember, removeMember };
