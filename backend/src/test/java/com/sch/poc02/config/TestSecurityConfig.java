package com.sch.poc02.config;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;

/** SseRecoveryIT profile: open HTTP so service-layer + SSE HttpClient focus on recovery AC. */
@TestConfiguration
@EnableWebSecurity
@Profile("it-open")
public class TestSecurityConfig {
  @Bean
  SecurityFilterChain testSecurityFilterChain(HttpSecurity http) throws Exception {
    http.csrf(csrf -> csrf.disable()).authorizeHttpRequests(a -> a.anyRequest().permitAll());
    return http.build();
  }
}
