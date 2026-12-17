package com.example.Controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class GoalController {

    @GetMapping("/goal")
    public String showGoal() {
        return "goal"; // templates/goal.html を表示する
    }
}