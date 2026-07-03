package com.claw.common;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PageResultTest {

    @Test
    void constructor_calculatesTotalPages() {
        List<String> data = Arrays.asList("a", "b", "c");
        PageResult<String> result = new PageResult<>(data, 10L, 1, 3);
        assertEquals(4, result.getTotalPages());
    }

    @Test
    void constructor_exactDivision() {
        List<String> data = Arrays.asList("a", "b", "c");
        PageResult<String> result = new PageResult<>(data, 9L, 1, 3);
        assertEquals(3, result.getTotalPages());
    }

    @Test
    void getList_returnsData() {
        List<String> data = Arrays.asList("x", "y");
        PageResult<String> result = new PageResult<>(data, 2L, 1, 10);
        assertEquals(data, result.getList());
    }

    @Test
    void getTotal_returnsTotal() {
        PageResult<String> result = new PageResult<>(Collections.emptyList(), 100L, 1, 10);
        assertEquals(100L, result.getTotal());
    }

    @Test
    void getPage_returnsPage() {
        PageResult<String> result = new PageResult<>(Collections.emptyList(), 100L, 5, 10);
        assertEquals(5, result.getPage());
    }

    @Test
    void getSize_returnsSize() {
        PageResult<String> result = new PageResult<>(Collections.emptyList(), 100L, 1, 20);
        assertEquals(20, result.getSize());
    }

    @Test
    void equals_sameValues() {
        List<String> data = Arrays.asList("a");
        PageResult<String> r1 = new PageResult<>(data, 10L, 1, 5);
        PageResult<String> r2 = new PageResult<>(data, 10L, 1, 5);
        assertEquals(r1, r2);
        assertEquals(r1.hashCode(), r2.hashCode());
    }

    @Test
    void equals_differentValues() {
        PageResult<String> r1 = new PageResult<>(Collections.emptyList(), 10L, 1, 5);
        PageResult<String> r2 = new PageResult<>(Collections.emptyList(), 20L, 1, 5);
        assertNotEquals(r1, r2);
    }

    @Test
    void setList_updatesList() {
        PageResult<String> result = new PageResult<>(Collections.emptyList(), 10L, 1, 5);
        List<String> newData = Arrays.asList("new");
        result.setList(newData);
        assertEquals(newData, result.getList());
    }

    @Test
    void toString_containsFields() {
        PageResult<String> result = new PageResult<>(Arrays.asList("a"), 10L, 1, 5);
        String str = result.toString();
        assertTrue(str.contains("total=10"));
        assertTrue(str.contains("page=1"));
        assertTrue(str.contains("size=5"));
    }
}
