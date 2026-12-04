<script setup lang="ts">
/** Technical validation hub — separated from operator console. */
</script>

<template>
  <section class="panel">
    <h2>기술 검증 센터</h2>
    <p class="muted">
      운영 관제와 분리된 검증·성능·레거시 자료입니다. Release는 BLOCKED 상태를 유지합니다.
    </p>
    <ul class="links">
      <li>
        <RouterLink to="/harness/sse-recovery">SSE 장애·복구 하네스</RouterLink>
        <span class="muted"> — Last-Event-ID 재연결·중복 제거</span>
      </li>
      <li>
        <a href="/legacy/console?enhance=0">레거시 콘솔 (개선 전)</a>
        ·
        <a href="/legacy/console?enhance=1">개선 후</a>
        <span class="muted">
          — 브라우저 Basic 인증창에 operator / operator (URL에 비밀번호 넣지 않음)
        </span>
      </li>
      <li>
        <RouterLink to="/map">지도 단독 화면</RouterLink>
        <span class="muted"> — OpenLayers 상세 조작</span>
      </li>
    </ul>
    <h3>실측 조건·한계</h3>
    <ul class="muted limits">
      <li>A1 DOM 표시 지연 ≠ SSE soak displayLatency (ingest→SSE).</li>
      <li>9채널 480×270@15fps 실측을 HD 운영 SLO로 확대 해석하지 않음.</li>
      <li>시연 DB(`sch_p005_demo`)와 검증 DB(`sch_poc02`)는 격리. 기존 증거 덮어쓰기 금지.</li>
      <li>포트폴리오 시연 영상은 UI 변경 완료 후 재제작.</li>
    </ul>
  </section>
</template>

<style scoped>
.links {
  padding-left: 1.2rem;
  line-height: 1.8;
}
.limits {
  padding-left: 1.2rem;
  line-height: 1.6;
}
h3 {
  margin-top: 1.25rem;
}
</style>
