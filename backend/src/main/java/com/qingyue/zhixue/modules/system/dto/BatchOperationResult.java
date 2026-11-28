package com.qingyue.zhixue.modules.system.dto;

import java.util.List;

/** 批量操作部分成功语义（A-M04/A-M06）：成功数 + 逐条跳过原因 */
public record BatchOperationResult(int success, List<SkippedItem> skipped) {

    public record SkippedItem(Long id, String reason) {
    }
}