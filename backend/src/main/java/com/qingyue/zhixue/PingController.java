package com.qingyue.zhixue;

import com.qingyue.zhixue.common.response.R;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 基础工程连通性检查接口。 */
@RestController
public class PingController {

    @GetMapping("/ping")
    public R<String> ping() {
        return R.ok("pong");
    }
}
