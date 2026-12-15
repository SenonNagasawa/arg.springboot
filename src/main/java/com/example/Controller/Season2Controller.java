package com.example.Controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class Season2Controller {

    @GetMapping("/season2")
    public String season2Chat() {
        return "season2"; // templates/season2.html を表示
    }

    @GetMapping("/hcssite")
    public String hcsSite() {
        return "hcssite"; // templates/hcssite.html を表示する
    }
}