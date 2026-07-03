package com.claw.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PageQueryTest {

    @Test
    void defaults_pageIsOne() {
        PageQuery query = new PageQuery();
        assertEquals(1, query.getPage());
    }

    @Test
    void defaults_sizeIsTwenty() {
        PageQuery query = new PageQuery();
        assertEquals(20, query.getSize());
    }

    @Test
    void getOffset_page1_returnsZero() {
        PageQuery query = new PageQuery();
        query.setPage(1);
        query.setSize(10);
        assertEquals(0, query.getOffset());
    }

    @Test
    void getOffset_page2_returnsSize() {
        PageQuery query = new PageQuery();
        query.setPage(2);
        query.setSize(10);
        assertEquals(10, query.getOffset());
    }

    @Test
    void getOffset_page3_returns2xSize() {
        PageQuery query = new PageQuery();
        query.setPage(3);
        query.setSize(15);
        assertEquals(30, query.getOffset());
    }

    @Test
    void setPage_updatesPage() {
        PageQuery query = new PageQuery();
        query.setPage(5);
        assertEquals(5, query.getPage());
    }

    @Test
    void setSize_updatesSize() {
        PageQuery query = new PageQuery();
        query.setSize(50);
        assertEquals(50, query.getSize());
    }

    @Test
    void equals_sameValues() {
        PageQuery q1 = new PageQuery();
        q1.setPage(1);
        q1.setSize(10);

        PageQuery q2 = new PageQuery();
        q2.setPage(1);
        q2.setSize(10);

        assertEquals(q1, q2);
        assertEquals(q1.hashCode(), q2.hashCode());
    }

    @Test
    void equals_differentValues() {
        PageQuery q1 = new PageQuery();
        q1.setPage(1);

        PageQuery q2 = new PageQuery();
        q2.setPage(2);

        assertNotEquals(q1, q2);
    }

    @Test
    void toString_containsFields() {
        PageQuery query = new PageQuery();
        String str = query.toString();
        assertTrue(str.contains("page=1"));
        assertTrue(str.contains("size=20"));
    }
}
