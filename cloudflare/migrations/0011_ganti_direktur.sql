-- Direktur bisa diganti dari panel selama masih ada direktur aktif lain. Yang terakhir tetap tidak bisa dicabut.
DROP TRIGGER IF EXISTS user_roles_guard_upd;
DROP TRIGGER IF EXISTS user_roles_guard_del;
CREATE TRIGGER IF NOT EXISTS user_roles_guard_upd BEFORE UPDATE ON user_roles FOR EACH ROW WHEN OLD.role = 'direktur' BEGIN SELECT RAISE(ABORT, 'Peran direktur tidak bisa dicabut dari aplikasi'); END;
CREATE TRIGGER IF NOT EXISTS user_roles_guard_del BEFORE DELETE ON user_roles FOR EACH ROW WHEN OLD.role = 'direktur' AND NOT EXISTS (SELECT 1 FROM user_roles r JOIN employees e ON e.id = r.employee_id WHERE r.role = 'direktur' AND r.project_id IS NULL AND e.aktif = 1 AND r.id <> OLD.id) BEGIN SELECT RAISE(ABORT, 'Peran direktur terakhir tidak bisa dicabut.'); END;
