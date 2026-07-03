-- H2 test schema adapted from V1__init_schema.sql

CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(200) NOT NULL,
    name VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(20),
    avatar VARCHAR(500),
    status INT DEFAULT 1,
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sys_role (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_key VARCHAR(50) NOT NULL UNIQUE,
    role_name VARCHAR(100) NOT NULL,
    description VARCHAR(200),
    status INT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_user_role (
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS sys_permission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    permission_key VARCHAR(100) NOT NULL UNIQUE,
    permission_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    status INT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sys_role_permission (
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS sys_operation_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT,
    username VARCHAR(50),
    operation VARCHAR(200),
    method VARCHAR(200),
    params TEXT,
    ip VARCHAR(50),
    duration INT,
    status TINYINT DEFAULT 1,
    error_msg TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicle (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    model VARCHAR(100),
    type VARCHAR(50),
    status VARCHAR(50) DEFAULT 'standby',
    battery DECIMAL(5,2),
    mileage DECIMAL(10,2),
    location VARCHAR(200),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    last_update DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dispatch_task (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200),
    status VARCHAR(50) DEFAULT 'pending',
    destination VARCHAR(200),
    cargo_type VARCHAR(100),
    vehicle_id VARCHAR(50),
    priority VARCHAR(20) DEFAULT 'normal',
    execute_time DATETIME,
    completed_time DATETIME,
    creator_id BIGINT,
    origin_lat DECIMAL(10,6),
    origin_lng DECIMAL(10,6),
    dest_lat DECIMAL(10,6),
    dest_lng DECIMAL(10,6),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fault_alert (
    id VARCHAR(50) PRIMARY KEY,
    level VARCHAR(20),
    message TEXT,
    vehicle_id VARCHAR(50),
    status VARCHAR(50) DEFAULT 'active',
    confirmed_by BIGINT,
    confirmed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS work_order (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(200),
    status VARCHAR(50) DEFAULT 'open',
    priority VARCHAR(20) DEFAULT 'normal',
    vehicle_id VARCHAR(50),
    alert_id VARCHAR(50),
    assignee_id BIGINT,
    description TEXT,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicle_track (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id VARCHAR(50),
    battery DECIMAL(5,2),
    speed DECIMAL(6,2),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    heading DECIMAL(5,2),
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS geofence (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    type VARCHAR(50),
    boundary TEXT,
    rules TEXT,
    status INT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS charging_station (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    latitude DECIMAL(10,6),
    longitude DECIMAL(10,6),
    total_slots INT,
    available_slots INT,
    power_kw DECIMAL(6,2),
    queue_count INT DEFAULT 0,
    status INT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS maintenance_prediction (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id VARCHAR(50),
    component VARCHAR(100),
    health_score DECIMAL(5,2),
    predicted_failure_date DATE,
    recommendation TEXT,
    status VARCHAR(50) DEFAULT 'normal',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS collaboration_event (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(50),
    source_user_id BIGINT,
    target_user_id BIGINT,
    source_device VARCHAR(50),
    payload TEXT,
    read_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_conversation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT,
    title VARCHAR(200),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_message (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    conversation_id BIGINT,
    role VARCHAR(20),
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS company_info (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    address VARCHAR(200),
    contact VARCHAR(100),
    fleet_size INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 默认角色数据
INSERT INTO sys_role (id, role_key, role_name, description, status) VALUES (1, 'admin', '管理员', '系统管理员，拥有所有权限', 1);
INSERT INTO sys_role (id, role_key, role_name, description, status) VALUES (2, 'operator', '操作员', '运营操作人员', 1);
INSERT INTO sys_role (id, role_key, role_name, description, status) VALUES (3, 'viewer', '观察者', '只读用户', 1);
INSERT INTO sys_role (id, role_key, role_name, description, status) VALUES (4, 'driver', '驾驶员', '车辆操作与状态查看', 1);

-- 权限定义
INSERT INTO sys_permission (id, permission_key, permission_name, description) VALUES
(1,  'PERM_vehicle:manage',   '车辆管理', '车辆增删改查'),
(2,  'PERM_task:manage',      '任务管理', '调度任务管理'),
(3,  'PERM_alert:manage',     '告警管理', '告警管理'),
(4,  'PERM_workorder:manage', '工单管理', '工单管理'),
(5,  'PERM_user:manage',      '用户管理', '用户管理'),
(6,  'PERM_system:config',    '系统配置', '系统配置'),
(7,  'PERM_task:dispatch',    '任务调度', '调度任务分配与执行'),
(8,  'PERM_fleet:manage',     '车队管理', '车队与地理围栏管理'),
(9,  'PERM_energy:manage',    '能源管理', '充电站与能耗管理'),
(10, 'PERM_analytics:view',   '运营分析', '数据报表与导出'),
(11, 'PERM_fault:manage',     '故障管理', '故障工单与维护预测'),
(12, 'PERM_system:settings',  '系统设置', '系统配置与角色管理'),
(13, 'PERM_ai:chat',          'AI对话', 'AI智能对话');

-- 管理员拥有全部权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6),
(1, 7), (1, 8), (1, 9), (1, 10), (1, 11), (1, 12), (1, 13);

-- 操作员权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(2, 1), (2, 2), (2, 7), (2, 8), (2, 9), (2, 10), (2, 11), (2, 12), (2, 13);

-- 观察者权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(3, 10);

-- 驾驶员权限
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(4, 1), (4, 3);

-- 管理员用户 (密码: admin123, BCrypt 加密)
INSERT INTO sys_user (id, username, password, name, phone, status)
VALUES (1, 'admin', '$2b$10$B1Iy0WZa5oeHl1Qxf74Wq.bggfk24V1u7a30zgMJMfmucTbUAoJ.6', '管理员', '13800000000', 1);

-- 管理员角色绑定
INSERT INTO sys_user_role (user_id, role_id) VALUES (1, 1);

-- 示例车辆数据（青岛西海岸新区）
INSERT INTO vehicle (id, name, model, type, status, battery, mileage, location, latitude, longitude) VALUES
('V-001', '配送车-01', 'DM-A1', '小型', 'standby', 87.00, 12847.50, '唐岛湾公园充电站', 35.946000, 120.197000),
('V-002', '配送车-02', 'DM-A1', '小型', 'standby', 92.00, 11234.00, '香江路商圈配送站', 35.973000, 120.161000),
('V-003', '配送车-03', 'DM-B2', '中型', 'delivering', 64.00, 15678.30, '薛家岛充电中心', 35.962000, 120.240000),
('V-004', '配送车-04', 'DM-A1', '小型', 'charging', 12.00, 9876.00, '青岛理工大学', 36.002000, 120.134000),
('V-005', '配送车-05', 'DM-A1', '小型', 'standby', 71.00, 13456.80, '万达广场东门', 35.952000, 120.181000);

-- 路线追踪表
CREATE TABLE IF NOT EXISTS task_route (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id VARCHAR(50) NOT NULL,
    start_lat DECIMAL(10,6) NOT NULL,
    start_lng DECIMAL(10,6) NOT NULL,
    start_name VARCHAR(200),
    end_lat DECIMAL(10,6) NOT NULL,
    end_lng DECIMAL(10,6) NOT NULL,
    end_name VARCHAR(200),
    waypoints TEXT,
    total_distance_m INT,
    estimated_duration_s INT,
    progress_pct INT DEFAULT 0,
    current_lat DECIMAL(10,6),
    current_lng DECIMAL(10,6),
    status VARCHAR(20) DEFAULT 'planned',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
