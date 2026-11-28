package com.qingyue.zhixue.modules.system.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.PermissionNode;
import com.qingyue.zhixue.modules.system.dto.PermissionTreeResult;
import com.qingyue.zhixue.modules.system.dto.RoleCreateRequest;
import com.qingyue.zhixue.modules.system.dto.RoleView;
import com.qingyue.zhixue.modules.system.dto.SavePermissionsRequest;
import com.qingyue.zhixue.modules.system.entity.AdminUser;
import com.qingyue.zhixue.modules.system.entity.Permission;
import com.qingyue.zhixue.modules.system.entity.Role;
import com.qingyue.zhixue.modules.system.entity.RolePermission;
import com.qingyue.zhixue.modules.system.mapper.AdminUserMapper;
import com.qingyue.zhixue.modules.system.mapper.PermissionMapper;
import com.qingyue.zhixue.modules.system.mapper.RoleMapper;
import com.qingyue.zhixue.modules.system.mapper.RolePermissionMapper;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 角色与权限树（A-L01~A-L05，仅超管可操作，鉴权在控制器层）：
 * 预置角色不可删；超管角色权限不可编辑；权限分配为全量覆盖（物理删旧插新，单事务）。
 */
@Service
@RequiredArgsConstructor
public class RoleService {

    public static final String SUPER_ADMIN_CODE = "super_admin";

    private final RoleMapper roleMapper;
    private final PermissionMapper permissionMapper;
    private final RolePermissionMapper rolePermissionMapper;
    private final AdminUserMapper adminUserMapper;
    private final TokenSessionStore sessionStore;

    /** A-L01 角色卡片：用户数 / 权限项数 / 权限分组标签 */
    public List<RoleView> list() {
        List<Role> roles = roleMapper.selectList(
                new LambdaQueryWrapper<Role>().orderByAsc(Role::getId));
        List<Permission> permissions = permissionMapper.selectList(
                new LambdaQueryWrapper<Permission>().orderByAsc(Permission::getSortOrder));
        Map<Long, Long> userCounts = adminUserMapper.countByRole().stream().collect(
                Collectors.toMap(
                        row -> ((Number) row.get("roleId")).longValue(),
                        row -> ((Number) row.get("userCount")).longValue()));
        Map<Long, List<Permission>> permByRole = rolePermissionMapper.selectList(null).stream()
                .collect(Collectors.groupingBy(RolePermission::getRoleId,
                        Collectors.mapping(rp -> findByPermissionId(permissions, rp.getPermissionId()),
                                Collectors.toList())));
        return roles.stream().map(role -> {
            List<Permission> perms = permByRole.getOrDefault(role.getId(), List.of());
            List<String> groups = perms.stream()
                    .map(p -> groupName(permissions, p))
                    .distinct()
                    .toList();
            return new RoleView(role.getId(), role.getName(), role.getCode(), role.getDescription(),
                    role.getIsPreset(),
                    userCounts.getOrDefault(role.getId(), 0L),
                    perms.size(), groups);
        }).toList();
    }

