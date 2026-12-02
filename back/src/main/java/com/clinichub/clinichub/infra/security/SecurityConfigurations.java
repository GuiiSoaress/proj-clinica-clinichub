package com.clinichub.clinichub.infra.security;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;

@Configuration
@EnableWebSecurity
public class SecurityConfigurations {

    private final SecurityFilter securityFilter;
    private final String allowedOrigins;

    public SecurityConfigurations(
            SecurityFilter securityFilter,
            @Value("${app.cors.allowed-origins:*}") String allowedOrigins) {
        this.securityFilter = securityFilter;
        this.allowedOrigins = allowedOrigins;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http.cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(req -> {
                    req.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
                    req.requestMatchers("/error").permitAll();
                    req.requestMatchers(HttpMethod.POST, "/login", "/cadastro").permitAll();
                    req.requestMatchers(HttpMethod.POST, "/medicos/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.PUT, "/medicos/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.DELETE, "/medicos/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.POST, "/pacientes/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.PUT, "/pacientes/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.DELETE, "/pacientes/**").hasRole("RECEPCAO");
                    req.requestMatchers(HttpMethod.POST, "/consultas").hasRole("PACIENTE");
                    req.requestMatchers(HttpMethod.POST, "/consultas/*/sms").hasAnyRole("RECEPCAO", "MEDICO");
                    req.requestMatchers(HttpMethod.PUT, "/consultas/*/concluir").hasRole("MEDICO");
                    req.requestMatchers(HttpMethod.PUT, "/consultas/**").hasRole("PACIENTE");
                    req.requestMatchers(HttpMethod.GET, "/sms/**").hasAnyRole("RECEPCAO", "MEDICO");
                    req.requestMatchers(HttpMethod.GET, "/agenda/consultas").hasRole("RECEPCAO");
                    req.anyRequest().authenticated();
                })
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"mensagem\":\"Sessão expirada ou não autenticada. Faça login novamente.\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"mensagem\":\"Acesso negado para o seu perfil.\"}");
                        }))
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        var config = new CorsConfiguration();
        var origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        config.setAllowedOriginPatterns(origins.isEmpty() ? List.of("*") : origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
