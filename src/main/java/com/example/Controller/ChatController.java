package com.example.Controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ChatController {

    @GetMapping("/chat")
    public String showChat() {
        return "chat"; // templates/chat.html を表示する
    }

    @GetMapping("/hint1")
    public String showHint1() {
        return "mondai1-hint"; // templates/hint1.html を表示する
    }

    @GetMapping("/hint2")
    public String showHint2() {
        return "mondai2-hint"; // templates/hint2.html を表示する
    }
}
