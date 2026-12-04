package com.sch.poc02.api;

import com.sch.poc02.domain.DeviceEntity;
import com.sch.poc02.domain.DeviceRepository;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Simulated legacy server-rendered console (NOT a real customer system).
 * Progressive Vue island is toggled via {@code enhance=1}.
 */
@RestController
@RequestMapping("/legacy")
public class LegacyConsoleController {
  private final DeviceRepository devices;

  public LegacyConsoleController(DeviceRepository devices) {
    this.devices = devices;
  }

  @GetMapping(value = "/console", produces = MediaType.TEXT_HTML_VALUE)
  public String console(
      @RequestParam(defaultValue = "0") int enhance, Authentication auth) {
    List<DeviceEntity> rows = devices.findByDeletedAtIsNullOrderByIdAsc();
    String user = auth != null ? auth.getName() : "anonymous";
    StringBuilder rowsHtml = new StringBuilder();
    for (DeviceEntity d : rows) {
      rowsHtml
          .append("<tr>")
          .append("<td>")
          .append(esc(d.getDeviceKey()))
          .append("</td>")
          .append("<td>")
          .append(esc(d.getName()))
          .append("</td>")
          .append("<td>")
          .append(esc(d.getStatus()))
          .append("</td>")
          .append("<td>")
          .append(esc(d.getStreamPath() == null ? "" : d.getStreamPath()))
          .append("</td>")
          .append("</tr>");
    }
    String island =
        enhance == 1
            ? """
              <div id="legacy-vue-island" data-mode="enhanced">
                <span class="muted">Vue island loading…</span>
              </div>
              <script type="module" src="/legacy-island.js"></script>
              """
            : """
              <div id="legacy-vue-island" data-mode="baseline">
                <span class="muted">SSR only (no Vue)</span>
              </div>
              """;
    // Avoid String.formatted — CSS braces collide with format specifiers.
    return TEMPLATE
        .replace("{{USER}}", esc(user))
        .replace("{{ENHANCE}}", Integer.toString(enhance))
        .replace("{{COUNT}}", Integer.toString(rows.size()))
        .replace("{{ISLAND}}", island)
        .replace("{{ROWS}}", rowsHtml.toString());
  }

  private static final String TEMPLATE =
      """
      <!DOCTYPE html>
      <html lang="ko">
      <head>
        <meta charset="UTF-8"/>
        <title>Legacy Console (simulation)</title>
        <style>
          body{font-family:ui-monospace,Menlo,monospace;margin:1rem;background:#111;color:#eee}
          table{border-collapse:collapse;width:100%}
          th,td{border:1px solid #333;padding:.4rem;text-align:left}
          .banner{background:#3b1d1d;padding:.75rem;margin-bottom:1rem;border:1px solid #833}
          .nav{margin-top:.5rem;font-size:.9rem}
          .nav a{color:#9cf}
          .muted{color:#aaa}
          #legacy-vue-island{margin:.75rem 0;padding:.5rem;border:1px dashed #555}
        </style>
      </head>
      <body>
        <div class="banner">
          <strong>시뮬레이션 레거시 화면</strong> — 실제 고객사 레거시 코드 아님.
          user={{USER}} · enhance={{ENHANCE}} · devices={{COUNT}}
          <div class="nav">
            <a href="/legacy/console?enhance=0">개선 전 (SSR)</a>
            ·
            <a href="/legacy/console?enhance=1">개선 후 (Vue island)</a>
            ·
            <a href="/audit">감사</a>
            ·
            <a href="/">통합 관제 복귀</a>
          </div>
        </div>
        {{ISLAND}}
        <h1>장비 목록 (SSR)</h1>
        <table>
          <thead><tr><th>key</th><th>name</th><th>status</th><th>stream</th></tr></thead>
          <tbody>{{ROWS}}</tbody>
        </table>
      </body>
      </html>
      """;

  private static String esc(String s) {
    return s == null
        ? ""
        : s.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;");
  }
}
