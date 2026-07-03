-- ============================================
-- V3__add_indexes.sql
-- 添加常用查询索引
-- ============================================

-- 车辆状态查询索引
CREATE INDEX idx_vehicle_status ON vehicle(status);

-- 车辆位置查询索引
CREATE INDEX idx_vehicle_location ON vehicle(latitude, longitude);

-- 任务状态查询索引
CREATE INDEX idx_task_status ON dispatch_task(status);

-- 任务车辆关联索引
CREATE INDEX idx_task_vehicle ON dispatch_task(vehicle_id);

-- 告警状态查询索引
CREATE INDEX idx_alert_status ON fault_alert(status);

-- 告警车辆关联索引
CREATE INDEX idx_alert_vehicle ON fault_alert(vehicle_id);

-- 工单状态查询索引
CREATE INDEX idx_workorder_status ON work_order(status);

-- 工单分配人索引
CREATE INDEX idx_workorder_assignee ON work_order(assignee_id);

-- 轨迹记录时间索引
CREATE INDEX idx_track_time ON vehicle_track(recorded_at);

-- 轨迹车辆关联索引
CREATE INDEX idx_track_vehicle ON vehicle_track(vehicle_id);

-- 维护预测车辆关联索引
CREATE INDEX idx_prediction_vehicle ON maintenance_prediction(vehicle_id);

-- 维护预测状态索引
CREATE INDEX idx_prediction_status ON maintenance_prediction(status);

-- 协作事件时间索引
CREATE INDEX idx_event_time ON collaboration_event(created_at);

-- AI对话用户索引
CREATE INDEX idx_conversation_user ON ai_conversation(user_id);

-- AI消息对话索引
CREATE INDEX idx_message_conversation ON ai_message(conversation_id);
