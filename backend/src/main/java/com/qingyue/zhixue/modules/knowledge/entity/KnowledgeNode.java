package com.qingyue.zhixue.modules.knowledge.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 知识点节点（scripts/sql/schema.sql · knowledge_node；刷题与面试共用的受控两级树，结论 9/22）。
 * parent_id NULL=一级分类；严格两级；只停用不删除（结论 45，delete_flag 仅兜底）。
 * 表含生成列 parent_key（IFNULL(parent_id,0)，D3-11 同级唯一），实体不映射由数据库维护。
 */
@Data
@TableName("knowledge_node")
public class KnowledgeNode {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 所属学科 → subject.id */
    private Long subjectId;

    /** 父节点；NULL=一级分类，非 NULL=二级知识点（严格两级） */
    private Long parentId;

    private String name;

    private Integer sortOrder;

    /** 状态：1 启用 / 0 停用（停用不参与新录入，不影响历史） */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：不开放删除入口，仅兜底（30012） */
    @TableLogic
    private Long deleteFlag;
}
