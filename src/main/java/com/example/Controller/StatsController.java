package com.example.Controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

@Controller
public class StatsController {

    private final AtomicInteger s1Start = new AtomicInteger(0);
    private final AtomicInteger s1Clear100 = new AtomicInteger(0);
    private final AtomicInteger s1Clear120 = new AtomicInteger(0);

    private final AtomicInteger s2Start = new AtomicInteger(0);
    private final AtomicInteger s2Clear = new AtomicInteger(0);

    private final AtomicInteger s1Views = new AtomicInteger(0);
    private final AtomicInteger s2Views = new AtomicInteger(0);

    // プレイ開始をカウント（season: "s1" または "s2", isUnique: 初回のみ true）
    @PostMapping("/api/stats/start")
    @ResponseBody
    public Map<String, Object> recordStart(
            @RequestParam String season,
            @RequestParam(defaultValue = "true") boolean isUnique) {

        if ("s1".equals(season)) {
            s1Views.incrementAndGet(); // のべアクセス数（毎回 +1）
            if (isUnique) {
                s1Start.incrementAndGet(); // プレイ人数（初回のみ +1）
            }
        } else if ("s2".equals(season)) {
            s2Views.incrementAndGet(); // のべアクセス数（毎回 +1）
            if (isUnique) {
                s2Start.incrementAndGet(); // プレイ人数（初回のみ +1）
            }
        }
        return getStats();
    }

    // クリアをカウント（type: "s1_100", "s1_120", "s2"）
    @PostMapping("/api/stats/clear")
    @ResponseBody
    public Map<String, Object> recordClear(@RequestParam String type) {
        if ("s1_100".equals(type)) s1Clear100.incrementAndGet();
        if ("s1_120".equals(type)) s1Clear120.incrementAndGet();
        if ("s2".equals(type)) s2Clear.incrementAndGet();
        return getStats();
    }

    // 現在の集計データを取得（JSON）
    @GetMapping("/api/stats")
    @ResponseBody
    public Map<String, Object> getStats() {
        return Map.of(
            "s1Start", s1Start.get(),
            "s1Views", s1Views.get(),
            "s1Clear100", s1Clear100.get(),
            "s1Clear120", s1Clear120.get(),
            "s2Start", s2Start.get(),
            "s2Views", s2Views.get(),
            "s2Clear", s2Clear.get()
        );
    }

    // スタッフ用ダッシュボード画面
    @GetMapping("/admin")
    public String showAdmin() {
        return "admin";
    }
}