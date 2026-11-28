package com.qingyue.zhixue.modules.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 权限树节点（scripts/sql/schema.sql · permission；13 组 46 项字典，不开放删除入口） */
@Data
@TableName("permission")
public class Permission {

    /** 类型：组（菜单级） */
    public static final int TYPE_GROUP = 1;
    /** 类型：操作点 */
    public static final int TYPE_ACTION = 2;

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 父节点；NULL=组节点（两层级） */
    private Long parentId;

    /** 组名/权限点名 */
    private String name;

    /** 权限编码（如 question:view） */
    private String code;

    /** 类型：1 组 / 2 操作点 */
    private Integer type;

    private Integer sortOrder;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：不开放删除入口，仅兜底 */
    @TableLogic
    private Long deleteFlag;
}