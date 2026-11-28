package com.qingyue.zhixue.modules.system.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.AdminUserCreateRequest;
import com.qingyue.zhixue.modules.system.dto.AdminUserDetail;
import com.qingyue.zhixue.modules.system.dto.AdminUserUpdateRequest;
import com.qingyue.zhixue.modules.system.dto.AdminUserView;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import com.qingyue.zhixue.modules.system.dto.BatchStatusRequest;
import com.qingyue.zhixue.modules.system.dto.ResetPasswordResult;
import com.qingyue.zhixue.modules.system.entity.AdminUser;
import com.qingyue.zhixue.modules.system.mapper.AdminUserMapper;
import com.qingyue.zhixue.modules.system.mapper.RoleMapper;
import com.qingyue.zhixue.security.CurrentUserContext;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 后台用户管理（A-M01~A-M08，权限码在控制器层校验）：
 * 用户名/手机号唯一（30001/30002）；内置超管不可改角色、不可删、不可重置密码（30004 防提权）；
 * 不可删除当前登录人自身；禁用/删除/重置密码后该账号全部令牌即时失效（结论 85）。
 */
@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final AdminUserMapper adminUserMapper;
    private final RoleMapper roleMapper;
    private final RoleService roleService;
    private final OperationLogService operationLogService;
    private final PasswordEncoder passwordEncoder;
    private final TokenSessionStore sessionStore;

    /** A-M07 重置密码用的应用配置默认密码（不落 system_setting，照云枢 Q9 口径） */
    @Value("${app.default-password}")
    private String defaultPassword;

    public PageResult<AdminUserView> page(String keyword, Long roleId, Integer status,
                                          Long page, Long pageSize) {
        LambdaQueryWrapper<AdminUser> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(AdminUser::getUsername, kw)
                    .or().like(AdminUser::getMobile, kw));
        }
        if (roleId != null) {
            wrapper.eq(AdminUser::getRoleId, roleId);
        }
        if (status != null) {
            wrapper.eq(AdminUser::getStatus, status);
        }
        wrapper.orderByAsc(AdminUser::getId);
        Page<AdminUser> mpPage = adminUserMapper.selectPage(PageUtils.toPage(page, pageSize), wrapper);
        Map<Long, com.qingyue.zhixue.modules.system.entity.Role> roleMap = loadRoleMap();
        return PageUtils.toResult(mpPage, user -> toView(user, roleMap));
    }

    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "user",
            targetName = "#request.username", detail = "'角色 id：' + #request.roleId")
    public AdminUserView create(AdminUserCreateRequest request) {
        String username = request.getUsername().trim();
        if (adminUserMapper.selectCount(new LambdaQueryWrapper<AdminUser>()
                .eq(AdminUser::getUsername, username)) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "用户名已存在：" + username);
        }
        String mobile = normalizeMobile(request.getMobile());
        if (mobile != null && adminUserMapper.selectCount(new LambdaQueryWrapper<AdminUser>()
                .eq(AdminUser::getMobile, mobile)) > 0) {
            throw new BizException(ErrorCode.ADMIN_MOBILE_TAKEN);
        }
        // 防提权：不允许创建超管角色账号（30004；下拉不含超管 + 服务端双重校验）
        Long superAdminRoleId = roleService.getSuperAdminRoleId();
        if (superAdminRoleId != null && superAdminRoleId.equals(request.getRoleId())) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "不可创建超级管理员账号");
        }
        if (roleMapper.selectById(request.getRoleId()) == null) {
            throw new BizException(ErrorCode.PARAM_INVALID, "所选角色不存在");
        }
        AdminUser user = new AdminUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setMobile(mobile);
        user.setEmail(request.getEmail());
        user.setRoleId(request.getRoleId());
        user.setStatus(request.getStatus() == null ? 1 : request.getStatus());
        user.setIsBuiltin(0);
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        adminUserMapper.insert(user);
        return toView(user, loadRoleMap());
    }

    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "user", targetName = "#id")
    public AdminUserView update(Long id, AdminUserUpdateRequest request) {
        AdminUser user = requireUser(id);
        String mobile = normalizeMobile(request.getMobile());
        if (mobile != null && adminUserMapper.selectCount(new LambdaQueryWrapper<AdminUser>()
                .eq(AdminUser::getMobile, mobile)
                .ne(AdminUser::getId, id)) > 0) {
            throw new BizException(ErrorCode.ADMIN_MOBILE_TAKEN);
        }
        Long newRoleId = request.getRoleId();
        boolean roleChanged = newRoleId != null && !newRoleId.equals(user.getRoleId());
        if (roleChanged && user.getIsBuiltin() != null && user.getIsBuiltin() == 1) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "内置超级管理员角色只读");
        }
        if (roleChanged) {
            Long superAdminRoleId = roleService.getSuperAdminRoleId();
            if (superAdminRoleId != null && superAdminRoleId.equals(newRoleId)) {
                throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "不可切换为超级管理员角色");
            }
            if (roleMapper.selectById(newRoleId) == null) {
                throw new BizException(ErrorCode.PARAM_INVALID, "所选角色不存在");
            }
        }
        boolean disable = request.getStatus() != null && request.getStatus() == 0
                && user.getStatus() != null && user.getStatus() != 0;
        com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<AdminUser> wrapper =
                new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<AdminUser>()
                        .eq(AdminUser::getId, id)
                        .set(AdminUser::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC));
        if (mobile != null) {
            wrapper.set(AdminUser::getMobile, mobile);
        }
        if (request.getEmail() != null) {
            wrapper.set(AdminUser::getEmail, request.getEmail());
        }
        if (roleChanged) {
            wrapper.set(AdminUser::getRoleId, newRoleId);
        }
        if (request.getStatus() != null) {
            if (request.getStatus() != 0 && request.getStatus() != 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
            }
            wrapper.set(AdminUser::getStatus, request.getStatus());
        }
        adminUserMapper.update(null, wrapper);
        // 禁用后会话即时失效（结论 85）
        if (disable) {
            sessionStore.invalidateUser(LoginUser.Domain.ADMIN, id);
        }
        return toView(requireUser(id), loadRoleMap());
    }

    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "user",
            targetName = "'后台账号批量'", detail = "#result.success() + ' 个成功'")
    public BatchOperationResult batchStatus(BatchStatusRequest request) {
        if (request.getStatus() != 0 && request.getStatus() != 1) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        for (Long id : request.getIds()) {
            AdminUser user = adminUserMapper.selectById(id);
            if (user == null) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "用户不存在"));
                continue;
            }
            if (user.getIsBuiltin() != null && user.getIsBuiltin() == 1) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "内置账号不可操作（30004）"));
                continue;
            }
            if (request.getStatus().equals(user.getStatus())) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "状态未变化"));
                continue;
            }
            AdminUser update = new AdminUser();
            update.setId(id);
            update.setStatus(request.getStatus());
            update.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
            adminUserMapper.updateById(update);
            if (request.getStatus() == 0) {
                sessionStore.invalidateUser(LoginUser.Domain.ADMIN, id);
            }
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "user", targetName = "#result")
    public String delete(Long id) {
        AdminUser user = requireUser(id);
        if (user.getIsBuiltin() != null && user.getIsBuiltin() == 1) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "内置超级管理员不可删除");
        }
        Long currentUserId = CurrentUserContext.getUserId();
        if (currentUserId != null && currentUserId.equals(id)) {
            throw new BizException(ErrorCode.FORBIDDEN, "不可删除当前登录账号");
        }
        adminUserMapper.softDeleteById(id);
        sessionStore.invalidateUser(LoginUser.Domain.ADMIN, id);
        return user.getUsername();
    }

    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "user",
            targetName = "'后台用户批量'", detail = "#result.success() + ' 个成功'")
    public BatchOperationResult batchDelete(List<Long> ids) {
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        Long currentUserId = CurrentUserContext.getUserId();
        for (Long id : ids) {
            AdminUser user = adminUserMapper.selectById(id);
            if (user == null) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "用户不存在"));
                continue;
            }
            if (user.getIsBuiltin() != null && user.getIsBuiltin() == 1) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "内置账号不可删除（30004）"));
                continue;
            }
            if (currentUserId != null && currentUserId.equals(id)) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "不可删除当前登录账号"));
                continue;
            }
            adminUserMapper.softDeleteById(id);
            sessionStore.invalidateUser(LoginUser.Domain.ADMIN, id);
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    /** A-M07 重置为应用配置默认密码；响应仅一次明文；该账号全部会话即时失效 */
    @OperationLog(action = OperationActions.RESET_PASSWORD, targetType = "user",
            targetName = "#result.username()", detail = "'重置为默认密码，该账号已有会话已全部失效'")
    public PwdReset resetPassword(Long id) {
        AdminUser user = requireUser(id);
        if (user.getIsBuiltin() != null && user.getIsBuiltin() == 1) {
            throw new BizException(ErrorCode.BUILT_IN_PROTECTED, "内置超级管理员不可重置密码");
        }
        AdminUser update = new AdminUser();
        update.setId(id);
        update.setPasswordHash(passwordEncoder.encode(defaultPassword));
        update.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        adminUserMapper.updateById(update);
        sessionStore.invalidateUser(LoginUser.Domain.ADMIN, id);
        return new PwdReset(user.getUsername(), defaultPassword);
    }

    /** 重置结果内部载体：username 供操作日志 targetName，newPassword 响应给前端 */
    public record PwdReset(String username, String newPassword) {
    }

    /** A-M08 详情 + 最近操作 */
    public AdminUserDetail detail(Long id, Long logPage, Long logPageSize) {
        AdminUser user = requireUser(id);
        return new AdminUserDetail(
                toView(user, loadRoleMap()),
                operationLogService.pageByUser(id, logPage, logPageSize));
    }

    private AdminUser requireUser(Long id) {
        AdminUser user = adminUserMapper.selectById(id);
        if (user == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "用户不存在");
        }
        return user;
    }

    /** 手机号空串归一为 NULL（唯一索引语义：NULL 不参与唯一性） */
    private String normalizeMobile(String mobile) {
        return mobile == null || mobile.isBlank() ? null : mobile.trim();
    }

    /** 批量装角色名（一次查询组装，避免行级 N+1） */
    private Map<Long, com.qingyue.zhixue.modules.system.entity.Role> loadRoleMap() {
        return roleMapper.selectList(null).stream()
                .collect(Collectors.toMap(
                        com.qingyue.zhixue.modules.system.entity.Role::getId,
                        Function.identity()));
    }

    private AdminUserView toView(AdminUser user,
                                 Map<Long, com.qingyue.zhixue.modules.system.entity.Role> roleMap) {
        com.qingyue.zhixue.modules.system.entity.Role role = roleMap.get(user.getRoleId());
        return new AdminUserView(user.getId(), user.getUsername(), user.getMobile(), user.getEmail(),
                user.getRoleId(),
                role == null ? null : role.getName(),
                role == null ? null : role.getCode(),
                user.getStatus(), user.getIsBuiltin(), user.getLastLoginAt(), user.getCreatedAt());
    }
}