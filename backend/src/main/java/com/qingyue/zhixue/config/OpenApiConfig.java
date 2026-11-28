package com.qingyue.zhixue.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** OpenAPI 文档：/v3/api-docs 导出 openapi.json 作为两端类型契约源（4.6 目录约定）。 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI().info(new Info()
                .title("轻悦智学平台 API")
                .description("学员端 /api/portal 与管理端 /api/admin 两端接口分区")
                .version("0.1.0"));
    }
}
