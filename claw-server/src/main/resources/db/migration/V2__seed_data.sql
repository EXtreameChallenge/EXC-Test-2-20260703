-- ============================================
-- V2__seed_data.sql
-- 初始数据
-- ============================================

-- 管理员角色
INSERT INTO sys_role (id, role_key, role_name, description, status)
VALUES (1, 'admin', '系统管理员', '拥有全部权限', 1)
ON DUPLICATE KEY UPDATE role_name='系统管理员';

-- 普通操作员角色
INSERT INTO sys_role (id, role_key, role_name, description, status)
VALUES (2, 'operator', '操作员', '普通操作员', 1)
ON DUPLICATE KEY UPDATE role_name='操作员';

-- 权限定义
INSERT INTO sys_permission (id, permission_key, permission_name, description) VALUES
(1, 'PERM_vehicle:manage', '车辆管理', '车辆增删改查'),
(2, 'PERM_task:manage', '任务管理', '调度任务管理'),
(3, 'PERM_alert:manage', '告警管理', '告警管理'),
(4, 'PERM_workorder:manage', '工单管理', '工单管理'),
(5, 'PERM_user:manage', '用户管理', '用户管理'),
(6, 'PERM_system:config', '系统配置', '系统配置')
ON DUPLICATE KEY UPDATE permission_name=VALUES(permission_name), description=VALUES(description);

-- 管理员拥有全部权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);

-- 操作员拥有车辆和任务权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(2, 1), (2, 2)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);

-- 管理员用户 (密码: admin123, BCrypt 加密)
INSERT INTO sys_user (id, username, password, name, phone, status)
VALUES (1, 'admin', '$2b$10$B1Iy0WZa5oeHl1Qxf74Wq.bggfk24V1u7a30zgMJMfmucTbUAoJ.6', '管理员', '13800000000', 1)
ON DUPLICATE KEY UPDATE password=VALUES(password);

-- 管理员角色绑定
INSERT INTO sys_user_role (user_id, role_id) VALUES (1, 1)
ON DUPLICATE KEY UPDATE user_id=VALUES(user_id);

-- 示例车辆数据
INSERT INTO vehicle (id, name, model, type, status, battery, mileage, location, latitude, longitude) VALUES
('V-001', '配送车-01', 'DM-A1', '小型', 'standby', 87.00, 12847.50, '唐岛湾公园充电站', 35.946000, 120.197000),
('V-002', '配送车-02', 'DM-A1', '小型', 'standby', 92.00, 11234.00, '香江路商圈配送站', 35.973000, 120.161000),
('V-003', '配送车-03', 'DM-B2', '中型', 'delivering', 64.00, 15678.30, '薛家岛充电中心', 35.962000, 120.240000),
('V-004', '配送车-04', 'DM-A1', '小型', 'charging', 12.00, 9876.00, '青岛理工大学', 36.002000, 120.134000),
('V-005', '配送车-05', 'DM-A1', '小型', 'standby', 71.00, 13456.80, '万达广场东门', 35.952000, 120.181000),
('V-006', '配送车-06', 'DM-B2', '中型', 'standby', 55.00, 16789.00, '长江路街道办事处', 35.964000, 120.185000),
('V-007', '配送车-07', 'DM-A1', '小型', 'standby', 76.00, 10543.20, '灵山卫公交枢纽', 35.992000, 120.152000),
('V-008', '配送车-08', 'DM-A1', '小型', 'fault', 41.00, 18234.00, '利群商厦停车场', 35.965000, 120.176000)
ON DUPLICATE KEY UPDATE name=VALUES(name);
