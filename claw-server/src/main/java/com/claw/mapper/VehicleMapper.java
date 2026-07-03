package com.claw.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.claw.dto.response.VehicleDispatchSummaryResponse;
import com.claw.entity.Vehicle;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface VehicleMapper extends BaseMapper<Vehicle> {
    List<VehicleDispatchSummaryResponse> selectVehicleDispatchSummary();
}
