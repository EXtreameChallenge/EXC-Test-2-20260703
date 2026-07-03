package com.claw.service;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.entity.Vehicle;
import com.claw.mapper.VehicleMapper;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VehicleServiceTest {

    @Mock
    private VehicleMapper vehicleMapper;

    @Mock
    private WebSocketService webSocketService;

    @InjectMocks
    private VehicleService vehicleService;

    @Test
    void getAllVehicles_success() {
        // Arrange
        Vehicle v1 = new Vehicle();
        v1.setId("V001");
        v1.setName("Vehicle 1");
        v1.setStatus("standby");

        Vehicle v2 = new Vehicle();
        v2.setId("V002");
        v2.setName("Vehicle 2");
        v2.setStatus("delivering");

        when(vehicleMapper.selectList(null)).thenReturn(Arrays.asList(v1, v2));

        // Act
        List<Vehicle> vehicles = vehicleService.listAllVehicles();

        // Assert
        assertEquals(2, vehicles.size());
        assertEquals("V001", vehicles.get(0).getId());
        assertEquals("V002", vehicles.get(1).getId());
        verify(vehicleMapper).selectList(null);
    }

    @Test
    void getVehicleById_found() {
        // Arrange
        Vehicle vehicle = new Vehicle();
        vehicle.setId("V001");
        vehicle.setName("Test Vehicle");
        vehicle.setStatus("standby");

        when(vehicleMapper.selectById("V001")).thenReturn(vehicle);

        // Act
        Vehicle result = vehicleService.getVehicle("V001");

        // Assert
        assertNotNull(result);
        assertEquals("V001", result.getId());
        assertEquals("Test Vehicle", result.getName());
        assertEquals("standby", result.getStatus());
    }

    @Test
    void getVehicleById_notFound() {
        // Arrange
        when(vehicleMapper.selectById("NONEXISTENT")).thenReturn(null);

        // Act & Assert
        BusinessException exception = assertThrows(BusinessException.class,
                () -> vehicleService.getVehicle("NONEXISTENT"));
        assertEquals(ErrorCode.NOT_FOUND, exception.getErrorCode());
    }

    @Test
    void updateVehicleStatus_validTransition() {
        // Arrange - standby -> delivering is a valid transition
        Vehicle vehicle = new Vehicle();
        vehicle.setId("V001");
        vehicle.setStatus("standby");

        when(vehicleMapper.selectById("V001")).thenReturn(vehicle);
        when(vehicleMapper.updateById(any(Vehicle.class))).thenReturn(1);

        // Act
        vehicleService.updateVehicleStatus("V001", "delivering");

        // Assert
        verify(vehicleMapper).updateById(argThat(v -> {
            Vehicle updated = (Vehicle) v;
            return "delivering".equals(updated.getStatus())
                    && updated.getLastUpdate() != null;
        }));
        verify(webSocketService).broadcastVehicleUpdate("V001", "delivering");
    }

    @Test
    void updateVehicleStatus_invalidTransition() {
        // Arrange - delivering only allows: standby, fault
        // delivering -> charging is NOT in the allowed transitions, so it should throw
        Vehicle vehicle = new Vehicle();
        vehicle.setId("V001");
        vehicle.setStatus("delivering");

        when(vehicleMapper.selectById("V001")).thenReturn(vehicle);

        // Act & Assert
        BusinessException exception = assertThrows(BusinessException.class,
                () -> vehicleService.updateVehicleStatus("V001", "charging"));
        assertEquals(ErrorCode.VEHICLE_FAULT, exception.getErrorCode());

        verify(vehicleMapper, never()).updateById(any());
        verify(webSocketService, never()).broadcastVehicleUpdate(any(), any());
    }
}
