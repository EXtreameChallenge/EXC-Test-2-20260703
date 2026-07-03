package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.claw.entity.DispatchTask;
import com.claw.entity.FaultAlert;
import com.claw.entity.MaintenancePrediction;
import com.claw.entity.Vehicle;
import com.claw.entity.WorkOrder;
import com.claw.mapper.DispatchTaskMapper;
import com.claw.mapper.FaultAlertMapper;
import com.claw.mapper.MaintenancePredictionMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.mapper.WorkOrderMapper;
import com.fasterxml.jackson.core.FormatSchema;
import com.fasterxml.jackson.dataformat.csv.CsvMapper;
import com.fasterxml.jackson.dataformat.csv.CsvSchema;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.springframework.stereotype.Service;

@Service
public class DataExportService {
    private static final int BATCH_SIZE = 1000;
    private static final int MAX_EXPORT_ROWS = 10000;

    private final VehicleMapper vehicleMapper;
    private final DispatchTaskMapper taskMapper;
    private final FaultAlertMapper alertMapper;
    private final WorkOrderMapper workOrderMapper;
    private final MaintenancePredictionMapper predictionMapper;

    public byte[] exportVehiclesCsv() {
        List<Vehicle> vehicles = this.selectAllBatched(this.vehicleMapper, Vehicle.class);
        return this.generateCsv(vehicles, Vehicle.class);
    }

    public byte[] exportTasksCsv() {
        List<DispatchTask> tasks = this.selectAllBatched(this.taskMapper, DispatchTask.class);
        return this.generateCsv(tasks, DispatchTask.class);
    }

    public byte[] exportAlertsCsv() {
        List<FaultAlert> alerts = this.selectAllBatched(this.alertMapper, FaultAlert.class);
        return this.generateCsv(alerts, FaultAlert.class);
    }

    public byte[] exportWorkOrdersCsv() {
        List<WorkOrder> orders = this.selectAllBatched(this.workOrderMapper, WorkOrder.class);
        return this.generateCsv(orders, WorkOrder.class);
    }

    public byte[] exportPredictionsCsv() {
        List<MaintenancePrediction> predictions = this.selectAllBatched(this.predictionMapper, MaintenancePrediction.class);
        return this.generateCsv(predictions, MaintenancePrediction.class);
    }

    private <T> List<T> selectAllBatched(com.baomidou.mybatisplus.core.mapper.BaseMapper<T> mapper, Class<T> clazz) {
        long total = mapper.selectCount(null);
        if (total > MAX_EXPORT_ROWS) {
            throw new RuntimeException("导出数据量超过上限(" + MAX_EXPORT_ROWS + "条)，请缩小筛选范围");
        }
        List<T> all = new ArrayList<>((int) Math.min(total, MAX_EXPORT_ROWS));
        int page = 1;
        while (true) {
            Page<T> p = mapper.selectPage(new Page<>(page, BATCH_SIZE), null);
            List<T> records = p.getRecords();
            if (records == null || records.isEmpty()) break;
            all.addAll(records);
            if (all.size() >= total || records.size() < BATCH_SIZE) break;
            page++;
        }
        return all;
    }

    public byte[] exportAllAsZip() {
        // 安全修复：使用try-with-resources确保资源关闭
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             ZipOutputStream zos = new ZipOutputStream(baos)) {
            this.addToZip(zos, "vehicles.csv", this.exportVehiclesCsv());
            this.addToZip(zos, "tasks.csv", this.exportTasksCsv());
            this.addToZip(zos, "alerts.csv", this.exportAlertsCsv());
            this.addToZip(zos, "work_orders.csv", this.exportWorkOrdersCsv());
            this.addToZip(zos, "maintenance_predictions.csv", this.exportPredictionsCsv());
            return baos.toByteArray();
        }
        catch (Exception e) {
            throw new RuntimeException("\u5bfc\u51fa\u5931\u8d25: " + e.getMessage());
        }
    }

    private <T> byte[] generateCsv(List<T> data, Class<T> clazz) {
        try {
            CsvMapper csvMapper = new CsvMapper();
            CsvSchema schema = csvMapper.schemaFor(clazz).withHeader();
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            OutputStreamWriter writer = new OutputStreamWriter((OutputStream)baos, StandardCharsets.UTF_8);
            writer.write(65279);
            csvMapper.writer((FormatSchema)schema).writeValue((Writer)writer, data);
            writer.close();
            return baos.toByteArray();
        }
        catch (Exception e) {
            throw new RuntimeException("CSV\u751f\u6210\u5931\u8d25: " + e.getMessage());
        }
    }

    private void addToZip(ZipOutputStream zos, String fileName, byte[] data) throws Exception {
        ZipEntry entry = new ZipEntry(fileName);
        zos.putNextEntry(entry);
        zos.write(data);
        zos.closeEntry();
    }

    public DataExportService(VehicleMapper vehicleMapper, DispatchTaskMapper taskMapper, FaultAlertMapper alertMapper, WorkOrderMapper workOrderMapper, MaintenancePredictionMapper predictionMapper) {
        this.vehicleMapper = vehicleMapper;
        this.taskMapper = taskMapper;
        this.alertMapper = alertMapper;
        this.workOrderMapper = workOrderMapper;
        this.predictionMapper = predictionMapper;
    }
}
