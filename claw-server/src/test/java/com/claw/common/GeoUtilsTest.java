package com.claw.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GeoUtilsTest {

    @Test
    void haversine_samePoint_returnsZero() {
        double distance = GeoUtils.haversine(39.9042, 116.4074, 39.9042, 116.4074);
        assertEquals(0.0, distance, 0.001);
    }

    @Test
    void haversine_knownDistance() {
        // Beijing to Shanghai approx 1068 km
        double distance = GeoUtils.haversine(39.9042, 116.4074, 31.2304, 121.4737);
        assertEquals(1068.0, distance / 1000.0, 10.0);
    }

    @Test
    void distanceKm_returnsKilometers() {
        double distanceKm = GeoUtils.distanceKm(39.9042, 116.4074, 31.2304, 121.4737);
        assertEquals(1068.0, distanceKm, 10.0);
    }

    @Test
    void haversine_symmetric() {
        double d1 = GeoUtils.haversine(39.9042, 116.4074, 31.2304, 121.4737);
        double d2 = GeoUtils.haversine(31.2304, 121.4737, 39.9042, 116.4074);
        assertEquals(d1, d2, 0.001);
    }

    @Test
    void haversine_oppositePoints() {
        // Nearly opposite points on earth - great circle distance is half circumference
        double distance = GeoUtils.haversine(0, 0, 0, 180);
        assertEquals(20015.0, distance / 1000.0, 100.0);
    }
}