    /** A-L02 新增角色（code 唯一 → 30001） */
    @OperationLog(action = OperationActions.CREATE, targetType = "role",
            targetName = "#request.name", detail = "'编码：' + #request.code")
    public RoleView create(RoleCreateRequest request) {
        Long exist = roleMapper.selectCount(
                new LambdaQueryWrapper<Role>().eq(Role::getCode, request.getCode()));
        if (exist > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "角色编码已存在：" + request.getCode());
        }
        Role role = new Role();
        role.setName(request.getName().trim());
        role.setCode(request.getCode().trim());
        role.setDescription(request.getDescription());
        role.setIsPreset(0);
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        role.setCreatedAt(now);
        role.setUpdatedAt(now);
        roleMapper.insert(role);
        return new RoleView(role.getId(), role.getName(), role.getCode(), role.getDescription(),
                role.getIsPreset(), 0, 0, List.of());
    }

    /** A-L03 删除角色：有用户 → 30003；预置角色 → 30004；关联权限行物理清理；返回角色名供日志 */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "role", targetName = "#result")
    public String delete(Long id) {
        Role role = requireRole(id);
        if (role.getIsPreset() != null && role.getIsPreset() == 1) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "预置角色不可删除");
        }
        Long userCount = adminUserMapper.selectCount(
                new LambdaQueryWrapper<AdminUser>().eq(AdminUser::getRoleId, id));
        if (userCount > 0) {
            throw new BizException(ErrorCode.ROLE_HAS_USERS);
        }
        roleMapper.softDeleteById(id);
        rolePermissionMapper.delete(
                new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, id));
        return role.getName();
    }

    /** A-L04 权限树全量 + 指定角色已勾选的操作点 */
    public PermissionTreeResult permissionTree(Long roleId) {
        List<Permission> permissions = permissionMapper.selectList(
                new LambdaQueryWrapper<Permission>().orderByAsc(Permission::getSortOrder));
        List<PermissionNode> tree = permissions.stream()
                .filter(p -> p.getType() == Permission.TYPE_GROUP)
                .map(group -> new PermissionNode(group.getId(), group.getName(), group.getCode(),
                        group.getType(),
                        permissions.stream()
                                .filter(p -> p.getType() == Permission.TYPE_ACTION
                                        && group.getId().equals(p.getParentId()))
                                .map(p -> new PermissionNode(p.getId(), p.getName(), p.getCode(),
                                        p.getType(), null))
                                .toList()))
                .toList();
        List<Long> checkedIds = roleId == null ? List.of() : rolePermissionMapper.selectList(
                        new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, roleId))
                .stream().map(RolePermission::getPermissionId).toList();
        return new PermissionTreeResult(tree, checkedIds);
    }

    /** A-L05 全量覆盖角色权限；超管角色不可编辑 → 30004 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "role",
            targetName = "'角色 ' + #roleId", detail = "'全量覆盖 ' + #request.permissionIds.size() + ' 个权限项'")
    public void savePermissions(Long roleId, SavePermissionsRequest request) {
        Role role = requireRole(roleId);
        if (SUPER_ADMIN_CODE.equals(role.getCode())) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "超级管理员角色权限不可修改");
        }
        List<Long> requestedIds = request.getPermissionIds() == null
                ? List.of() : request.getPermissionIds().stream().distinct().toList();
        // 仅接受操作点（组节点由前端树控制，后端兜底过滤）
        List<Long> actionIds = requestedIds.isEmpty() ? List.of()
                : permissionMapper.selectBatchIds(requestedIds).stream()
                        .filter(p -> p.getType() == Permission.TYPE_ACTION)
                        .map(Permission::getId)
                        .toList();
        rolePermissionMapper.delete(
                new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, roleId));
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        for (Long permissionId : actionIds) {
            RolePermission rp = new RolePermission();
            rp.setRoleId(roleId);
            rp.setPermissionId(permissionId);
            rp.setCreatedAt(now);
            rolePermissionMapper.insert(rp);
        }
        // 权限变更即时生效（结论 85 同类口径）：该角色启用账号的旧令牌全部失效，
        // 前端下次请求收到 401 后回登录页，重新登录签发最新权限码快照。
        List<Long> affectedUserIds = adminUserMapper.selectList(
                        new LambdaQueryWrapper<AdminUser>()
                                .eq(AdminUser::getRoleId, roleId)
                                .eq(AdminUser::getStatus, 1))
                .stream().map(AdminUser::getId).toList();
        for (Long affectedUserId : affectedUserIds) {
            sessionStore.invalidateUser(LoginUser.Domain.ADMIN, affectedUserId);
        }
    }

    /** 登录签发 access claims 用：角色权限码集合 */
    public Set<String> getPermissionCodes(Long roleId) {
        if (roleId == null) {
            return Set.of();
        }
        List<Long> permissionIds = rolePermissionMapper.selectList(
                        new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, roleId))
                .stream().map(RolePermission::getPermissionId).toList();
        if (permissionIds.isEmpty()) {
            return Set.of();
        }
        return permissionMapper.selectBatchIds(permissionIds).stream()
                .map(Permission::getCode)
                .collect(Collectors.toSet());
    }

    public String getRoleCode(Long roleId) {
        Role role = roleId == null ? null : roleMapper.selectById(roleId);
        return role == null ? null : role.getCode();
    }

    /** 超管角色 id（防提权校验用） */
    public Long getSuperAdminRoleId() {
        Role role = roleMapper.selectOne(
                new LambdaQueryWrapper<Role>().eq(Role::getCode, SUPER_ADMIN_CODE));
        return role == null ? null : role.getId();
    }

    private Role requireRole(Long id) {
        Role role = roleMapper.selectById(id);
        if (role == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "角色不存在");
        }
        return role;
    }

    private Permission findByPermissionId(List<Permission> permissions, Long id) {
        return permissions.stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .orElse(null);
    }

    private String groupName(List<Permission> permissions, Permission action) {
        if (action == null || action.getParentId() == null) {
            return "";
        }
        return permissions.stream()
                .filter(p -> p.getId().equals(action.getParentId()))
                .findFirst()
                .map(Permission::getName)
                .orElse("");
    }
}