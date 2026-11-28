package com.qingyue.zhixue.common.util;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.response.PageResult;

import java.util.List;
import java.util.function.Function;

/**
 * 分页约定工具（04 §2.4）：page 从 1 起（默认 1）；
 * pageSize 默认 10、可选 10/20/50、上限 100。
 */
public final class PageUtils {

    public static final int DEFAULT_PAGE_SIZE = 10;
    public static final int MAX_PAGE_SIZE = 100;

    private PageUtils() {
    }

    public static <T> Page<T> toPage(Long page, Long pageSize) {
        long p = page == null || page < 1 ? 1 : page;
        long size = pageSize == null || pageSize < 1 ? DEFAULT_PAGE_SIZE : Math.min(pageSize, MAX_PAGE_SIZE);
        @SuppressWarnings({"unchecked", "rawtypes"})
        Page<T> mpPage = new Page<>(p, size);
        return mpPage;
    }

    /** MP 分页结果 → 统一 PageResult（Entity → View 由 mapper 函数转换） */
    public static <E, V> PageResult<V> toResult(Page<E> mpPage, Function<E, V> converter) {
        List<V> list = mpPage.getRecords().stream().map(converter).toList();
        return new PageResult<>(list, mpPage.getTotal(), mpPage.getCurrent(), mpPage.getSize());
    }
}