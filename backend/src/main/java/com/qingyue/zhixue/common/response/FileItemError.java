package com.qingyue.zhixue.common.response;

/** 导入行级错误（04 §2.3 fileErrors：[{ row, field, reason }]，row 从 1 起） */
public record FileItemError(int row, String field, String reason) {
}
