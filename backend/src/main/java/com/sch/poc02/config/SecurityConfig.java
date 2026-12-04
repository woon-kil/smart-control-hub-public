package com.sch.poc02.config;

import com.sch.poc02.domain.UserEntity;
import com.sch.poc02.domain.UserRepository;
import com.sch.poc02.service.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;

@Configuration
@EnableWebSecurity
@Profile("!it-open")
public class SecurityConfig {
  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  UserDetailsService userDetailsService(UserRepository users) {
    return username -> {
      UserEntity u =
          users
              .findByUsername(username)
              .orElseThrow(() -> new UsernameNotFoundException(username));
      return User.withUsername(u.getUsername())
          .password(u.getPasswordHash())
          .authorities(List.of(new SimpleGrantedAuthority("ROLE_" + u.getRole())))
          .build();
    };
  }

  @Bean
  AuthenticationEntryPoint auditingEntryPoint(AuditService audit) {
    return (HttpServletRequest req, HttpServletResponse res, AuthenticationException ex) -> {
      String uri = req.getRequestURI() == null ? "" : req.getRequestURI();
      // /error re-entry after sendError is not an independent auth event — skip new rows
      // (existing /error AUTH_REQUIRED history is preserved; display classifies as 인증 요청).
      if (!"/error".equals(uri)) {
        boolean badCreds =
            ex instanceof BadCredentialsException || ex instanceof UsernameNotFoundException;
        String action = badCreds ? "LOGIN_FAILURE" : "AUTH_REQUIRED";
        String detail;
        if (badCreds) {
          detail = ex.getClass().getSimpleName();
        } else if (ex == null) {
          detail = "basic_challenge:unauthorized";
        } else {
          detail = "basic_challenge:" + ex.getClass().getSimpleName();
        }
        audit.record(null, action, uri, false, detail, req.getRemoteAddr());
      }
      // Browser navigations (e.g. /legacy/console) need a Basic challenge to show the
      // credential dialog. sendError(401) alone yields a dead link with no WWW-Authenticate.
      // Credentials are never placed in URLs (F-029: no expansion of embedded secrets).
      if (!res.isCommitted()) {
        // Keep realm identical to nginx auth_basic (SCH P005 Demo) so Chrome does not
        // treat edge vs API as two stores after credential rotation.
        res.setHeader("WWW-Authenticate", "Basic realm=\"SCH P005 Demo\"");
        res.setStatus(HttpStatus.UNAUTHORIZED.value());
      }
    };
  }

  @Bean
  AccessDeniedHandler auditingAccessDenied(AuditService audit) {
    return (HttpServletRequest req, HttpServletResponse res, org.springframework.security.access.AccessDeniedException ex) -> {
      String actor = req.getUserPrincipal() == null ? null : req.getUserPrincipal().getName();
      audit.record(
          actor,
          "ACCESS_DENIED",
          req.getRequestURI(),
          false,
          ex == null ? "forbidden" : ex.getMessage(),
          req.getRemoteAddr());
      // Avoid sendError → /error AUTH_REQUIRED cascade duplicates.
      if (!res.isCommitted()) {
        res.setStatus(HttpStatus.FORBIDDEN.value());
      }
    };
  }

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      AuthenticationEntryPoint auditingEntryPoint,
      AccessDeniedHandler auditingAccessDenied)
      throws Exception {
    http.csrf(csrf -> csrf.disable())
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        // Wire the same auditing entry point into HttpBasic filter (defaults use a silent
        // BasicAuthenticationEntryPoint that would skip LOGIN_FAILURE audits).
        .httpBasic(basic -> basic.authenticationEntryPoint(auditingEntryPoint))
        .exceptionHandling(
            eh -> eh.authenticationEntryPoint(auditingEntryPoint).accessDeniedHandler(auditingAccessDenied))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        "/actuator/health", "/poc02-browser-e2e.html", "/legacy-island.js")
                    .permitAll()
                    .requestMatchers(HttpMethod.GET, "/legacy/**")
                    .hasAnyRole("OPERATOR", "VIEWER")
                    .requestMatchers(HttpMethod.GET, "/api/v1/audit")
                    .hasRole("OPERATOR")
                    .requestMatchers(HttpMethod.POST, "/api/v1/devices", "/api/v1/ingest/**")
                    .hasRole("OPERATOR")
                    .requestMatchers(
                        HttpMethod.PATCH, "/api/v1/events/*/ack", "/api/v1/devices/*/status")
                    .hasRole("OPERATOR")
                    .requestMatchers(HttpMethod.GET, "/api/v1/**")
                    .hasAnyRole("OPERATOR", "VIEWER")
                    .anyRequest()
                    .authenticated());
    return http.build();
  }
}
