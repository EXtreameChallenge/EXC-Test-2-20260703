-- ============================================
-- V5__seed_all_roles.sql
-- 补种缺失的 viewer 和 driver 角色
-- ============================================

-- 观察者角色（只能查看数据）
INSERT INTO sys_role (id, role_key, role_name, description, status)
VALUES (3, 'viewer', '观察者', '只能查看数据和运营分析', 1)
ON DUPLICATE KEY UPDATE role_name='观察者';

-- 驾驶员角色（车辆操作）
INSERT INTO sys_role (id, role_key, role_name, description, status)
VALUES (4, 'driver', '驾驶员', '车辆操作与状态查看', 1)
ON DUPLICATE KEY UPDATE role_name='驾驶员';

-- 观察者权限：查看状态 + 运营分析
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(3, 10)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);

-- 驾驶员权限：车辆管理 + 告警查看
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(4, 1), (4, 3)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);
